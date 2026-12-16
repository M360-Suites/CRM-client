import { Mail, Phone } from "lucide-react";
import { useGetPipelineBoard } from "@/hooks/pipeline/get_pipeline_board";
import { Deal } from "@/types/pipeline";
import { parseCartItems } from "@/lib/deal";
import { formatRelativeDateTime, getInitials, toUTC } from "@/lib/utils";
import DealOwner from "./deal_owner";
import { formatMoney } from "@/lib/currency";

const formatFieldLabel = (key: string) =>
	key
		.replace(/[_-]+/g, " ")
		.replace(/([a-z])([A-Z])/g, "$1 $2")
		.trim()
		.replace(/\b\w/g, (c) => c.toUpperCase());

const formatFieldValue = (value: unknown): string => {
	if (value === null || value === undefined) return "";
	if (Array.isArray(value)) {
		return value.map(formatFieldValue).filter(Boolean).join(", ");
	}
	if (typeof value === "object") {
		// Show a flat object as "key: value" pairs rather than raw JSON
		return Object.entries(value as Record<string, unknown>)
			.map(([k, v]) => {
				const formatted = formatFieldValue(v);
				return formatted ? `${formatFieldLabel(k)}: ${formatted}` : "";
			})
			.filter(Boolean)
			.join(", ");
	}
	return String(value).trim();
};

const renderFieldValue = (value: string) => {
	if (/^https?:\/\//i.test(value)) {
		return (
			<a
				href={value}
				target="_blank"
				rel="noopener noreferrer"
				className="text-[#0091FE] hover:underline"
			>
				{value}
			</a>
		);
	}
	if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
		return (
			<a href={`mailto:${value}`} className="text-[#0091FE] hover:underline">
				{value}
			</a>
		);
	}
	return value;
};

