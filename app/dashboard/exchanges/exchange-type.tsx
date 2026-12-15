import type { ExchangeType as Type } from "@/app/generated/prisma/browser";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export const typeLabels: Record<Type, string> = {
	BUY: "Skup",
	SELL: "Sprzedaż",
};

export function ExchangeType({ type }: { type: Type }) {
	return (
		<Badge
			variant="outline"
			className={cn(
				type === "BUY" &&
					"border-sky-500/40 text-sky-600 dark:text-sky-400",
				type === "SELL" &&
					"border-emerald-500/40 text-emerald-600 dark:text-emerald-400",
			)}
		>
			{typeLabels[type]}
		</Badge>
	);
}
