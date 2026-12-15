import "server-only";
import { hasPermission } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import type { CurrentEmployee } from "@/lib/session";

export type CurrenciesData = Awaited<ReturnType<typeof getCurrenciesData>>;

export async function getCurrenciesData(actor: CurrentEmployee) {
	const currencies = await prisma.currency.findMany({
		orderBy: { name: "asc" },
		select: {
			id: true,
			name: true,
			units: true,
			rate: true,
			buyPercent: true,
			sellPercent: true,
		},
	});
	return {
		currencies,
		canManage: hasPermission(actor, "MANAGE_CURRENCIES"),
	};
}
