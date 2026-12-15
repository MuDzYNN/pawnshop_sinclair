"use client";

import {
	ChevronLeftIcon,
	ChevronRightIcon,
	FilterXIcon,
	SearchIcon,
} from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useRef, useState } from "react";
import useSWR from "swr";
import { SortHead, Stat } from "@/app/dashboard/buybacks/buybacks-view";
import { DateRangeFilter } from "@/app/dashboard/buybacks/date-range-filter";
import type { ExchangesData } from "@/app/dashboard/exchanges/data";
import { ExchangeDetails } from "@/app/dashboard/exchanges/exchange-details";
import {
	ExchangeType,
	typeLabels,
} from "@/app/dashboard/exchanges/exchange-type";
import { Button } from "@/components/ui/button";
import { ExportMenu } from "@/components/dashboard/export-menu";
import {
	InputGroup,
	InputGroupAddon,
	InputGroupInput,
} from "@/components/ui/input-group";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import { formatAmount, formatDateTime, formatPrice } from "@/lib/format";
import { keys } from "@/lib/swr";
import { cn } from "@/lib/utils";

type Sort = "createdAt" | "value";

const FILTERS = ["q", "from", "to", "employee", "type"];

const typeFilters = [
	{ value: "all", label: "Skup i sprzedaż" },
	{ value: "BUY", label: typeLabels.BUY },
	{ value: "SELL", label: typeLabels.SELL },
];

