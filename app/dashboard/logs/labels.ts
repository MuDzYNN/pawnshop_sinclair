import type { AuditAction, Permission } from "@/app/generated/prisma/browser";
import { formatPrice } from "@/lib/format";
import { permissions } from "@/lib/permissions";

export const actionLabels: Record<AuditAction, string> = {
	ITEM_CREATED: "Dodano przedmiot",
	ITEM_UPDATED: "Edytowano przedmiot",
	ITEM_MOVED: "Przesunięto przedmiot",
	ITEM_DELETED: "Usunięto przedmiot",
	ALIAS_CREATED: "Dodano alias",
	ALIAS_DELETED: "Usunięto alias",
	IGNORED_CREATED: "Dodano do ignorowanych",
	IGNORED_DELETED: "Usunięto z ignorowanych",
	EMPLOYEE_CREATED: "Dodano pracownika",
	EMPLOYEE_UPDATED: "Edytowano pracownika",
	EMPLOYEE_ACTIVATED: "Aktywowano pracownika",
	EMPLOYEE_DEACTIVATED: "Dezaktywowano pracownika",
	RANK_CREATED: "Dodano rangę",
	RANK_UPDATED: "Edytowano rangę",
	RANK_MOVED: "Przesunięto rangę",
	RANK_DELETED: "Usunięto rangę",
	WEBHOOK_UPDATED: "Zapisano webhook",
	WEBHOOK_DELETED: "Usunięto webhook",
	WEBHOOK_TESTED: "Test webhooka",
	BUYBACK_COMPLETED: "Zatwierdzono skup",
	SALE_COMPLETED: "Zapisano sprzedaż PostOP",
	SALE_SETTLED: "Rozliczono sprzedaż PostOP",
	SALE_REOPENED: "Cofnięto rozliczenie sprzedaży",
	SALE_UPDATED: "Edytowano sprzedaż PostOP",
	SALE_DELETED: "Usunięto sprzedaż PostOP",
	CLIENT_CREATED: "Dodano klienta",
	CLIENT_UPDATED: "Edytowano klienta",
	CLIENT_ARCHIVED: "Zarchiwizowano klienta",
	CLIENT_RESTORED: "Przywrócono klienta",
	CLIENT_DEPOSIT: "Wpłata klienta",
	CLIENT_ADJUSTED: "Korekta salda klienta",
	CURRENCY_CREATED: "Dodano walutę",
	CURRENCY_UPDATED: "Edytowano walutę",
	CURRENCY_DELETED: "Usunięto walutę",
	EXCHANGE_BOUGHT: "Skup walut",
	EXCHANGE_SOLD: "Sprzedaż walut",
	LOGIN: "Logowanie",
	LOGIN_DENIED: "Odrzucone logowanie",
};

export const categories = {
	items: {
		label: "Przedmioty",
		actions: [
			"ITEM_CREATED",
			"ITEM_UPDATED",
			"ITEM_MOVED",
			"ITEM_DELETED",
			"ALIAS_CREATED",
			"ALIAS_DELETED",
			"IGNORED_CREATED",
			"IGNORED_DELETED",
		],
	},
	buybacks: { label: "Skup", actions: ["BUYBACK_COMPLETED"] },
	sales: {
		label: "Sprzedaż PostOP",
		actions: [
			"SALE_COMPLETED",
			"SALE_SETTLED",
			"SALE_REOPENED",
			"SALE_UPDATED",
			"SALE_DELETED",
		],
	},
	clients: {
		label: "Klienci",
		actions: [
			"CLIENT_CREATED",
			"CLIENT_UPDATED",
			"CLIENT_ARCHIVED",
			"CLIENT_RESTORED",
			"CLIENT_DEPOSIT",
			"CLIENT_ADJUSTED",
		],
	},
	exchange: {
		label: "Kantor",
		actions: [
			"CURRENCY_CREATED",
			"CURRENCY_UPDATED",
			"CURRENCY_DELETED",
			"EXCHANGE_BOUGHT",
			"EXCHANGE_SOLD",
		],
	},
	employees: {
		label: "Pracownicy",
		actions: [
			"EMPLOYEE_CREATED",
			"EMPLOYEE_UPDATED",
			"EMPLOYEE_ACTIVATED",
			"EMPLOYEE_DEACTIVATED",
		],
	},
	ranks: {
		label: "Rangi",
		actions: ["RANK_CREATED", "RANK_UPDATED", "RANK_MOVED", "RANK_DELETED"],
	},
	webhooks: {
		label: "Webhooki",
		actions: ["WEBHOOK_UPDATED", "WEBHOOK_DELETED", "WEBHOOK_TESTED"],
	},
	logins: { label: "Logowanie", actions: ["LOGIN", "LOGIN_DENIED"] },
} satisfies Record<string, { label: string; actions: AuditAction[] }>;

export type Category = keyof typeof categories;

const fieldLabels: Record<string, string> = {
	name: "Nazwa",
	note: "Notatka",
	buyPrice: "Cena skupu",
	sellPrice: "Cena sprzedaży",
	position: "Pozycja",
	restricted: "Zakazany",
	aliases: "Aliasy",
	item: "Przedmiot",
	discordId: "Discord ID",
	rank: "Ranga",
	active: "Aktywny",
	permissions: "Uprawnienia",
	url: "Adres",
	enabled: "Włączony",
	result: "Wynik",
	pieces: "Liczba sztuk",
	lines: "Przedmioty",
	status: "Status",
	payout: "Wypłata",
	bonus: "Bonus",
	profit: "Zysk",
	value: "Wartość",
	phone: "Telefon",
	notes: "Notatki",
	client: "Klient",
	balance: "Saldo",
	balancePayout: "Z salda klienta",
	amount: "Kwota",
	deposit: "Wpłacona gotówka",
	commission: "Prowizja",
	commissionPercent: "Prowizja (%)",
	bonusPercent: "Bonus (%)",
	bonusAmount: "Bonus ($)",
	currencies: "Waluty",
	units: "Ilość waluty",
	rate: "Kurs ($)",
	buyPercent: "Dla klienta (%)",
	sellPercent: "Przy sprzedaży (%)",
};

const priceFields = new Set([
	"buyPrice",
	"sellPrice",
	"payout",
	"bonus",
	"profit",
	"value",
	"balance",
	"balancePayout",
	"amount",
	"deposit",
	"commission",
	"bonusAmount",
]);

const saleStatuses: Record<string, string> = {
	PENDING: "oczekuje",
	SETTLED: "rozliczona",
};

const webhookResults: Record<string, string> = {
	sent: "wysłano",
	failed: "błąd Discorda",
	disabled: "wyłączony",
};

export const fieldLabel = (field: string) => fieldLabels[field] ?? field;

export function formatValue(field: string, value: unknown) {
	if (value === null || value === "") return "—";
	if (priceFields.has(field)) return formatPrice(value as number);
	if (typeof value === "boolean") return value ? "tak" : "nie";
	if (field === "status")
		return saleStatuses[value as string] ?? String(value);
	if (field === "result")
		return webhookResults[value as string] ?? String(value);
	if (field === "permissions") {
		const list = value as Permission[];
		return list.length
			? permissions
					.filter((p) => list.includes(p.value))
					.map((p) => p.label)
					.join(", ")
			: "brak";
	}
	if (Array.isArray(value)) return value.join(", ");
	return String(value);
}
