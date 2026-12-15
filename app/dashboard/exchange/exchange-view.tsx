"use client";

import { CheckIcon, TrashIcon, XIcon } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import useSWR, { mutate } from "swr";
import { Row } from "@/app/dashboard/buyback/buyback-summary";
import { InventoryImport } from "@/app/dashboard/buyback/inventory-import";
import type { CurrenciesData } from "@/app/dashboard/currencies/data";
import { completeExchange } from "@/app/dashboard/exchange/actions";
import {
	exchangeTotals,
	formatPercent,
	formatRate,
	linePercent,
	lineValue,
} from "@/app/dashboard/exchange/totals";
import type { ExchangeType } from "@/app/generated/prisma/browser";
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
	Card,
	CardAction,
	CardContent,
	CardFooter,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { errorMessages } from "@/lib/errors";
import { formatAmount, formatPrice } from "@/lib/format";
import { keys, revalidateExchanges } from "@/lib/swr";
import { cn } from "@/lib/utils";

const MAX_AMOUNT = 100_000_000;

const TYPES: { value: ExchangeType; label: string }[] = [
	{ value: "BUY", label: "Skup od klienta" },
	{ value: "SELL", label: "Sprzedaż" },
];

export function ExchangeView({ fallback }: { fallback: CurrenciesData }) {
	const { data = fallback } = useSWR<CurrenciesData>(keys.currencies, {
		fallbackData: fallback,
	});
	const [type, setType] = useState<ExchangeType>("BUY");
	const [amounts, setAmounts] = useState<Record<string, number>>({});
	// Bumped on clear, a new exchange starts with an empty import
	const [cleared, setCleared] = useState(0);
	const [confirmOpen, setConfirmOpen] = useState(false);
	const [pending, startTransition] = useTransition();

	// Currencies removed meanwhile drop out of the exchange
	const lines = data.currencies
		.filter((currency) => amounts[currency.id])
		.map((currency) => ({ ...currency, amount: amounts[currency.id] }));
	const { value, saleValue, profit } = exchangeTotals(lines, type);
	const buying = type === "BUY";

	function setAmount(id: string, amount: number) {
		const value = Math.min(Math.max(Math.trunc(amount) || 0, 0), MAX_AMOUNT);
		setAmounts((current) => {
			const next = { ...current, [id]: value };
			if (!value) delete next[id];
			return next;
		});
	}

	function addAmounts(added: Record<string, number>) {
		for (const [id, amount] of Object.entries(added)) {
			setAmount(id, (amounts[id] ?? 0) + amount);
		}
	}

	function clear() {
		setAmounts({});
		setCleared((count) => count + 1);
	}

	function complete() {
		setConfirmOpen(false);
		startTransition(async () => {
			const result = await completeExchange({
				type,
				lines: lines.map((line) => ({
					currencyId: line.id,
					amount: line.amount,
				})),
				value,
			});
			if (result.error) {
				toast.error(errorMessages[result.error]);
				if (result.error === "RATES_CHANGED") mutate(keys.currencies);
				return;
			}
			toast.success(`Zapisano wymianę ${result.number}`);
			revalidateExchanges();
			clear();
		});
	}

	return (
		<div className="grid items-start gap-6 p-4 lg:grid-cols-[1fr_26rem] lg:p-6">
			<div className="flex min-w-0 flex-col gap-4">
				<div className="flex flex-wrap items-center justify-between gap-4">
					<div>
						<h2 className="text-xl font-semibold">Kantor</h2>
						<p className="text-sm text-muted-foreground">
							{buying
								? "Wpisz, ile waluty przynosi klient."
								: "Wpisz, ile waluty idzie do dalszej sprzedaży."}
						</p>
					</div>
					<ToggleGroup
						multiple={false}
						value={[type]}
						onValueChange={(value) =>
							value[0] && setType(value[0] as ExchangeType)
						}
						variant="outline"
					>
						{TYPES.map((option) => (
							<ToggleGroupItem
								key={option.value}
								value={option.value}
							>
								{option.label}
							</ToggleGroupItem>
						))}
					</ToggleGroup>
				</div>
				<div className="overflow-hidden rounded-lg border">
					<Table>
						<TableHeader className="bg-muted">
							<TableRow>
								<TableHead>Waluta</TableHead>
								<TableHead>Kurs</TableHead>
								<TableHead>
									{buying ? "Dla klienta" : "Sprzedajemy za"}
								</TableHead>
								<TableHead className="w-0 text-center">
									Ilość
								</TableHead>
							</TableRow>
						</TableHeader>
						<TableBody>
							{data.currencies.map((currency) => {
								const amount = amounts[currency.id] ?? 0;
								return (
									<TableRow
										key={currency.id}
										data-state={amount ? "selected" : undefined}
										className="[&>td]:py-1"
									>
										<TableCell className="font-medium">
											{currency.name}
										</TableCell>
										<TableCell className="tabular-nums">
											{formatRate(currency)}
										</TableCell>
										<TableCell className="tabular-nums">
											{formatPercent(
												linePercent(currency, type),
											)}
										</TableCell>
										<TableCell>
											<Input
												aria-label={`Ilość: ${currency.name}`}
												type="number"
												min={0}
												max={MAX_AMOUNT}
												inputMode="numeric"
												className="h-7 w-32 [appearance:textfield] text-right tabular-nums [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
												value={amount}
												onFocus={(e) => e.target.select()}
												onChange={(e) =>
													setAmount(
														currency.id,
														Number(e.target.value),
													)
												}
											/>
										</TableCell>
									</TableRow>
								);
							})}
							{!data.currencies.length && (
								<TableRow>
									<TableCell
										colSpan={4}
										className="h-24 text-center text-muted-foreground"
									>
										Nie dodano jeszcze żadnej waluty.
									</TableCell>
								</TableRow>
							)}
						</TableBody>
					</Table>
				</div>
			</div>
			<div className="flex flex-col gap-4">
				<div>
					<h2 className="text-xl font-semibold">Podsumowanie</h2>
					<p className="text-sm text-muted-foreground">
						Upewnij się, że wprowadzone dane są poprawne!
					</p>
				</div>
				<Card>
					<CardHeader>
						<CardTitle>
							{buying ? "Skup walut" : "Sprzedaż walut"}
						</CardTitle>
						<CardAction>
							<Button
								variant="destructive"
								size="icon-sm"
								disabled={!lines.length}
								onClick={clear}
							>
								<TrashIcon />
								<span className="sr-only">Wyczyść</span>
							</Button>
						</CardAction>
					</CardHeader>
					<CardContent>
						{lines.length ? (
							<table className="w-full text-sm">
								<thead className="text-left text-muted-foreground">
									<tr className="[&>th]:pb-2 [&>th]:font-medium">
										<th>Waluta</th>
										<th className="text-right">Ilość</th>
										<th className="text-right">Razem</th>
										<th className="w-0" />
									</tr>
								</thead>
								<tbody>
									{lines.map((line) => (
										<tr
											key={line.id}
											className="border-t [&>td]:py-1"
										>
											<td>{line.name}</td>
											<td className="pl-2 text-right whitespace-nowrap tabular-nums">
												{formatAmount(line.amount)}
											</td>
											<td className="pl-2 text-right whitespace-nowrap tabular-nums">
												{formatPrice(lineValue(line, type))}
											</td>
											<td className="pl-1">
												<Button
													variant="ghost"
													size="icon-xs"
													onClick={() =>
														setAmount(line.id, 0)
													}
												>
													<XIcon />
													<span className="sr-only">
														Usuń {line.name}
													</span>
												</Button>
											</td>
										</tr>
									))}
								</tbody>
							</table>
						) : (
							<p className="py-6 text-center text-muted-foreground">
								Wpisz ilości walut z listy.
							</p>
						)}
					</CardContent>
					<CardFooter className="flex-col items-stretch gap-1 tabular-nums">
						{buying && (
							<>
								<Row
									label="Wartość przy sprzedaży"
									value={formatPrice(saleValue)}
									className="text-muted-foreground"
								/>
								<Row
									label="Profit lombardu"
									value={formatPrice(profit)}
									className={cn(
										"font-medium",
										profit < 0 && "text-destructive",
										profit > 0 && "text-emerald-500",
									)}
								/>
							</>
						)}
						<Row
							label={
								buying ? "Do wypłaty klientowi" : "Do otrzymania"
							}
							value={formatPrice(value)}
							className="py-1 text-lg font-semibold"
						/>
						<Button
							className="mt-2"
							disabled={!lines.length || pending}
							onClick={() => setConfirmOpen(true)}
						>
							<CheckIcon />
							{buying ? "Zatwierdź skup" : "Zapisz sprzedaż"}
						</Button>
					</CardFooter>
				</Card>
				<AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
					<AlertDialogContent>
						<AlertDialogHeader>
							<AlertDialogTitle>
								{buying
									? `Zatwierdzić skup walut za ${formatPrice(value)}?`
									: `Zapisać sprzedaż walut za ${formatPrice(value)}?`}
							</AlertDialogTitle>
							<AlertDialogDescription>
								Wymiana zostanie zapisana w historii kantoru.
							</AlertDialogDescription>
						</AlertDialogHeader>
						<AlertDialogFooter>
							<AlertDialogCancel>Anuluj</AlertDialogCancel>
							<AlertDialogAction onClick={complete}>
								Zatwierdź
							</AlertDialogAction>
						</AlertDialogFooter>
					</AlertDialogContent>
				</AlertDialog>
				<InventoryImport
					key={cleared}
					data={{ items: data.currencies, aliases: [], ignored: [] }}
					onImport={addAmounts}
					placeholder="Wklej ekwipunek z gry, np. Euro x1000"
					nothingFound="Żadnej waluty z ekwipunku nie ma w kantorze"
				/>
			</div>
		</div>
	);
}
