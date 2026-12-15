import { Suspense } from "react";
import { CurrenciesView } from "@/app/dashboard/currencies/currencies-view";
import { getCurrenciesData } from "@/app/dashboard/currencies/data";
import { Skeleton } from "@/components/ui/skeleton";
import { getCurrentEmployee } from "@/lib/session";

export default function CurrenciesPage() {
	return (
		<Suspense fallback={<Skeleton className="m-4 flex-1 lg:m-6" />}>
			<Currencies />
		</Suspense>
	);
}

async function Currencies() {
	const employee = await getCurrentEmployee();
	return <CurrenciesView fallback={await getCurrenciesData(employee)} />;
}
