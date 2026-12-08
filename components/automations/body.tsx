"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
	Check,
	ChevronLeft,
	ChevronRight,
	Copy,
	Ellipsis,
	History,
	LayoutGrid,
	Pause,
	Pencil,
	Plus,
	Search,
	Trash2,
	Workflow,
} from "lucide-react";
import moment from "moment";
import { toast } from "sonner";
import { CustomButton } from "@/components/custom/common/customButton";
import { CustomPopover } from "@/components/custom/common/customPopover";
import {
	useCreateEmailTrigger,
	useDeleteEmailTrigger,
	useEmailTriggers,
	useUpdateEmailTrigger,
} from "@/hooks/automations/email_triggers";
import { Automation, AutomationStatus } from "@/types/automation";
import { fromTrigger, toInput } from "./api";
import { useEmailTemplates } from "@/hooks/bulk_email/templates";
import SavedThumbnail from "@/components/bulk_email/templates/saved_thumbnail";
import { triggerCondition, triggerLabel } from "./data";
import {
	Tooltip,
	TooltipContent,
	TooltipProvider,
	TooltipTrigger,
} from "@/components/ui/tooltip";
import ConfirmModal from "@/components/custom/common/confirm_action_modal";
import RenameModal from "./rename_modal";
import RunsDrawer from "./runs_drawer";
import TemplatePicker from "./template_picker";

const TABS: { label: string; value: AutomationStatus | "all" }[] = [
	{ label: "All", value: "all" },
	{ label: "Active", value: "active" },
	{ label: "Paused", value: "paused" },
	{ label: "Drafts", value: "draft" },
];

const STATUS_STYLES: Record<AutomationStatus, string> = {
	draft: "bg-[#FEF3C7] text-[#F59E0B]",
	active: "bg-[#DFF8EF] text-[#00A16E]",
	paused: "bg-[#F1F5F9] text-[#64748B]",
};

const errorText = (e: unknown) =>
	e instanceof Error ? e.message : "Something went wrong";

const PAGE_SIZE = 10;

// New automation (opens unsaved in the builder), optionally already sending
// one of the team's saved templates
function useCreateFromTemplate() {
	const router = useRouter();
	return (template?: { id: string; name: string }) =>
		router.push(
			template
				? `/automations/new?${new URLSearchParams({ template: template.id, name: template.name })}`
				: "/automations/new",
		);
}

// The "Templates" browser: the team's saved email templates (Bulk Email ->
// Templates). Picking one starts an automation that sends it.
function TemplateBrowser({
	onOpenChange,
	onUse,
}: {
	onOpenChange: (open: boolean) => void;
	onUse: (template: { id: string; name: string }) => void;
}) {
	const { data, isLoading } = useEmailTemplates({ limit: 100 });
	const items = (data?.data ?? []).map((t) => ({
		id: t._id,
		name: t.name,
		description: t.subject ? `Subject: ${t.subject}` : "No subject yet",
		category: "mine",
	}));

	return (
		<TemplatePicker
			open
			onOpenChange={onOpenChange}
			title="Start from an email template"
			categories={[{ value: "mine", label: "My templates" }]}
			items={items}
			loading={isLoading}
			renderPreview={(id) => <SavedThumbnail id={id} />}
			empty={
				<>
					You haven&apos;t saved any email templates yet.
					<Link
						href="/bulk-email/templates/new"
						className="text-[#0091FE] hover:underline"
					>
						Create one in Bulk Email
					</Link>
				</>
			}
			onUse={(id) => {
				const t = items.find((i) => i.id === id);
				if (t) onUse({ id: t.id, name: t.name });
			}}
		/>
	);
}

