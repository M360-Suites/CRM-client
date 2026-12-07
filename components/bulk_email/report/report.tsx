"use client";

import { useState } from "react";
import Link from "next/link";
import {
	Ban,
	ChevronLeft,
	Flag,
	LucideIcon,
	MailCheck,
	MailOpen,
	MailX,
	MousePointerClick,
	Search,
	TriangleAlert,
	UserX,
	Users,
} from "lucide-react";
import {
	useBroadcast,
	useBroadcastRecipients,
	useCancelBroadcast,
} from "@/hooks/bulk_email/broadcasts";
import { useDebounced } from "@/hooks/bulk_email/use_debounced";
import { formatRelativeDateTime } from "@/lib/utils";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import {
	BroadcastStats,
	RecipientEngagement,
	RecipientStatus,
} from "@/types/bulk_email";
import {
	RECIPIENT_STATUS_STYLES,
	STATUS_STYLES,
	audienceSummary,
	personName,
} from "../data";
import Pager from "../pager";
import { ReportSkeleton, TableRowsSkeleton } from "../skeletons";

const PAGE_SIZE = 20;

type StatCard = {
	label: string;
	icon: LucideIcon;
	// icon colour, card tint + border, progress bar fill
	color: string;
	bg: string;
	bar: string;
	value: string;
	fill: number; // 0-100
	caption: string;
};

// 42.5 -> "42.5", 40 -> "40"
const pct = (n: number) => `${Math.round(n * 10) / 10}%`;

function statCards(stats: BroadcastStats): StatCard[] {
	const total = stats.total ?? 0;
	const share = (n = 0) => (total ? (n / total) * 100 : 0);
	const count = (
		n: number | undefined,
		card: Omit<StatCard, "value" | "fill" | "caption">,
	): StatCard => ({
		...card,
		value: (n ?? 0).toLocaleString(),
		fill: share(n),
		caption: `${pct(share(n))} of recipients`,
	});
	const openRate = stats.open_rate ?? 0;
	const clickRate = stats.click_rate ?? 0;

	return [
		{
			label: "Recipients",
			icon: Users,
			color: "#0091FE",
			bg: "bg-[#EFF6FF] border-[#BFDBFE]",
			bar: "bg-[#0091FE]",
			value: total.toLocaleString(),
			fill: total ? 100 : 0,
			caption: "In this send",
		},
		count(stats.delivered ?? stats.sent, {
			label: "Delivered",
			icon: MailCheck,
			color: "#059669",
			bg: "bg-[#ECFDF5] border-[#A7F3D0]",
			bar: "bg-[#10B981]",
		}),
		{
			label: "Open rate",
			icon: MailOpen,
			color: "#7C3AED",
			bg: "bg-[#F5F3FF] border-[#DDD6FE]",
			bar: "bg-[#8B5CF6]",
			value: pct(openRate),
			fill: openRate,
			caption: `${(stats.opened ?? 0).toLocaleString()} opened`,
		},
		{
			label: "Click rate",
			icon: MousePointerClick,
			color: "#0D9488",
			bg: "bg-[#F0FDFA] border-[#99F6E4]",
			bar: "bg-[#14B8A6]",
			value: pct(clickRate),
			fill: clickRate,
			caption: `${(stats.clicked ?? 0).toLocaleString()} clicked · ${pct(stats.click_to_open_rate ?? 0)} of opens`,
		},
		count(stats.bounced, {
			label: "Bounced",
			icon: MailX,
			color: "#DC2626",
			bg: "bg-[#FEF2F2] border-[#FECACA]",
			bar: "bg-[#EF4444]",
		}),
		count(stats.complained, {
			label: "Complaints",
			icon: Flag,
			color: "#C2410C",
			bg: "bg-[#FFF7ED] border-[#FED7AA]",
			bar: "bg-[#F97316]",
		}),
		count(stats.failed, {
			label: "Failed",
			icon: TriangleAlert,
			color: "#BE123C",
			bg: "bg-[#FFF1F2] border-[#FECDD3]",
			bar: "bg-[#F43F5E]",
		}),
		count(stats.skipped, {
			label: "Skipped",
			icon: UserX,
			color: "#64748B",
			bg: "bg-[#F8FAFC] border-[#E2E8F0]",
			bar: "bg-[#94A3B8]",
		}),
	];
}

const ENGAGEMENT: { label: string; value: RecipientEngagement | "all" }[] = [
	{ label: "Any engagement", value: "all" },
	{ label: "Opened", value: "opened" },
	{ label: "Clicked", value: "clicked" },
	{ label: "Not opened", value: "not_opened" },
];

// "Nov 23 at 10:53am", plus "· 3×" when it happened more than once
function EngagementCell({ at, count }: { at?: string | null; count?: number }) {
	if (!at) return <span className="text-xs text-[#94A3B8]">—</span>;
	return (
		<span className="text-xs text-[#334155] whitespace-nowrap">
			{formatRelativeDateTime(at)}
			{(count ?? 0) > 1 && (
				<span className="ml-1.5 rounded-full bg-[#F1F5F9] px-1.5 py-0.5 text-[10px] font-medium text-[#475569]">
					{count}×
				</span>
			)}
		</span>
	);
}

