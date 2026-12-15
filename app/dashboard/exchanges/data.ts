import "server-only";
import { z } from "zod";
import { warsawMidnight } from "@/app/dashboard/buybacks/data";
import type { Prisma } from "@/app/generated/prisma/client";
import { hasPermission } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import type { CurrentEmployee } from "@/lib/session";

const PAGE_SIZE = 50;

const filtersSchema = z.object({
	from: z.iso.date().optional().catch(undefined),
	to: z.iso.date().optional().catch(undefined),
	employee: z.string().optional().catch(undefined),
	type: z.enum(["BUY", "SELL"]).optional().catch(undefined),
	q: z.string().trim().max(80).optional().catch(undefined),
	sort: z.enum(["createdAt", "value"]).catch("createdAt"),
	order: z.enum(["asc", "desc"]).catch("desc"),
	page: z.coerce.number().int().min(1).catch(1),
});

export type ExchangesData = Awaited<ReturnType<typeof getExchangesData>>;

// Shared by the list and the CSV export
export function exchangesQuery(
	actor: CurrentEmployee,
	params: URLSearchParams,
) {
	const filters = filtersSchema.parse(Object.fromEntries(params));
	const where: Prisma.ExchangeWhereInput = {
		// Without the permission an employee only sees their own exchanges
		employeeId: hasPermission(actor, "VIEW_EXCHANGES")
			? filters.employee
			: actor.id,
		createdAt: {
			gte: filters.from && warsawMidnight(filters.from),
			lt: filters.to && warsawMidnight(filters.to, 1),
		},
		...(filters.q && {
			OR: [
				{ number: { contains: filters.q, mode: "insensitive" } },
				{
					lines: {
						some: {
							name: { contains: filters.q, mode: "insensitive" },
						},
					},
				},
			],
		}),
	};
	const shown = { ...where, type: filters.type };
	const orderBy: Prisma.ExchangeOrderByWithRelationInput[] = [
		{ [filters.sort]: filters.order },
		{ createdAt: "desc" },
	];
	return { filters, where, shown, orderBy };
}

export async function getExchangesData(
	actor: CurrentEmployee,
	params: URLSearchParams,
) {
	const { filters, where, shown, orderBy } = exchangesQuery(actor, params);
	const [exchanges, total, sums] = await Promise.all([
		prisma.exchange.findMany({
			where: shown,
			orderBy,
			skip: (filters.page - 1) * PAGE_SIZE,
			take: PAGE_SIZE,
			select: {
				id: true,
				number: true,
				type: true,
				value: true,
				profit: true,
				createdAt: true,
				employee: { select: { name: true } },
				lines: {
					select: {
						id: true,
						name: true,
						amount: true,
						units: true,
						rate: true,
						percent: true,
						value: true,
					},
				},
			},
		}),
		prisma.exchange.count({ where: shown }),
		// Both directions regardless of the type filter
		prisma.exchange.groupBy({
			by: ["type"],
			where,
			_sum: { value: true, profit: true },
		}),
	]);
	const sum = (type: "BUY" | "SELL") =>
		sums.find((group) => group.type === type)?._sum;

	return {
		exchanges: exchanges.map((exchange) => ({
			...exchange,
			createdAt: exchange.createdAt.toISOString(),
		})),
		total,
		pageSize: PAGE_SIZE,
		sums: {
			bought: sum("BUY")?.value ?? 0,
			sold: sum("SELL")?.value ?? 0,
			profit: sum("BUY")?.profit ?? 0,
		},
	};
}