function EmptyState({ onBrowse }: { onBrowse: () => void }) {
	const create = useCreateFromTemplate();
	return (
		<div className="flex max-lg:flex-col items-center gap-10 rounded-lg border border-[#D9E1E8] bg-white p-8 lg:pl-12">
			<div className="flex flex-col flex-1">
				<h3 className="text-2xl xl:text-[28px] font-semibold text-[#0F172A]">
					Create your automation workflow
				</h3>
				<p className="mt-1 text-base text-[#0F172A]">
					Make emails and texts work while you&apos;re off the clock!
				</p>
				<ul className="mt-9 flex flex-col gap-4 text-base text-[#0F172A]">
					{[
						"Automated emails & texts",
						"Premade workflows",
						"Advanced triggers",
					].map((item) => (
						<li key={item} className="flex items-center gap-2">
							<Check size={16} color="#00A16E" />
							{item}
						</li>
					))}
				</ul>
				<div className="mt-14 flex flex-wrap items-center gap-3">
					<CustomButton
						onClick={onBrowse}
						className="rounded-full border-0 px-8 h-14 text-sm"
					>
						Create with template
					</CustomButton>
					<button
						onClick={() => create()}
						className="px-3 py-2 text-base font-medium text-[#0F172A] hover:underline cursor-pointer"
					>
						Create from scratch
					</button>
				</div>
			</div>
			{/* eslint-disable-next-line @next/next/no-img-element */}
			<img
				src="/assets/automation-hero.webp"
				alt="Leads moving through a sales funnel"
				className="w-full max-w-md aspect-square rounded-[28px] object-cover"
			/>
		</div>
	);
}

function RowActions({ automation }: { automation: Automation }) {
	const update = useUpdateEmailTrigger();
	const create = useCreateEmailTrigger();
	const remove = useDeleteEmailTrigger();
	const [renaming, setRenaming] = useState(false);
	const [viewingRuns, setViewingRuns] = useState(false);
	// The menu hands focus back to its button when it closes, and the runs
	// drawer would take that as a click outside and close again
	const [menuOpen, setMenuOpen] = useState(false);
	const openingRuns = useRef(false);
	const [confirming, setConfirming] = useState<"duplicate" | "delete" | null>(
		null,
	);
	// Same menu style as the Bulk Email list
	const item =
		"flex items-center gap-2 px-2 py-1.5 rounded-md text-sm text-left cursor-pointer";

	return (
		<>
			<CustomPopover
				open={menuOpen}
				onOpenChange={setMenuOpen}
				onCloseAutoFocus={(e) => {
					if (openingRuns.current) e.preventDefault();
					openingRuns.current = false;
				}}
				align="end"
				className="pt-2 flex flex-col w-40"
				popoverClassname="bg-[#F7FAFC]"
				trigger={
					<button
						aria-label="Automation actions"
						className="h-8 w-8 flex items-center justify-center rounded-md text-[#94A3B8] hover:bg-[#F1F5F9] hover:text-[#334155] data-[state=open]:bg-[#F1F5F9] data-[state=open]:text-[#334155] cursor-pointer"
					>
						<Ellipsis size={18} />
					</button>
				}
			>
				<button
					className={`${item} text-[#334155] hover:bg-gray-100`}
					onClick={() => {
						openingRuns.current = true;
						setMenuOpen(false);
						setViewingRuns(true);
					}}
				>
					<History size={14} />
					View runs
				</button>
				<button
					className={`${item} text-[#334155] hover:bg-gray-100`}
					onClick={() => setRenaming(true)}
				>
					<Pencil size={14} />
					Rename
				</button>
				<button
					className={`${item} text-[#334155] hover:bg-gray-100`}
					onClick={() => setConfirming("duplicate")}
				>
					<Copy size={14} />
					Duplicate
				</button>
				<span className="my-1 h-px bg-[#E2E8F0]" />
				<button
					className={`${item} text-[#DC2626] hover:bg-red-50`}
					onClick={() => setConfirming("delete")}
				>
					<Trash2 size={14} />
					Delete
				</button>
			</CustomPopover>
			<RunsDrawer
				id={automation._id}
				name={automation.name}
				open={viewingRuns}
				onOpenChange={setViewingRuns}
			/>
			{renaming && (
				<RenameModal
					open
					onOpenChange={setRenaming}
					name={automation.name}
					pending={update.isPending}
					onRename={(name) =>
						update.mutate(
							{ id: automation._id, name },
							{
								onSuccess: () => {
									toast.success("Automation renamed");
									setRenaming(false);
								},
								onError: (e) => toast.error(errorText(e)),
							},
						)
					}
				/>
			)}
			<ConfirmModal
				open={confirming === "duplicate"}
				onOpenChange={(o) => !o && setConfirming(null)}
				icon={Copy}
				title="Duplicate this automation?"
				description={
					<>
						This makes a copy called &ldquo;{automation.name} (copy)&rdquo;. The
						copy starts as a paused draft, so it won&apos;t send anything until
						you turn it on.
					</>
				}
				confirmLabel={create.isPending ? "Duplicating…" : "Duplicate"}
				pending={create.isPending}
				onConfirm={() =>
					create.mutate(
						{
							...toInput(automation),
							name: `${automation.name} (copy)`,
							is_active: false,
						},
						{
							onSuccess: () => {
								toast.success("Automation duplicated");
								setConfirming(null);
							},
							onError: (e) => toast.error(errorText(e)),
						},
					)
				}
			/>
			<ConfirmModal
				open={confirming === "delete"}
				onOpenChange={(o) => !o && setConfirming(null)}
				icon={Trash2}
				tone="danger"
				title="Delete this automation?"
				description={
					<>
						&ldquo;{automation.name}&rdquo; will be removed and any emails it
						has scheduled won&apos;t be sent. This can&apos;t be undone.
					</>
				}
				confirmLabel={remove.isPending ? "Deleting…" : "Delete"}
				pending={remove.isPending}
				onConfirm={() =>
					remove.mutate(automation._id, {
						onSuccess: () => {
							toast.success("Automation deleted");
							setConfirming(null);
						},
						onError: (e) => toast.error(errorText(e)),
					})
				}
			/>
		</>
	);
}

