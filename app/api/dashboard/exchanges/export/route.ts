import { exchangesQuery } from "@/app/dashboard/exchanges/data";
import { typeLabels } from "@/app/dashboard/exchanges/exchange-type";
import { exportResponse } from "@/lib/export";
import { prisma } from "@/lib/prisma";
import { authorizeApi } from "@/lib/session";

// CSV or XLSX of every exchange matching the filters, not just the current page
export async function GET(request: Request) {
	const { employee, response } = await authorizeApi();
	if (!employee) return response;

	const params = new URL(request.url).searchParams;
	const { shown, orderBy } = exchangesQuery(employee, params);
	const exchanges = await prisma.exchange.findMany({
		where: shown,
		orderBy,
		include: { employee: { select: { name: true } }, lines: true },
	});

	return exportResponse(
		params,
		"kantor",
		[
			{ header: "Numer", width: 26 },
			{ header: "Data", width: 20 },
			{ header: "Pracownik", width: 20 },
			{ header: "Typ" },
			{ header: "Waluty", width: 60 },
			{ header: "Wartość ($)" },
			{ header: "Zysk ($)" },
		],
		exchanges.map((exchange) => [
			exchange.number,
			exchange.createdAt,
			exchange.employee.name,
			typeLabels[exchange.type],
			exchange.lines
				.map((line) => `${line.name} ×${line.amount}`)
				.join(", "),
			exchange.value,
			exchange.type === "BUY" ? exchange.profit : null,
		]),
	);
}