export default function DealDetail({ deal }: { deal: Deal }) {
	const { data: pipelineBoard } = useGetPipelineBoard();
	const stage = pipelineBoard?.stages.find((s) => s.id === deal.stage_id);
	const fields = deal.custom_fields;

	const cartItems = parseCartItems(fields.cart_items);
	const cartCurrency = cartItems.find((i) => i.currency)?.currency;
	const cartTotal =
		formatFieldValue(fields.cart_total) ||
		formatMoney(
			cartItems.reduce((sum, i) => sum + (i.unitPrice ?? 0) * (i.quantity ?? 1), 0),
			cartCurrency,
		);

	// Rows with nothing to show are left out
	const rows = [
		{ label: "Value", value: formatMoney(deal.value, deal.currency) },
		{ label: "Stage", value: stage?.name },
		{ label: "Source", value: deal.source },
		{ label: "Industry", value: deal.industry },
		{ label: "Company", value: deal.company?.name },
		{
			label: "Stage Changed",
			value: deal.stage_changed_at
				? formatRelativeDateTime(deal.stage_changed_at)
				: undefined,
		},
		{ label: "Created", value: toUTC(deal.created_at) },
		{ label: "Last Updated", value: toUTC(deal.updated_at) },
	].filter((row) => row.value);

	// Fields shown elsewhere in the panel, or not useful to people
	const hiddenCustomFields = new Set([
		"hostname",
		"industry",
		"company",
		"company_name",
		...deal.contactFieldKeys,
	]);
	if (cartItems.length > 0) {
		hiddenCustomFields.add("cart_items");
		hiddenCustomFields.add("cart_total");
	}

	const customFields = Object.entries(fields)
		.filter(([key]) => !hiddenCustomFields.has(key))
		.map(([key, value]) => ({
			key,
			label: formatFieldLabel(key),
			value: formatFieldValue(value),
		}))
		.filter((field) => field.value);

	return (
		<div className="p-4 flex flex-col gap-10">
			<div className="flex flex-row items-start gap-4 flex-1">
				<div className="bg-[#D8F3F1] h-10 w-10 shrink-0 rounded-full flex items-center justify-center text-base font-medium text-[#2F9E94]">
					{getInitials(deal.title)}
				</div>
				<div className="flex flex-col gap-2 min-w-0">
					<div className="flex flex-col items-start">
						<span className="text-sm font-medium text-foreground break-words">
							{deal.title}
						</span>
						<span className="text-sm text-foreground/70">
							{formatMoney(deal.value, deal.currency)}
						</span>
					</div>
					{stage && (
						<div
							className={`px-3 py-1 rounded-full text-xs font-normal self-start capitalize text-white ${
								stage.is_won
									? "bg-[#00B3A6]"
									: stage.is_lost
										? "bg-[#FB3748]"
										: "bg-[#0091FE]"
							}`}
						>
							{stage.name}
						</div>
					)}
				</div>
			</div>

			{(deal.contact || deal.emails.length > 0 || deal.phones.length > 0) && (
				<div className="flex flex-col gap-2">
					{deal.contact && (
						<div className="flex flex-col">
							<span className="text-base font-medium text-foreground">Contact</span>
							<span className="text-sm text-foreground/70">{deal.contact.name}</span>
						</div>
					)}
					{deal.contact && !deal.contact.email && (
						<span className="text-xs text-[#92400E]">
							No email on this contact, so automation emails to them won&apos;t send.
						</span>
					)}
					{deal.emails.map((email) => (
						<a
							key={email}
							href={`mailto:${email}`}
							className="flex items-center gap-3 rounded-lg border border-border px-3 py-2.5 text-sm text-foreground hover:bg-muted min-w-0"
						>
							<Mail className="size-4 shrink-0 text-[#0091FE]" />
							<span className="truncate">{email}</span>
						</a>
					))}
					{deal.phones.map((phone) => (
						<a
							key={phone}
							href={`tel:${phone.replace(/[^\d+]/g, "")}`}
							className="flex items-center gap-3 rounded-lg border border-border px-3 py-2.5 text-sm text-foreground hover:bg-muted min-w-0"
						>
							<Phone className="size-4 shrink-0 text-[#0091FE]" />
							<span className="truncate">{phone}</span>
						</a>
					))}
				</div>
			)}

			{cartItems.length > 0 && (
				<div className="flex flex-col gap-2">
					<span className="text-base font-medium text-foreground">
						Cart items ({cartItems.length})
					</span>
					<ul className="flex flex-col divide-y divide-border rounded-lg border border-border">
						{cartItems.map((item, i) => {
							const qty = item.quantity ?? 1;
							const unit = item.unitPrice ?? 0;
							const detail = [item.group, item.option]
								.filter(Boolean)
								.join(" · ");
							return (
								<li
									key={item.mediaId ?? i}
									className="flex items-start justify-between gap-4 px-3 py-2.5"
								>
									<div className="flex flex-col min-w-0">
										<span className="text-sm text-foreground break-words">
											{item.mediaName || "Untitled item"}
										</span>
										{detail && (
											<span className="text-xs text-foreground/60">
												{detail}
											</span>
										)}
										<span className="text-xs text-foreground/60">
											{qty} × {formatMoney(unit, item.currency)}
										</span>
									</div>
									<span className="text-sm font-medium text-foreground shrink-0">
										{formatMoney(unit * qty, item.currency)}
									</span>
								</li>
							);
						})}
						<li className="flex items-center justify-between gap-4 px-3 py-2.5 bg-muted/50">
							<span className="text-sm font-medium text-foreground">
								Estimated total
							</span>
							<span className="text-sm font-semibold text-foreground">
								{cartTotal}
							</span>
						</li>
					</ul>
				</div>
			)}

			{deal.summary && cartItems.length === 0 && (
				<div className="flex flex-col gap-2">
					<span className="text-base font-medium text-foreground">Summary</span>
					<p className="text-sm text-foreground/70 whitespace-pre-wrap break-words">
						{deal.summary}
					</p>
				</div>
			)}

			<div className="flex flex-col w-full">
				{rows.map((row) => (
					<div
						key={row.label}
						className="py-2 flex justify-between gap-4 w-full"
					>
						<span className="shrink-0">{row.label}</span>
						<p className="text-sm text-foreground/70 text-right min-w-0 break-words">
							{row.value}
						</p>
					</div>
				))}
			</div>

			{customFields.length > 0 && (
				<div className="flex flex-col gap-2">
					<span className="text-base font-medium text-foreground">
						Custom Fields
					</span>
					<div className="flex flex-col w-full">
						{customFields.map((field) => (
							<div
								key={field.key}
								className="py-2 flex justify-between gap-4 w-full"
							>
								<span className="shrink-0">{field.label}</span>
								<p className="text-sm text-foreground/70 text-right min-w-0 break-words">
									{renderFieldValue(field.value)}
								</p>
							</div>
						))}
					</div>
				</div>
			)}

			<DealOwner deal={deal} teamMembers={pipelineBoard?.team_members ?? []} />
		</div>
	);
}