// On/off switch for an automation. Turning one on happens straight away;
// pausing asks first, because emails it has already scheduled are dropped.
function ActiveToggle({ automation }: { automation: Automation }) {
	const update = useUpdateEmailTrigger();
	const [confirmingPause, setConfirmingPause] = useState(false);
	const on = automation.active;

	const setActive = (active: boolean) =>
		update.mutate(
			{ id: automation._id, is_active: active },
			{
				onSuccess: () =>
					toast.success(active ? "Automation turned on" : "Automation paused"),
				onError: (e) => toast.error(errorText(e)),
			},
		);

	return (
		<>
			<TooltipProvider delayDuration={200}>
				<Tooltip>
					<TooltipTrigger asChild>
						<button
							type="button"
							role="switch"
							aria-checked={on}
							aria-label={on ? "Pause automation" : "Turn on automation"}
							disabled={update.isPending}
							onClick={() => (on ? setConfirmingPause(true) : setActive(true))}
							className={`relative h-5.5 w-9 shrink-0 rounded-full transition-colors cursor-pointer ${
								on ? "bg-[#0091FE]" : "bg-[#E2E8F0]"
							}`}
						>
							<span
								className={`absolute top-0.5 h-4.5 w-4.5 rounded-full bg-white shadow transition-all ${
									on ? "left-4" : "left-0.5"
								}`}
							/>
						</button>
					</TooltipTrigger>
					<TooltipContent side="top" sideOffset={6}>
						{on ? "Active · click to pause" : "Paused · click to turn on"}
					</TooltipContent>
				</Tooltip>
			</TooltipProvider>
			<ConfirmModal
				open={confirmingPause}
				onOpenChange={setConfirmingPause}
				icon={Pause}
				tone="warning"
				title="Pause this automation?"
				description={
					<>
						&ldquo;{automation.name}&rdquo; will stop sending. Emails it has
						already scheduled won&apos;t be sent, even if you turn it back on
						later.
					</>
				}
				confirmLabel={update.isPending ? "Pausing…" : "Pause"}
				pending={update.isPending}
				onConfirm={() => {
					setActive(false);
					setConfirmingPause(false);
				}}
			/>
		</>
	);
}