export function ExchangesView({
	employees,
}: {
	employees?: { id: string; name: string }[];
}) {
	const router = useRouter();
	const pathname = usePathname();
	const searchParams = useSearchParams();
	const { data } = useSWR<ExchangesData>(
		`${keys.exchanges}?${searchParams}`,
	);
	const [query, setQuery] = useState(searchParams.get("q") ?? "");
	const [selectedId, setSelectedId] = useState<string | null>(null);
	const debounce = useRef<ReturnType<typeof setTimeout>>(undefined);

	const sort = searchParams.get("sort") ?? "createdAt";
	const order = searchParams.get("order") ?? "desc";
	const page = Number(searchParams.get("page")) || 1;
	const pages = data ? Math.max(Math.ceil(data.total / data.pageSize), 1) : 1;
	const filtered = FILTERS.some((key) => searchParams.has(key));
	const selected =
		data?.exchanges.find((exchange) => exchange.id === selectedId) ?? null;
	const columns = employees ? 7 : 6;

	// Any change other than the page itself goes back to the first page
	function update(changes: Record<string, string | undefined>) {
		const params = new URLSearchParams(searchParams);
		for (const [key, value] of Object.entries(changes)) {
			if (value) params.set(key, value);
			else params.delete(key);
		}
		if (!("page" in changes)) params.delete("page");
		router.replace(params.size ? `${pathname}?${params}` : pathname, {
			scroll: false,
		});
	}

	function search(value: string) {
		setQuery(value);
		clearTimeout(debounce.current);
		debounce.current = setTimeout(
			() => update({ q: value.trim() || undefined }),
			300,
		);
	}

	function sortBy(column: Sort) {
		update({
			sort: column,
			order: sort === column && order === "desc" ? "asc" : "desc",
		});
	}

	function clearFilters() {
		setQuery("");
		update(Object.fromEntries(FILTERS.map((key) => [key, undefined])));
	}

	return (
		<div className="flex flex-col gap-4 p-4 lg:p-6">
			<div>
				<h2 className="text-xl font-semibold">Historia wymian</h2>
				<p className="text-sm text-muted-foreground">
					{employees
						? "Wymiany walut wszystkich pracowników."
						: "Twoje wymiany walut."}
				</p>
			</div>
			<div className="grid gap-4 sm:grid-cols-3">
				<Stat
					label="Wypłacono za skup"
					value={data && formatPrice(data.sums.bought)}
				/>
				<Stat
					label="Otrzymano ze sprzedaży"
					value={data && formatPrice(data.sums.sold)}
				/>
				<Stat
					label="Zysk ze skupu"
					value={data && formatPrice(data.sums.profit)}
					className={cn(
						data && data.sums.profit < 0 && "text-destructive",
					)}
				/>
			</div>
			<div className="flex flex-wrap items-center gap-2">
				<InputGroup className="max-w-xs">
					<InputGroupAddon>
						<SearchIcon />
					</InputGroupAddon>
					<InputGroupInput
						placeholder="Numer lub waluta…"
						value={query}
						onChange={(e) => search(e.target.value)}
					/>
				</InputGroup>
				<DateRangeFilter
					from={searchParams.get("from") ?? undefined}
					to={searchParams.get("to") ?? undefined}
					onChange={(from, to) => update({ from, to })}
				/>
				<Select
					items={typeFilters}
					value={searchParams.get("type") ?? "all"}
					onValueChange={(value) =>
						update({
							type: value && value !== "all" ? value : undefined,
						})
					}
				>
					<SelectTrigger className="w-44">
						<SelectValue />
					</SelectTrigger>
					<SelectContent>
						{typeFilters.map((type) => (
							<SelectItem key={type.value} value={type.value}>
								{type.label}
							</SelectItem>
						))}
					</SelectContent>
				</Select>
				{employees && (
					<Select
						items={[
							{ value: "all", label: "Wszyscy pracownicy" },
							...employees.map((employee) => ({
								value: employee.id,
								label: employee.name,
							})),
						]}
						value={searchParams.get("employee") ?? "all"}
						onValueChange={(value) =>
							update({
								employee:
									value && value !== "all"
										? value
										: undefined,
							})
						}
					>
						<SelectTrigger className="w-52">
							<SelectValue />
						</SelectTrigger>
						<SelectContent>
							<SelectItem value="all">
								Wszyscy pracownicy
							</SelectItem>
							{employees.map((employee) => (
								<SelectItem
									key={employee.id}
									value={employee.id}
								>
									{employee.name}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
				)}
				{filtered && (
					<Button variant="ghost" onClick={clearFilters}>
						<FilterXIcon />
						Wyczyść filtry
					</Button>
				)}
				<ExportMenu
					href={(format) => {
						const params = new URLSearchParams(searchParams);
						params.set("format", format);
						return `${keys.exchanges}/export?${params}`;
					}}
				/>
			</div>
			<div className="overflow-hidden rounded-lg border">
				<Table>
					<TableHeader className="bg-muted">
						<TableRow>
							<SortHead
								label="Data"
								column="createdAt"
								sort={sort}
								order={order}
								onSort={sortBy}
							/>
							<TableHead>Numer</TableHead>
							{employees && <TableHead>Pracownik</TableHead>}
							<TableHead className="w-0">Typ</TableHead>
							<TableHead>Waluty</TableHead>
							<SortHead
								label="Wartość"
								column="value"
								sort={sort}
								order={order}
								onSort={sortBy}
								className="w-0 text-right"
							/>
							<TableHead className="w-0 text-right">Zysk</TableHead>
						</TableRow>
					</TableHeader>
					<TableBody>
						{!data &&
							Array.from({ length: 8 }, (_, index) => (
								<TableRow key={index}>
									<TableCell colSpan={columns}>
										<Skeleton className="h-5" />
									</TableCell>
								</TableRow>
							))}
						{data?.exchanges.map((exchange) => (
							<TableRow
								key={exchange.id}
								className="cursor-pointer [&>td]:py-1.5"
								onClick={() => setSelectedId(exchange.id)}
							>
								<TableCell className="tabular-nums">
									{formatDateTime(exchange.createdAt)}
								</TableCell>
								<TableCell className="font-mono text-xs text-muted-foreground">
									{exchange.number}
								</TableCell>
								{employees && (
									<TableCell>{exchange.employee.name}</TableCell>
								)}
								<TableCell>
									<ExchangeType type={exchange.type} />
								</TableCell>
								<TableCell>
									<div className="max-w-80 truncate">
										{exchange.lines
											.map(
												(line) =>
													`${line.name} ×${formatAmount(line.amount)}`,
											)
											.join(", ")}
									</div>
								</TableCell>
								<TableCell className="text-right font-medium tabular-nums">
									{formatPrice(exchange.value)}
								</TableCell>
								<TableCell
									className={cn(
										"text-right tabular-nums",
										exchange.profit < 0 && "text-destructive",
										exchange.profit > 0 && "text-emerald-500",
									)}
								>
									{exchange.type === "BUY"
										? formatPrice(exchange.profit)
										: "—"}
								</TableCell>
							</TableRow>
						))}
						{data && !data.exchanges.length && (
							<TableRow>
								<TableCell
									colSpan={columns}
									className="h-24 text-center text-muted-foreground"
								>
									{filtered
										? "Brak wymian dla wybranych filtrów."
										: "Nie ma jeszcze żadnych wymian."}
								</TableCell>
							</TableRow>
						)}
					</TableBody>
				</Table>
			</div>
			{data && data.total > data.pageSize && (
				<div className="flex items-center justify-end gap-2 text-sm text-muted-foreground tabular-nums">
					<span className="mr-2">
						{(page - 1) * data.pageSize + 1}–
						{Math.min(page * data.pageSize, data.total)} z{" "}
						{data.total}
					</span>
					<Button
						variant="outline"
						size="icon"
						disabled={page <= 1}
						onClick={() =>
							update({
								page: page > 2 ? String(page - 1) : undefined,
							})
						}
					>
						<ChevronLeftIcon />
						<span className="sr-only">Poprzednia strona</span>
					</Button>
					<Button
						variant="outline"
						size="icon"
						disabled={page >= pages}
						onClick={() => update({ page: String(page + 1) })}
					>
						<ChevronRightIcon />
						<span className="sr-only">Następna strona</span>
					</Button>
				</div>
			)}
			<ExchangeDetails
				exchange={selected}
				onClose={() => setSelectedId(null)}
			/>
		</div>
	);
}
