import type { ExchangeType } from "@/app/generated/prisma/browser";
import { formatAmount, formatPrice } from "@/lib/format";

type Rate = { units: number; rate: number };

export type ExchangeLine = Rate & {
	amount: number;
	buyPercent: number;
	sellPercent: number;
};

// Whole dollars for an amount of the currency at a percent of its rate
export const exchangeValue = (
	{ units, rate }: Rate,
	amount: number,
	percent: number,
) => Math.round((amount * rate * percent) / (units * 100));

export const linePercent = (
	line: Pick<ExchangeLine, "buyPercent" | "sellPercent">,
	type: ExchangeType,
) =>
	type === "BUY" ? line.buyPercent : line.sellPercent;

export const lineValue = (line: ExchangeLine, type: ExchangeType) =>
	exchangeValue(line, line.amount, linePercent(line, type));

// Profit of a purchase is what it sells for later less the payout
export function exchangeTotals(lines: ExchangeLine[], type: ExchangeType) {
	const sum = (of: ExchangeType) =>
		lines.reduce((total, line) => total + lineValue(line, of), 0);
	const value = sum(type);
	return {
		value,
		saleValue: sum("SELL"),
		profit: type === "BUY" ? sum("SELL") - value : 0,
	};
}

// "7 000 = 1 000 $"
export const formatRate = ({ units, rate }: Rate) =>
	`${formatAmount(units)} = ${formatPrice(rate)}`;

export const formatPercent = (percent: number) =>
	`${percent.toLocaleString("pl-PL")}%`;