const FILTERS: { label: string; value: RecipientStatus | "all" }[] = [
	{ label: "All", value: "all" },
	{ label: "Sent", value: "sent" },
	{ label: "Queued", value: "queued" },
	{ label: "Bounced", value: "bounced" },
	{ label: "Complained", value: "complained" },
	{ label: "Failed", value: "failed" },
	{ label: "Skipped", value: "skipped" },
];

export default function BroadcastReport({ id }: { id: string }) {
	const { data: broadcast, isLoading, isError } = useBroadcast(id);
	const cancel = useCancelBroadcast();
	const [status, setStatus] = useState<RecipientStatus | "all">("all");
	const [engagement, setEngagement] = useState<RecipientEngagement | "all">(
		"all",
	);
	const [search, setSearch] = useState("");
	const [page, setPage] = useState(1);
	const term = useDebounced(search.trim());

	const recipients = useBroadcastRecipients({
		id,
		status: status === "all" ? undefined : status,
		engagement: engagement === "all" ? undefined : engagement,
		search: term || undefined,
		page,
		limit: PAGE_SIZE,
	});
	// Skeletons also cover a new search, filter or page while it loads
	const recipientsLoading =
		recipients.isLoading || recipients.isPlaceholderData;
	const rows = recipientsLoading ? [] : (recipients.data?.data ?? []);

	if (isLoading) return <ReportSkeleton />;
	if (isError || !broadcast) {
		return (
			<div className="flex flex-col items-center gap-4 py-24">
				<span className="text-base text-foreground">
					This email couldn&apos;t be found
				</span>
				<Link
					href="/bulk-email"
					className="text-sm text-[#0091FE] hover:underline"
				>
					Back to Bulk Email
				</Link>
			</div>
		);
	}

	const stats = broadcast.stats ?? {};
	const cancellable =
		broadcast.status === "scheduled" || broadcast.status === "sending";
	const when =
		broadcast.completed_at ?? broadcast.started_at ?? broadcast.scheduled_at;

	return (
		<div className="w-full flex flex-col gap-8 pt-8 pb-8">
			<div className="flex max-md:flex-col max-md:items-start gap-4 items-center justify-between">
				<div className="flex items-start gap-3 min-w-0">
					<Link
						href="/bulk-email"
						aria-label="Back"
						className="mt-1 p-1 rounded hover:bg-gray-100"
					>
						<ChevronLeft size={16} color="#94A3B8" />
					</Link>
					<div className="flex flex-col gap-1 min-w-0">
						<div className="flex items-center gap-3">
							<h2 className="xl:text-2xl text-lg font-medium text-[#3A2418] truncate">
								{broadcast.name}
							</h2>
							<span
								className={`rounded-full px-2.5 py-1 text-[10px] font-semibold tracking-wider uppercase ${STATUS_STYLES[broadcast.status] ?? STATUS_STYLES.draft}`}
							>
								{broadcast.status}
							</span>
						</div>
						<span className="text-sm text-foreground truncate">
							{broadcast.subject}
						</span>
						<span className="text-xs text-[#64748B]">
							To {audienceSummary(broadcast.audience).label.toLowerCase()}
							{when &&
								` · ${broadcast.status === "scheduled" ? "Scheduled for" : "Sent"} ${formatRelativeDateTime(when)}`}
							{personName(broadcast.sent_by ?? broadcast.created_by) &&
								` by ${personName(broadcast.sent_by ?? broadcast.created_by)}`}
						</span>
					</div>
				</div>
				{cancellable && (
					<button
						onClick={() => cancel.mutate(id)}
						disabled={cancel.isPending}
						className="flex items-center gap-2 rounded-full border border-[#FCD34D] bg-[#FFFBEB] px-4 py-2 text-sm text-[#B45309] hover:bg-amber-100 cursor-pointer disabled:opacity-60"
					>
						<Ban size={14} />
						Cancel send
					</button>
				)}
			</div>

			{broadcast.error && (
				<div className="rounded-[12px] border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm text-[#B91C1C]">
					{broadcast.error}
				</div>
			)}

			<div className="grid lg:grid-cols-4 grid-cols-2 gap-4">
				{statCards(stats).map(
					({ label, icon: Icon, color, bg, bar, value, fill, caption }) => (
						<div
							key={label}
							className={`flex flex-col gap-3 rounded-xl border p-4 hover:shadow-sm transition-shadow ${bg}`}
						>
							<div className="flex items-center gap-2.5">
								<div className="rounded-full p-2 bg-white shadow-xs">
									<Icon className="size-4" color={color} />
								</div>
								<span className="text-sm font-medium text-[#334155]">
									{label}
								</span>
							</div>
							<span className="text-2xl font-semibold text-[#0F172A]">
								{value}
							</span>
							<div className="flex flex-col gap-1.5">
								<div className="h-1.5 w-full rounded-full bg-white/80 overflow-hidden">
									<div
										className={`h-full rounded-full ${bar}`}
										style={{ width: `${Math.min(100, fill)}%` }}
									/>
								</div>
								<span className="text-xs text-[#64748B] truncate">
									{caption}
								</span>
							</div>
						</div>
					),
				)}
			</div>

			<div className="flex flex-col gap-4">
				<div className="flex flex-wrap gap-3 items-center justify-between">
					<div className="flex max-md:flex-col gap-3 md:items-center max-md:w-full">
						<div className="border border-[#D9E1E8] md:w-72 w-full rounded-full bg-[#F2F7FB] flex items-center gap-2 py-2.5 px-4">
							<Search color="#3A2418" size={18} />
							<input
								type="text"
								value={search}
								onChange={(e) => {
									setSearch(e.target.value);
									setPage(1);
								}}
								placeholder="Search recipients..."
								className="flex-1 text-sm outline-0"
							/>
						</div>
						<Select
							value={engagement}
							onValueChange={(v) => {
								setEngagement(v as RecipientEngagement | "all");
								setPage(1);
							}}
						>
							<SelectTrigger
								className={`rounded-full px-4 py-2.5 h-auto text-sm cursor-pointer ${
									engagement === "all"
										? "border-[#D9E1E8] bg-[#F2F7FB] text-[#334155]"
										: "border-[#C4B5FD] bg-[#F5F3FF] text-[#6D28D9]"
								}`}
							>
								<MailOpen size={15} />
								<SelectValue />
							</SelectTrigger>
							<SelectContent position="popper" align="start">
								{ENGAGEMENT.map((e) => (
									<SelectItem key={e.value} value={e.value} className="text-sm">
										{e.label}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
					</div>
					<div className="flex flex-wrap items-center gap-1">
						{FILTERS.map((f) => (
							<button
								key={f.value}
								onClick={() => {
									setStatus(f.value);
									setPage(1);
								}}
								className={`rounded-full px-3.5 py-1.5 text-sm whitespace-nowrap cursor-pointer ${
									f.value === status
										? "bg-[#0091FE] text-white"
										: "bg-[#F2F7FB] text-[#334155] border border-[#D9E1E8] hover:bg-gray-200"
								}`}
							>
								{f.label}
							</button>
						))}
					</div>
				</div>

				<div className="w-full overflow-x-auto">
					<table className="w-full min-w-[960px] text-left">
						<thead className="bg-[#F1F5F9]">
							<tr className="text-[11px] font-medium tracking-wider text-[#334155] uppercase">
								<th className="py-4 px-4 font-medium">Contact</th>
								<th className="py-4 px-4 font-medium">Email</th>
								<th className="py-4 px-4 font-medium">Status</th>
								<th className="py-4 px-4 font-medium">Opened</th>
								<th className="py-4 px-4 font-medium">Clicked</th>
								<th className="py-4 px-4 font-medium">Details</th>
								<th className="py-4 px-4 font-medium">Sent</th>
							</tr>
						</thead>
						<tbody>
							{recipientsLoading && <TableRowsSkeleton cols={7} />}
							{rows.map((r) => {
								const at = r.sent_at;
								return (
									<tr
										key={r._id}
										className="border-b border-[#F1F5F9] last:border-b-0"
									>
										<td className="py-3 px-4 text-[13px] text-[#0F172A]">
											{r.name || "—"}
											{r.external && (
												<span className="ml-2 rounded-full bg-[#E6F2FF] px-2 py-0.5 text-[10px] font-medium text-[#0076D6]">
													Not in CRM
												</span>
											)}
										</td>
										<td className="py-3 px-4 text-[13px] text-[#334155]">
											{r.email || "—"}
										</td>
										<td className="py-3 px-4">
											<span
												className={`rounded-full px-2.5 py-1 text-[10px] font-semibold tracking-wider uppercase ${RECIPIENT_STATUS_STYLES[r.status] ?? RECIPIENT_STATUS_STYLES.queued}`}
											>
												{r.status}
											</span>
										</td>
										<td className="py-3 px-4">
											<EngagementCell at={r.opened_at} count={r.open_count} />
										</td>
										<td className="py-3 px-4">
											<EngagementCell at={r.clicked_at} count={r.click_count} />
										</td>
										<td className="py-3 px-4 text-xs text-[#64748B] max-w-64 truncate">
											{r.error ?? ""}
										</td>
										<td className="py-3 px-4 text-xs text-[#64748B]">
											{at ? formatRelativeDateTime(at) : "—"}
										</td>
									</tr>
								);
							})}
						</tbody>
					</table>
					{!recipientsLoading && rows.length === 0 && (
						<div className="flex justify-center py-12 text-sm text-foreground">
							{recipients.isError
								? "Couldn't load recipients"
								: "No recipients here yet"}
						</div>
					)}
				</div>

				<Pager
					page={recipients.data?.page ?? page}
					totalPages={recipients.data?.total_pages ?? 1}
					total={recipients.data?.total ?? 0}
					pageSize={PAGE_SIZE}
					shown={recipients.data?.data?.length ?? 0}
					noun="recipients"
					onPage={setPage}
				/>
			</div>
		</div>
	);
}