export default function Body() {
	const { data, isLoading, isError } = useEmailTriggers();
	const automations = useMemo(() => (data ?? []).map(fromTrigger), [data]);
	const create = useCreateFromTemplate();
	const [browsing, setBrowsing] = useState(false);
	const [activeTab, setActiveTab] = useState<AutomationStatus | "all">("all");
	const [search, setSearch] = useState("");
	const [page, setPage] = useState(1);

	const filtered = useMemo(() => {
		const term = search.trim().toLowerCase();
		return automations.filter(
			(a) =>
				(activeTab === "all" || a.status === activeTab) &&
				(!term ||
					[a.name, triggerLabel(a.trigger)].some((v) =>
						v.toLowerCase().includes(term),
					)),
		);
	}, [automations, activeTab, search]);

	const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
	const currentPage = Math.min(page, totalPages);
	const start = (currentPage - 1) * PAGE_SIZE;
	const rows = filtered.slice(start, start + PAGE_SIZE);
	const empty = !isLoading && !isError && automations.length === 0;

	return (
		<div className="w-full flex flex-col gap-8 pt-8 pb-8">
			<div className="flex max-md:flex-col max-md:items-start max-md:gap-4 items-center justify-between w-full">
				<div className="flex flex-col gap-1">
					<h2 className="xl:text-2xl lg:text-xl/[110%] text-lg font-medium text-[#3A2418]">
						Automations
					</h2>
					<span className="xl:text-base text-sm font-medium text-foreground">
						Emails that send themselves when your deals move
					</span>
				</div>
				{!empty && (
					<div className="flex items-center md:gap-4 gap-2">
						<CustomButton
							variant="ghost"
							onClick={() => setBrowsing(true)}
							className="rounded-full flex items-center gap-2 md:px-5 max-md:px-4 h-10 text-sm"
						>
							<LayoutGrid size={16} />
							Templates
						</CustomButton>
						<CustomButton
							onClick={() => create()}
							className="rounded-full border-0 flex items-center gap-2 md:px-5 max-md:px-4 h-10 text-sm"
						>
							<Plus size={16} />
							Create new automation
						</CustomButton>
					</div>
				)}
			</div>

			{empty ? (
				<EmptyState onBrowse={() => setBrowsing(true)} />
			) : (
				<>
					<div className="flex max-lg:flex-col max-lg:gap-3 max-lg:items-start items-center justify-between w-full">
						<div className="border border-[#D9E1E8] md:w-80 w-full rounded-full bg-white flex flex-row items-center gap-2 py-2.5 px-4">
							<Search color="#3A2418" size={18} />
							<input
								type="text"
								value={search}
								onChange={(e) => {
									setSearch(e.target.value);
									setPage(1);
								}}
								placeholder="Search automations or triggers..."
								className="flex-1 min-w-0 text-sm placeholder:text-[#64748B] outline-0"
							/>
						</div>
						<div className="flex flex-row items-center gap-1 overflow-x-auto max-w-full">
							{TABS.map((tab) => (
								<button
									key={tab.value}
									className={`rounded-full px-3.5 py-1.5 text-sm whitespace-nowrap cursor-pointer ${
										tab.value === activeTab
											? "bg-[#0091FE] text-white"
											: "bg-white text-[#334155] border border-[#D9E1E8] hover:bg-gray-50"
									}`}
									onClick={() => {
										setActiveTab(tab.value);
										setPage(1);
									}}
								>
									{tab.label}
								</button>
							))}
						</div>
					</div>

					<div className="w-full overflow-x-auto">
						<div className="min-w-[960px] flex flex-col gap-2">
							<div className="grid grid-cols-[3fr_2.5fr_2fr_1.5fr] items-center rounded-lg bg-white h-15 px-5 text-[11px] font-semibold tracking-wider text-[#334155]">
								<span className="text-center">AUTOMATION</span>
								<span className="text-center">TRIGGER</span>
								<span className="text-center">STAT</span>
								<span className="text-center">ACTIONS</span>
							</div>

							{rows.map((a) => (
								<div
									key={a._id}
									className="grid grid-cols-[3fr_2.5fr_2fr_1.5fr] items-center bg-white px-5 py-4"
								>
									<Link
										href={`/automations/${a._id}`}
										className="flex items-center gap-3 min-w-0 group"
									>
										{/* eslint-disable-next-line @next/next/no-img-element */}
										<img
											src="/assets/bulk-email-hero.jpg"
											alt=""
											className="h-15 w-16 shrink-0 object-cover"
										/>
										<div className="flex flex-col gap-2 min-w-0">
											<span className="text-sm md:text-[15px] font-semibold text-[#0F172A] truncate group-hover:underline">
												{a.name}
											</span>
											<div className="flex items-center gap-3">
												<span
													className={`rounded-full px-3 py-1 text-[10.5px] font-semibold capitalize ${STATUS_STYLES[a.status]}`}
												>
													{a.status === "active" ? "Active" : a.status === "paused" ? "Paused" : "Draft"}
												</span>
												<span className="text-[10.5px] text-[#4A4A4A] truncate">
													Last edited:{" "}
													{moment(a.updated_at).format("MMM D, YYYY h:mm A")}
												</span>
											</div>
										</div>
									</Link>

									<div className="flex items-center gap-3 justify-center min-w-0">
										<Workflow size={18} color="#0091FE" className="shrink-0" />
										<div className="flex flex-col gap-1 min-w-0">
											<span className="text-[11px] font-semibold text-[#4A4A4A] truncate">
												{triggerLabel(a.trigger)}
											</span>
											<span className="text-[10.5px] text-[#4A4A4A] truncate">
												{triggerCondition(a.trigger)}
											</span>
										</div>
									</div>

									<div className="flex items-center justify-center gap-6 text-center">
										{[
											{
												value: a.sent_count.toLocaleString(),
												label: "Emails sent",
												color: "#0076D6",
											},
											{
												value: a.last_fired_at
													? moment(a.last_fired_at).fromNow()
													: "Never",
												label: "Last sent",
												color: "#334155",
											},
										].map((s) => (
											<div key={s.label} className="flex flex-col gap-3">
												<span
													className="text-xs font-semibold"
													style={{ color: s.color }}
												>
													{s.value}
												</span>
												<span className="text-[10.5px] text-[#4A4A4A]">
													{s.label}
												</span>
											</div>
										))}
									</div>

									<div className="flex items-center justify-center gap-6">
										<RowActions automation={a} />
										<ActiveToggle automation={a} />
									</div>
								</div>
							))}

							{isLoading &&
								Array.from({ length: 3 }, (_, i) => (
									<div
										key={i}
										className="grid grid-cols-[3fr_2.5fr_2fr_1.5fr] items-center gap-4 bg-white px-5 py-4"
									>
										<div className="flex items-center gap-3">
											<div className="h-15 w-16 bg-[#F1F5F9] animate-pulse" />
											<div className="flex flex-col gap-2">
												<div className="h-4 w-40 rounded bg-[#F1F5F9] animate-pulse" />
												<div className="h-3 w-28 rounded bg-[#F1F5F9] animate-pulse" />
											</div>
										</div>
										<div className="h-4 w-32 justify-self-center rounded bg-[#F1F5F9] animate-pulse" />
										<div className="h-4 w-24 justify-self-center rounded bg-[#F1F5F9] animate-pulse" />
										<div className="h-5 w-16 justify-self-center rounded bg-[#F1F5F9] animate-pulse" />
									</div>
								))}

							{!isLoading && rows.length === 0 && (
								<div className="flex flex-col items-center gap-4 py-20 bg-white">
									<span className="text-base text-foreground">
										{isError
											? "Couldn't load your automations. Try again shortly."
											: search.trim()
												? "No automations match your search"
												: "No automations here yet"}
									</span>
								</div>
							)}

							{filtered.length > 0 && (
								<div className="flex items-center justify-between bg-white h-12 px-5">
									<span className="text-[10.5px] text-[#4A4A4A]">
										Showing {rows.length} of {filtered.length} automation
										{filtered.length === 1 ? "" : "s"}
									</span>
									<div className="flex items-center gap-2">
										<button
											aria-label="Previous page"
											onClick={() => setPage(currentPage - 1)}
											disabled={currentPage <= 1}
											className="h-7 w-7 flex items-center justify-center rounded-[7px] border border-[#E8E8E8] text-[#4A4A4A] disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
										>
											<ChevronLeft size={14} />
										</button>
										{Array.from({ length: totalPages }).map((_, i) => (
											<button
												key={i}
												onClick={() => setPage(i + 1)}
												className={`h-7 min-w-7 px-1 rounded-[7px] text-xs font-semibold cursor-pointer ${
													currentPage === i + 1
														? "bg-[#0091FE] text-white"
														: "border border-[#E8E8E8] text-[#4A4A4A]"
												}`}
											>
												{i + 1}
											</button>
										))}
										<button
											aria-label="Next page"
											onClick={() => setPage(currentPage + 1)}
											disabled={currentPage >= totalPages}
											className="h-7 w-7 flex items-center justify-center rounded-[7px] border border-[#E8E8E8] text-[#4A4A4A] disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
										>
											<ChevronRight size={14} />
										</button>
									</div>
								</div>
							)}
						</div>
					</div>
				</>
			)}

			{browsing && (
				<TemplateBrowser
					onOpenChange={setBrowsing}
					onUse={(template) => {
						setBrowsing(false);
						create(template);
					}}
				/>
			)}
		</div>
	);
}
