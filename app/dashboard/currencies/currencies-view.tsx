"use client";

import {
	CoinsIcon,
	EllipsisVerticalIcon,
	PencilIcon,
	PlusIcon,
	Trash2Icon,
} from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import useSWR, { mutate } from "swr";
import { deleteCurrency } from "@/app/dashboard/currencies/actions";
import { CurrencyDialog } from "@/app/dashboard/currencies/currency-dialog";
import type { CurrenciesData } from "@/app/dashboard/currencies/data";
import {
	exchangeValue,
	formatPercent,
	formatRate,
} from "@/app/dashboard/exchange/totals";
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
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyMedia,
	EmptyTitle,
} from "@/components/ui/empty";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import { errorMessages } from "@/lib/errors";
import { formatPrice } from "@/lib/format";
import { keys } from "@/lib/swr";

type Currency = CurrenciesData["currencies"][number];

export function CurrenciesView({ fallback }: { fallback: CurrenciesData }) {
	const { data = fallback } = useSWR<CurrenciesData>(keys.currencies, {
		fallbackData: fallback,
	});
	const [editing, setEditing] = useState<Currency | null>(null);
	const [deleting, setDeleting] = useState<Currency | null>(null);
	const [pending, startTransition] = useTransition();

	function remove() {
		if (!deleting) return;
		const currency = deleting;
		setDeleting(null);
		startTransition(async () => {
			const result = await deleteCurrency(currency.id);
			if (result.error) {
				toast.error(errorMessages[result.error]);
				return;
			}
			toast.success(`Usunięto walutę ${currency.name}`);
			mutate(keys.currencies);
		});
	}

	return (
		<div className="flex flex-col gap-4 p-4 lg:p-6">
			<div className="flex flex-wrap items-center justify-between gap-4">
				<div>
					<h2 className="text-xl font-semibold">Waluty</h2>
					<p className="text-sm text-muted-foreground">
						Kursy kantoru i procent, jaki dostaje klient i jaki
						bierzemy przy sprzedaży.
					</p>
				</div>
				{data.canManage && (
					<CurrencyDialog
						trigger={
							<Button>
								<PlusIcon />
								Dodaj walutę
							</Button>
						}
					/>
				)}
			</div>
			{data.currencies.length ? (
				<div className="overflow-hidden rounded-lg border">
					<Table>
						<TableHeader className="bg-muted">
							<TableRow>
								<TableHead>Waluta</TableHead>
								<TableHead>Kurs</TableHead>
								<TableHead>Klient dostaje</TableHead>
								<TableHead>Sprzedajemy za</TableHead>
								{data.canManage && <TableHead className="w-12" />}
							</TableRow>
						</TableHeader>
						<TableBody>
							{data.currencies.map((currency) => (
								<TableRow key={currency.id}>
									<TableCell className="font-medium">
										{currency.name}
									</TableCell>
									<TableCell className="tabular-nums">
										{formatRate(currency)}
									</TableCell>
									<TableCell className="tabular-nums">
										{formatPercent(currency.buyPercent)}
										<span className="ml-2 text-muted-foreground">
											{formatPrice(
												exchangeValue(
													currency,
													currency.units,
													currency.buyPercent,
												),
											)}
										</span>
									</TableCell>
									<TableCell className="tabular-nums">
										{formatPercent(currency.sellPercent)}
										<span className="ml-2 text-muted-foreground">
											{formatPrice(
												exchangeValue(
													currency,
													currency.units,
													currency.sellPercent,
												),
											)}
										</span>
									</TableCell>
									{data.canManage && (
										<TableCell>
											<DropdownMenu>
												<DropdownMenuTrigger
													render={
														<Button
															variant="ghost"
															size="icon"
															className="size-8"
															disabled={pending}
														/>
													}
												>
													<EllipsisVerticalIcon />
													<span className="sr-only">
														Akcje
													</span>
												</DropdownMenuTrigger>
												<DropdownMenuContent
													align="end"
													className="w-40"
												>
													<DropdownMenuItem
														onClick={() =>
															setEditing(currency)
														}
													>
														<PencilIcon />
														Edytuj
													</DropdownMenuItem>
													<DropdownMenuItem
														variant="destructive"
														onClick={() =>
															setDeleting(currency)
														}
													>
														<Trash2Icon />
														Usuń
													</DropdownMenuItem>
												</DropdownMenuContent>
											</DropdownMenu>
										</TableCell>
									)}
								</TableRow>
							))}
						</TableBody>
					</Table>
				</div>
			) : (
				<Empty className="border">
					<EmptyHeader>
						<EmptyMedia variant="icon">
							<CoinsIcon />
						</EmptyMedia>
						<EmptyTitle>Brak walut</EmptyTitle>
						<EmptyDescription>
							Dodaj walutę z jej kursem, żeby skupować ją w
							kantorze.
						</EmptyDescription>
					</EmptyHeader>
				</Empty>
			)}
			{editing && (
				<CurrencyDialog
					key={editing.id}
					currency={editing}
					open
					onOpenChange={(open) => !open && setEditing(null)}
				/>
			)}
			<AlertDialog
				open={!!deleting}
				onOpenChange={(open) => !open && setDeleting(null)}
			>
				<AlertDialogContent>
					<AlertDialogHeader>
						<AlertDialogTitle>
							Usunąć walutę {deleting?.name}?
						</AlertDialogTitle>
						<AlertDialogDescription>
							Zapisane wymiany zostaną w historii z kursem z dnia
							wymiany.
						</AlertDialogDescription>
					</AlertDialogHeader>
					<AlertDialogFooter>
						<AlertDialogCancel>Anuluj</AlertDialogCancel>
						<AlertDialogAction variant="destructive" onClick={remove}>
							Usuń
						</AlertDialogAction>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialog>
		</div>
	);
}
