"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, CircleAlert, LoaderCircle } from "lucide-react";
import { CustomDrawer } from "@/components/custom/common/drawer";
import { useEmailTriggerRuns } from "@/hooks/automations/email_triggers";
import { formatRelativeDateTime } from "@/lib/utils";
import { EmailTriggerRun } from "@/types/automation";

const LIMIT = 20;

type Filter = "all" | "skipped" | "failed";
const FILTERS: { value: Filter; label: string }[] = [
	{ value: "all", label: "All" },
	{ value: "skipped", label: "Skipped" },
	{ value: "failed", label: "Failed" },
];

const STATUS_STYLE: Record<string, string> = {
	sent: "bg-[#ECFDF5] text-[#059669]",
	scheduled: "bg-[#F1F5F9] text-[#475569]",
	sending: "bg-[#E6F2FF] text-[#0091FE]",
	skipped: "bg-[#FFFBEB] text-[#B45309]",
	failed: "bg-[#FEF2F2] text-[#DC2626]",
};

const statusLabel = (status: string) =>
	status.charAt(0).toUpperCase() + status.slice(1);

// When it went out, or when it's due
const runTime = (run: EmailTriggerRun) => {
	if (run.sent_at) return `Sent ${formatRelativeDateTime(run.sent_at)}`;
	if (run.status === "scheduled" && run.send_at)
		return `Due ${formatRelativeDateTime(run.send_at)}`;
	const at = run.send_at ?? run.created_at;
	return at ? formatRelativeDateTime(at) : "";
};

function RunRow({ run }: { run: EmailTriggerRun }) {
	const problem = run.status === "skipped" || run.status === "failed";
	return (
		<li className="flex flex-col gap-2 border-b border-[#E2E8F0] px-1 py-3 last:border-b-0">
			<div className="flex items-start justify-between gap-3">
				<div className="flex min-w-0 flex-col gap-0.5">
					<span className="truncate text-sm font-medium text-[#0F172A]">
						{run.deal?.title || "Untitled deal"}
					</span>
					<span className="truncate text-xs text-[#64748B]">
						{run.to_email || "No recipient address"}
					</span>
				</div>
				<div className="flex shrink-0 flex-col items-end gap-1">
					<span
						className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
							STATUS_STYLE[run.status] ?? STATUS_STYLE.scheduled
						}`}
					>
						{statusLabel(run.status)}
					</span>
					<span className="text-[11px] text-[#94A3B8]">{runTime(run)}</span>
				</div>
			</div>
			{problem && (
				<p
					className={`flex items-start gap-1.5 rounded-md px-2.5 py-2 text-xs ${
						run.status === "failed"
							? "bg-[#FEF2F2] text-[#B91C1C]"
							: "bg-[#FFFBEB] text-[#92400E]"
					}`}
				>
					<CircleAlert size={13} className="mt-px shrink-0" />
					{run.error || "No reason was given"}
				</p>
			)}
		</li>
	);
}

function Runs({ id }: { id: string }) {
	const [filter, setFilter] = useState<Filter>("all");
	const [page, setPage] = useState(1);
	const { data, isLoading, isError, isPlaceholderData } = useEmailTriggerRuns({
		id,
		status: filter === "all" ? undefined : filter,
		page,
		limit: LIMIT,
	});
	const runs = data?.data ?? [];
	const totalPages = data?.total_pages ?? 1;

	return (
		<div className="flex flex-col gap-4 px-4">
			<p className="text-xs text-[#64748B]">
				Each time this automation fired for a deal. Skipped and failed runs say
				why the email didn&apos;t go out.
			</p>
			<div className="flex items-center gap-2">
				{FILTERS.map((f) => (
					<button
						key={f.value}
						type="button"
						onClick={() => {
							setFilter(f.value);
							setPage(1);
						}}
						aria-pressed={filter === f.value}
						className={`rounded-full px-3 py-1 text-xs cursor-pointer ${
							filter === f.value
								? "bg-[#0F172A] text-white"
								: "bg-[#F1F5F9] text-[#334155] hover:bg-[#E2E8F0]"
						}`}
					>
						{f.label}
					</button>
				))}
				{isPlaceholderData && (
					<LoaderCircle size={14} className="animate-spin text-[#94A3B8]" />
				)}
			</div>

			{isLoading ? (
				<div className="flex justify-center py-16">
					<LoaderCircle size={20} className="animate-spin text-[#0091FE]" />
				</div>
			) : isError ? (
				<p className="py-16 text-center text-sm text-[#64748B]">
					Couldn&apos;t load the runs
				</p>
			) : runs.length === 0 ? (
				<p className="py-16 text-center text-sm text-[#64748B]">
					{filter === "all"
						? "This automation hasn't fired yet"
						: `No ${filter} runs`}
				</p>
			) : (
				<ul className="flex flex-col">
					{runs.map((run, i) => (
						<RunRow key={run._id ?? i} run={run} />
					))}
				</ul>
			)}

			{totalPages > 1 && (
				<div className="flex items-center justify-between text-xs text-[#64748B]">
					<button
						type="button"
						disabled={page <= 1}
						onClick={() => setPage((p) => p - 1)}
						className="flex items-center gap-1 rounded-full px-2 py-1 hover:bg-gray-100 disabled:opacity-40 cursor-pointer"
					>
						<ChevronLeft size={14} />
						Previous
					</button>
					<span>
						Page {page} of {totalPages}
					</span>
					<button
						type="button"
						disabled={page >= totalPages}
						onClick={() => setPage((p) => p + 1)}
						className="flex items-center gap-1 rounded-full px-2 py-1 hover:bg-gray-100 disabled:opacity-40 cursor-pointer"
					>
						Next
						<ChevronRight size={14} />
					</button>
				</div>
			)}
		</div>
	);
}

// Runs of one automation, from the list's row menu or the builder header
export default function RunsDrawer({
	id,
	name,
	open,
	onOpenChange,
}: {
	id: string;
	name: string;
	open: boolean;
	onOpenChange: (open: boolean) => void;
}) {
	return (
		<CustomDrawer label={`Runs · ${name}`} open={open} onOpenChange={onOpenChange}>
			{open && <Runs id={id} />}
		</CustomDrawer>
	);
}
