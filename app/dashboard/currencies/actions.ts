"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { Prisma } from "@/app/generated/prisma/client";
import { audit, diff } from "@/lib/audit";
import type { ErrorCode } from "@/lib/errors";
import { hasPermission } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { getCurrentEmployee } from "@/lib/session";

type CurrencyField = "name" | "units" | "rate" | "buyPercent" | "sellPercent";

export type FormState = {
	ok?: boolean;
	error?: ErrorCode;
	fieldErrors?: Partial<Record<CurrencyField, ErrorCode[]>>;
};

const CURRENCY_FIELDS: CurrencyField[] = [
	"name",
	"units",
	"rate",
	"buyPercent",
	"sellPercent",
];

const whole = z.coerce
	.number({ error: "RATE_INVALID" })
	.int("RATE_INVALID")
	.min(1, "RATE_INVALID")
	.max(100_000_000, "RATE_INVALID");

const percent = z.coerce
	.number({ error: "PERCENT_INVALID" })
	.min(0, "PERCENT_INVALID")
	.max(100, "PERCENT_INVALID");

const currencySchema = z.object({
	id: z.string().optional(),
	name: z
		.string()
		.trim()
		.min(2, "CURRENCY_NAME_REQUIRED")
		.max(80, "CURRENCY_NAME_TOO_LONG"),
	units: whole,
	rate: whole,
	buyPercent: percent,
	sellPercent: percent,
});

async function authorize() {
	const actor = await getCurrentEmployee();
	return hasPermission(actor, "MANAGE_CURRENCIES") ? actor : null;
}

export async function saveCurrency(
	_: FormState,
	formData: FormData,
): Promise<FormState> {
	const actor = await authorize();
	if (!actor) return { error: "CURRENCIES_FORBIDDEN" };

	const parsed = currencySchema.safeParse(Object.fromEntries(formData));
	if (!parsed.success)
		return {
			fieldErrors: z.flattenError(
				parsed.error,
				(issue) => issue.message as ErrorCode,
			).fieldErrors,
		};
	const { id, ...data } = parsed.data;

	const before = id
		? await prisma.currency.findUnique({ where: { id } })
		: null;
	if (id && !before) return { error: "INVALID_REQUEST" };
	try {
		const currency = id
			? await prisma.currency.update({ where: { id }, data })
			: await prisma.currency.create({ data });
		const changes = diff(before, currency, CURRENCY_FIELDS);
		if (Object.keys(changes).length) {
			await audit(actor, [
				{
					action: id ? "CURRENCY_UPDATED" : "CURRENCY_CREATED",
					target: currency.name,
					targetId: currency.id,
					changes,
				},
			]);
		}
	} catch (error) {
		if (
			error instanceof Prisma.PrismaClientKnownRequestError &&
			error.code === "P2002"
		) {
			return { fieldErrors: { name: ["CURRENCY_NAME_TAKEN"] } };
		}
		throw error;
	}

	revalidatePath("/dashboard/currencies");
	return { ok: true };
}

// Past exchanges keep the name and rate they were made at
export async function deleteCurrency(id: string): Promise<FormState> {
	const actor = await authorize();
	if (!actor) return { error: "CURRENCIES_FORBIDDEN" };
	if (!z.string().safeParse(id).success) return { error: "INVALID_REQUEST" };

	const currency = await prisma.currency.findUnique({ where: { id } });
	if (!currency) return { ok: true };
	await prisma.currency.delete({ where: { id } });
	await audit(actor, [
		{
			action: "CURRENCY_DELETED",
			target: currency.name,
			targetId: id,
			changes: diff(currency, null, CURRENCY_FIELDS),
		},
	]);

	revalidatePath("/dashboard/currencies");
	return { ok: true };
}
