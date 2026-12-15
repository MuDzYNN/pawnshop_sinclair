import { Suspense } from "react";
import { getCurrenciesData } from "@/app/dashboard/currencies/data";
import { ExchangeView } from "@/app/dashboard/exchange/exchange-view";
import { Skeleton } from "@/components/ui/skeleton";
import { requirePermission } from "@/lib/session";

export default function ExchangePage() {
	return (
		<Suspense fallback={<Skeleton className="m-4 flex-1 lg:m-6" />}>
			<Exchange />
		</Suspense>
	);
}

async function Exchange() {
	const employee = await requirePermission("CREATE_EXCHANGES");
	return <ExchangeView fallback={await getCurrenciesData(employee)} />;
}
