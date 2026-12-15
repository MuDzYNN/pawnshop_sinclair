"use client";

import { Row } from "@/app/dashboard/buyback/buyback-summary";
import { formatPercent, formatRate } from "@/app/dashboard/exchange/totals";
import type { ExchangesData } from "@/app/dashboard/exchanges/data";
import { ExchangeType } from "@/app/dashboard/exchanges/exchange-type";
import { Separator } from "@/components/ui/separator";
import {
	Sheet,
	SheetContent,
	SheetDescription,
	SheetHeader,
	SheetTitle,
} from "@/components/ui/sheet";
import { formatAmount, formatDateTime, formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";

type Exchange = ExchangesData["exchanges"][number];

export function ExchangeDetails({
	exchange,
	onClose,
}: {
	exchange: Exchange | null;
	onClose: () => void;
}) {
	return (
		<Sheet open={!!exchange} onOpenChange={(open) => !open && onClose()}>
			<SheetContent className="w-full overflow-y-auto sm:max-w-md">
				{exchange && (
					<>
						<SheetHeader>
							<SheetTitle className="font-mono">
								{exchange.number}
							</SheetTitle>
							<SheetDescription>
								{formatDateTime(exchange.createdAt)} ·{" "}
								{exchange.employee.name}
							</SheetDescription>
						</SheetHeader>
						<div className="flex flex-col gap-4 px-4 pb-4">
							<div>
								<ExchangeType type={exchange.type} />
							</div>
							<table className="w-full text-sm">
								<thead className="text-left text-muted-foreground">
									<tr className="[&>th]:pb-2 [&>th]:font-medium">
										<th>Waluta</th>
										<th className="text-right">Ilość</th>
										<th className="text-right">Razem</th>
									</tr>
								</thead>
								<tbody>
									{exchange.lines.map((line) => (
										<tr
											key={line.id}
											className="border-t [&>td]:py-1.5"
										>
											<td>
												{line.name}
												<div className="text-xs text-muted-foreground tabular-nums">
													{formatRate(line)} ·{" "}
													{formatPercent(line.percent)}
												</div>
											</td>
											<td className="pl-2 text-right whitespace-nowrap tabular-nums">
												{formatAmount(line.amount)}
											</td>
											<td className="pl-2 text-right whitespace-nowrap tabular-nums">
												{formatPrice(line.value)}
											</td>
										</tr>
									))}
								</tbody>
							</table>
							<Separator />
							<div className="flex flex-col gap-1 tabular-nums">
								<Row
									label={
										exchange.type === "BUY"
											? "Wypłacono klientowi"
											: "Otrzymano"
									}
									value={formatPrice(exchange.value)}
									className="py-1 text-base font-semibold"
								/>
								{exchange.type === "BUY" && (
									<Row
										label="Zysk lombardu"
										value={formatPrice(exchange.profit)}
										className={cn(
											"font-medium",
											exchange.profit < 0 &&
												"text-destructive",
											exchange.profit > 0 &&
												"text-emerald-500",
										)}
									/>
								)}
							</div>
						</div>
					</>
				)}
			</SheetContent>
		</Sheet>
	);
}
