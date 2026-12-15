"use client";

import {
	startTransition,
	useActionState,
	useState,
	type FormEvent,
	type ReactElement,
} from "react";
import { toast } from "sonner";
import { mutate } from "swr";
import {
	saveCurrency,
	type FormState,
} from "@/app/dashboard/currencies/actions";
import type { CurrenciesData } from "@/app/dashboard/currencies/data";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogClose,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "@/components/ui/dialog";
import {
	Field,
	FieldDescription,
	FieldError,
	FieldGroup,
	FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { errorMessages } from "@/lib/errors";
import { keys } from "@/lib/swr";

type Currency = CurrenciesData["currencies"][number];

type Props = {
	currency?: Currency;
	trigger?: ReactElement;
	open?: boolean;
	onOpenChange?: (open: boolean) => void;
};

export function CurrencyDialog({
	currency,
	trigger,
	open,
	onOpenChange,
}: Props) {
	const [internalOpen, setInternalOpen] = useState(false);
	const isOpen = open ?? internalOpen;
	const setOpen = onOpenChange ?? setInternalOpen;

	return (
		<Dialog open={isOpen} onOpenChange={setOpen}>
			{trigger && <DialogTrigger render={trigger} />}
			<DialogContent className="sm:max-w-md">
				<DialogHeader>
					<DialogTitle>
						{currency ? "Edytuj walutę" : "Nowa waluta"}
					</DialogTitle>
					<DialogDescription>
						Nazwa taka jak w ekwipunku, żeby import ją rozpoznał.
					</DialogDescription>
				</DialogHeader>
				<CurrencyForm
					currency={currency}
					onSaved={() => setOpen(false)}
				/>
			</DialogContent>
		</Dialog>
	);
}

function CurrencyForm({
	currency,
	onSaved,
}: {
	currency?: Currency;
	onSaved: () => void;
}) {
	const [state, action, pending] = useActionState(
		async (prev: FormState, formData: FormData) => {
			const result = await saveCurrency(prev, formData);
			if (result.ok) {
				toast.success(currency ? "Zapisano walutę" : "Dodano walutę");
				mutate(keys.currencies);
				onSaved();
			}
			return result;
		},
		{},
	);
	const errors = state.fieldErrors;

	// No automatic form reset on validation errors
	function submit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		const formData = new FormData(event.currentTarget);
		startTransition(() => action(formData));
	}

	return (
		<form onSubmit={submit} className="flex flex-col gap-6">
			{currency && <input type="hidden" name="id" value={currency.id} />}
			<FieldGroup>
				<Field data-invalid={!!errors?.name}>
					<FieldLabel htmlFor="name">Nazwa</FieldLabel>
					<Input
						id="name"
						name="name"
						defaultValue={currency?.name}
						placeholder="Np. Szwedzka korona"
						aria-invalid={!!errors?.name}
						required
					/>
					<FieldError>
						{errors?.name && errorMessages[errors.name[0]]}
					</FieldError>
				</Field>
				<div className="grid grid-cols-2 gap-4">
					<Field data-invalid={!!errors?.units}>
						<FieldLabel htmlFor="units">Ilość waluty</FieldLabel>
						<Input
							id="units"
							name="units"
							type="number"
							min={1}
							step={1}
							inputMode="numeric"
							defaultValue={currency?.units}
							placeholder="7000"
							aria-invalid={!!errors?.units}
							required
						/>
						<FieldError>
							{errors?.units && errorMessages[errors.units[0]]}
						</FieldError>
					</Field>
					<Field data-invalid={!!errors?.rate}>
						<FieldLabel htmlFor="rate">Jest warta ($)</FieldLabel>
						<Input
							id="rate"
							name="rate"
							type="number"
							min={1}
							step={1}
							inputMode="numeric"
							defaultValue={currency?.rate}
							placeholder="1000"
							aria-invalid={!!errors?.rate}
							required
						/>
						<FieldError>
							{errors?.rate && errorMessages[errors.rate[0]]}
						</FieldError>
					</Field>
				</div>
				<div className="grid grid-cols-2 gap-4">
					<Field data-invalid={!!errors?.buyPercent}>
						<FieldLabel htmlFor="buyPercent">
							Dla klienta (%)
						</FieldLabel>
						<Input
							id="buyPercent"
							name="buyPercent"
							type="number"
							min={0}
							max={100}
							step="any"
							inputMode="decimal"
							defaultValue={currency?.buyPercent ?? 50}
							aria-invalid={!!errors?.buyPercent}
							required
						/>
						<FieldDescription>
							Ile wypłacamy przy skupie
						</FieldDescription>
						<FieldError>
							{errors?.buyPercent &&
								errorMessages[errors.buyPercent[0]]}
						</FieldError>
					</Field>
					<Field data-invalid={!!errors?.sellPercent}>
						<FieldLabel htmlFor="sellPercent">
							Przy sprzedaży (%)
						</FieldLabel>
						<Input
							id="sellPercent"
							name="sellPercent"
							type="number"
							min={0}
							max={100}
							step="any"
							inputMode="decimal"
							defaultValue={currency?.sellPercent ?? 75}
							aria-invalid={!!errors?.sellPercent}
							required
						/>
						<FieldDescription>
							Ile dostajemy przy odsprzedaży
						</FieldDescription>
						<FieldError>
							{errors?.sellPercent &&
								errorMessages[errors.sellPercent[0]]}
						</FieldError>
					</Field>
				</div>
			</FieldGroup>
			{state.error && (
				<p className="text-sm text-destructive">
					{errorMessages[state.error]}
				</p>
			)}
			<DialogFooter>
				<DialogClose render={<Button variant="outline" />}>
					Anuluj
				</DialogClose>
				<Button type="submit" disabled={pending}>
					{currency ? "Zapisz" : "Dodaj"}
				</Button>
			</DialogFooter>
		</form>
	);
}
