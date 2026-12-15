"use server";

import { z } from "zod";
import { transactionNumber } from "@/app/dashboard/buyback/number";
import {
	exchangeTotals,
	linePercent,
	lineValue,
} from "@/app/dashboard/exchange/totals";
import { audit } from "@/lib/audit";
import type { ErrorCode } from "@/lib/errors";
import { hasPermission } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { getCurrentEmployee } from "@/lib/session";

export type ExchangeState = { ok?: boolean; error?: ErrorCode; number?: string };

// Postgres integer limit
const MAX_VALUE = 2_000_000_000;

const exchangeSchema = z.object({
	type: z.enum(["BUY", "SELL"]),
	lines: z
		.array(
			z.object({
				currencyId: z.string(),
				amount: z.number().int().min(1).max(100_000_000),
			}),
		)
		.min(1)
		.refine(
			(lines) =>
				new Set(lines.map((line) => line.currencyId)).size ===
				lines.length,
		),
	// Value shown to the employee, rejected if rates changed since
	value: z.number().int(),
});

export type ExchangeInput = z.infer<typeof exchangeSchema>;

export async function completeExchange(
	input: ExchangeInput,
): Promise<ExchangeState> {
	const employee = await getCurrentEmployee();
	if (!hasPermission(employee, "CREATE_EXCHANGES"))
		return { error: "EXCHANGES_FORBIDDEN" };
	const parsed = exchangeSchema.safeParse(input);
	if (!parsed.success) return { error: "EXCHANGE_INVALID" };
	const { type } = parsed.data;

	const currencies = await prisma.currency.findMany({
		where: { id: { in: parsed.data.lines.map((line) => line.currencyId) } },
	});
	const lines = parsed.data.lines.flatMap(({ currencyId, amount }) => {
		const currency = currencies.find((c) => c.id === currencyId);
		return currency ? [{ ...currency, amount }] : [];
	});
	const { value, profit } = exchangeTotals(lines, type);
	if (
		lines.length !== parsed.data.lines.length ||
		value !== parsed.data.value
	)
		return { error: "RATES_CHANGED" };
	if (value > MAX_VALUE) return { error: "EXCHANGE_INVALID" };

	const now = new Date();
	const number = transactionNumber(now, employee.name);
	const exchange = await prisma.exchange.create({
		data: {
			number,
			employeeId: employee.id,
			type,
			value,
			profit,
			createdAt: now,
			lines: {
				create: lines.map((line) => ({
					currencyId: line.id,
					name: line.name,
					amount: line.amount,
					units: line.units,
					rate: line.rate,
					percent: linePercent(line, type),
					value: lineValue(line, type),
				})),
			},
		},
	});

	await audit(employee, [
		{
			action: type === "BUY" ? "EXCHANGE_BOUGHT" : "EXCHANGE_SOLD",
			target: number,
			targetId: exchange.id,
			changes: {
				currencies: [
					null,
					lines.map((line) => `${line.name} ×${line.amount}`).join(", "),
				],
				value: [null, value],
				...(type === "BUY" && { profit: [null, profit] }),
			},
		},
	]);
	return { ok: true, number };
}
