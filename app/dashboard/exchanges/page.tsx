import { Suspense } from "react";
import { ExchangesView } from "@/app/dashboard/exchanges/exchanges-view";
import { Skeleton } from "@/components/ui/skeleton";
import { hasPermission } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { getCurrentEmployee } from "@/lib/session";

export default function ExchangesPage() {
	return (
		<Suspense fallback={<Skeleton className="m-4 flex-1 lg:m-6" />}>
			<Exchanges />
		</Suspense>
	);
}

async function Exchanges() {
	const actor = await getCurrentEmployee();
	// Employee filter only for those who see everyone's exchanges
	const employees = hasPermission(actor, "VIEW_EXCHANGES")
		? await prisma.employee.findMany({
				orderBy: { name: "asc" },
				select: { id: true, name: true },
			})
		: undefined;
	return <ExchangesView employees={employees} />;
}
