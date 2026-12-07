"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { useGetPipelineBoard } from "@/hooks/pipeline/get_pipeline_board";
import {
	ArrowRightLeft,
	CirclePlus,
	CircleX,
	ExternalLink,
	Eye,
	Hourglass,
	LoaderCircle,
	Pencil,
	Send,
	Mail,
	Split,
	Trash2,
	Trophy,
	Zap,
	Cog,
} from "lucide-react";
import {
	useEmailTemplate,
	useTestEmailTemplate,
} from "@/hooks/bulk_email/templates";
import { useUserProfile } from "@/hooks/user/profile";
import SavedThumbnail from "@/components/bulk_email/templates/saved_thumbnail";
import {
	ActionConfig,
	DelayConfig,
	EmailRecipient,
	EmailStepConfig,
	SplitConfig,
	StepType,
	TriggerConfig,
	TriggerEvent,
} from "@/types/automation";
import {
	ACTIONS,
	DELAY_UNITS,
	delayHint,
	recipientHint,
	recipientOptions,
	SPLIT_CATEGORIES,
	SPLIT_CONDITIONS,
	TRIGGER_EVENTS,
	triggerLabel,
} from "../data";
import {
	BUILDER_TOAST,
	Field,
	PanelTitle,
	SaveButton,
	SelectInput,
	TextInput,
} from "./fields";
import EmailTemplatePicker from "./email_template_picker";

export const STEP_ICONS: Record<StepType | "trigger", React.ElementType> = {
	trigger: Zap,
	email: Mail,
	delay: Hourglass,
	split: Split,
	action: Cog,
};

function PanelShell({
	type,
	title,
	onSave,
	onDelete,
	children,
}: {
	type: StepType | "trigger";
	title: string;
	onSave: () => void;
	onDelete?: () => void;
	children: React.ReactNode;
}) {
	const Icon = STEP_ICONS[type];
	return (
		<div className="flex flex-col gap-8">
			<PanelTitle icon={<Icon size={18} />}>{title}</PanelTitle>
			<div className="flex flex-col gap-4">{children}</div>
			<div className="flex items-center justify-between pt-8">
				<SaveButton onClick={onSave} />
				{onDelete && (
					<button
						type="button"
						onClick={onDelete}
						className="flex items-center gap-1.5 text-xs text-[#DC2626] hover:underline cursor-pointer"
					>
						<Trash2 size={14} />
						Delete step
					</button>
				)}
			</div>
		</div>
	);
}

const EVENT_ICONS: Record<TriggerEvent, React.ElementType> = {
	"deal.stage_entered": ArrowRightLeft,
	"deal.created": CirclePlus,
	"deal.won": Trophy,
	"deal.lost": CircleX,
};

export function TriggerPanel({
	initial,
	onSave,
}: {
	initial: TriggerConfig;
	onSave: (config: TriggerConfig) => void;
}) {
	const [c, setC] = useState(initial);
	const { data: board, isLoading: stagesLoading } = useGetPipelineBoard();
	const stages = [...(board?.stages ?? [])].sort(
		(x, y) => x.position - y.position,
	);
	const wonStages = stages.filter((st) => st.is_won).map((st) => st.name);
	const lostStages = stages.filter((st) => st.is_lost).map((st) => st.name);
	const needsStage = c.event === "deal.stage_entered";
	const ready = !!c.event && (!needsStage || !!c.stage_id);

	return (
		<PanelShell
			type="trigger"
			title="Trigger setup"
			onSave={() => {
				if (!c.event)
					return toast.error(
						"Choose what starts this automation",
						BUILDER_TOAST,
					);
				if (needsStage && !c.stage_id)
					return toast.error("Choose a stage", BUILDER_TOAST);
				onSave(c);
			}}
		>
			<Field label="What starts this automation?">
				<div className="flex flex-col gap-2">
					{TRIGGER_EVENTS.map((e) => {
						const Icon = EVENT_ICONS[e.value];
						const active = c.event === e.value;
						return (
							<button
								key={e.value}
								type="button"
								aria-pressed={active}
								onClick={() =>
									setC({
										...c,
										event: e.value,
										// A stage only applies to "enters a stage"
										...(e.value === "deal.stage_entered"
											? {}
											: { stage_id: null, stage_name: "" }),
									})
								}
								className={`flex items-start gap-3 rounded-lg border px-3 py-2.5 text-left cursor-pointer transition-colors ${
									active
										? "border-[#0091FE] bg-[#F0F7FF]"
										: "border-[#E8E8E8] bg-white hover:border-[#B6D9FB]"
								}`}
							>
								<span
									className={`mt-0.5 rounded-md p-1.5 ${active ? "bg-[#0091FE] text-white" : "bg-[#F1F5F9] text-[#475569]"}`}
								>
									<Icon size={14} />
								</span>
								<span className="flex flex-col">
									<span className="text-sm font-medium text-[#0F172A]">
										{e.label}
									</span>
									<span className="text-xs text-[#64748B]">
										{e.description}
									</span>
								</span>
							</button>
						);
					})}
				</div>
			</Field>

			{needsStage && (
				<Field label="Which stage?">
					{stagesLoading ? (
						<div className="h-9 rounded-lg bg-[#F1F5F9] animate-pulse" />
					) : (
						<SelectInput
							value={c.stage_id ?? ""}
							placeholder="Pick a stage"
							options={stages.map((st) => ({ value: st.id, label: st.name }))}
							onChange={(id) =>
								setC({
									...c,
									stage_id: id,
									stage_name: stages.find((st) => st.id === id)?.name ?? "",
								})
							}
						/>
					)}
					<span className="text-[11px] text-[#64748B]">
						A delay after this means &ldquo;still in this stage after that
						long&rdquo;. If the deal moves on first, the email is skipped.
					</span>
				</Field>
			)}

			{(c.event === "deal.won" || c.event === "deal.lost") && (
				<p className="rounded-md bg-[#F8FAFC] px-3 py-2 text-[11px] text-[#64748B]">
					{c.event === "deal.won"
						? wonStages.length
							? `Counts as won: ${wonStages.join(", ")}.`
							: "None of your stages is marked as won yet. Set one in Pipelines."
						: lostStages.length
							? `Counts as lost: ${lostStages.join(", ")}.`
							: "None of your stages is marked as lost yet. Set one in Pipelines."}
				</p>
			)}

			{c.event && (
				<Field label="Only for deals worth at least (optional)">
					<TextInput
						type="number"
						min={0}
						inputMode="decimal"
						placeholder="Any value"
						value={c.min_deal_value ?? ""}
						onChange={(e) => {
							const v = e.target.value;
							setC({
								...c,
								min_deal_value: v === "" ? null : Math.max(0, Number(v)),
							});
						}}
					/>
				</Field>
			)}

			{ready && (
				<p className="rounded-lg border border-[#B6D9FB] bg-[#F0F7FF] px-3 py-2.5 text-xs text-[#0F3D6E]">
					<span className="font-semibold">Runs when: </span>
					{triggerLabel(c).replace(/^Deal/, "a deal")}
					{c.min_deal_value
						? `, worth ${c.min_deal_value.toLocaleString()} or more`
						: ""}
					.
				</p>
			)}
		</PanelShell>
	);
}

export function DelayPanel({
	initial,
	trigger,
	onSave,
	onDelete,
}: {
	initial: DelayConfig;
	// Words the hint after what starts the automation
	trigger: TriggerConfig;
	onSave: (config: DelayConfig) => void;
	onDelete: () => void;
}) {
	const [c, setC] = useState(initial);
	return (
		<PanelShell
			type="delay"
			title="Delay setup"
			onSave={() => onSave(c)}
			onDelete={onDelete}
		>
			<Field label="Delay title">
				<TextInput
					value={c.title}
					onChange={(e) => setC({ ...c, title: e.target.value })}
				/>
			</Field>
			<Field label="Wait for?">
				<SelectInput
					value={c.wait_for}
					options={[
						{ value: "immediately", label: "Nothing, send immediately" },
						{ value: "time_delay", label: "Wait a set time" },
					]}
					onChange={(v) =>
						setC({ ...c, wait_for: v as DelayConfig["wait_for"] })
					}
				/>
			</Field>
			{c.wait_for === "immediately" ? null : c.wait_for === "time_delay" ? (
				<div className="flex gap-5">
					<Field label="Of" className="w-16 shrink-0">
						<TextInput
							type="number"
							min={1}
							value={c.amount}
							onChange={(e) =>
								setC({ ...c, amount: Math.max(1, Number(e.target.value) || 1) })
							}
						/>
					</Field>
					<Field label="Select time period" className="flex-1">
						<SelectInput
							value={c.unit}
							options={DELAY_UNITS}
							onChange={(v) => setC({ ...c, unit: v as DelayConfig["unit"] })}
						/>
					</Field>
				</div>
			) : (
				<Field label="Date">
					<TextInput
						type="date"
						value={c.date}
						onChange={(e) => setC({ ...c, date: e.target.value })}
					/>
				</Field>
			)}
			<p className="rounded-md bg-[#F0F7FF] px-3 py-2 text-xs text-[#0F3D6E]">
				{delayHint(trigger, c)}
			</p>
		</PanelShell>
	);
}

export function EmailPanel({
	initial,
	trigger,
	onSave,
	onDelete,
	onEditTemplate,
	reopenPicker,
}: {
	initial: EmailStepConfig;
	// Words the recipient choice after what starts the automation
	trigger: TriggerConfig;
	onSave: (config: EmailStepConfig, quiet?: boolean) => void;
	onDelete: () => void;
	// Leave for the template editor in this tab, keeping the panel's edits.
	// templateId null makes a new template; fromPicker reopens the picker on
	// the way back.
	onEditTemplate?: (
		config: EmailStepConfig,
		templateId: string | null,
		fromPicker: boolean,
	) => void;
	// Back from the template editor with the picker open on this template
	reopenPicker?: { previewId: string | null };
}) {
	const [c, setC] = useState(initial);
	const [picking, setPicking] = useState(!!reopenPicker);
	return (
		<PanelShell
			type="email"
			title="Email setup"
			onSave={() => onSave(c)}
			onDelete={onDelete}
		>
			<Field label="Email title">
				<TextInput
					value={c.title}
					onChange={(e) => setC({ ...c, title: e.target.value })}
				/>
			</Field>

			<Field label="Email template">
				{c.template_id ? (
					<ChosenTemplate
						id={c.template_id}
						name={c.template_name}
						onChange={() => setPicking(true)}
						onEdit={
							onEditTemplate &&
							(() => onEditTemplate(c, c.template_id, false))
						}
					/>
				) : (
					<button
						type="button"
						onClick={() => setPicking(true)}
						className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-[#B6C2CF] bg-[#F8FAFC] px-4 py-6 text-center hover:border-[#0091FE] hover:bg-[#F0F7FF] cursor-pointer"
					>
						<span className="rounded-full bg-white p-2 shadow-xs">
							<Mail size={18} color="#0091FE" />
						</span>
						<span className="text-sm font-medium text-[#0F172A]">
							Choose a template
						</span>
						<span className="text-xs text-[#64748B]">
							Pick one of your saved templates and preview it first
						</span>
					</button>
				)}
			</Field>

			<Field label="Who gets this email?">
				<SelectInput
					value={c.recipient}
					onChange={(v) => setC({ ...c, recipient: v as EmailRecipient })}
					options={recipientOptions(trigger)}
				/>
				<span className="text-[11px] text-[#64748B]">
					{recipientHint(trigger, c.recipient)}
				</span>
			</Field>

			{picking && (
				<EmailTemplatePicker
					open
					onOpenChange={setPicking}
					selectedId={c.template_id}
					previewFirst={reopenPicker?.previewId}
					onEdit={onEditTemplate && ((id) => onEditTemplate(c, id, true))}
					onCreate={onEditTemplate && (() => onEditTemplate(c, null, true))}
					onUse={(t) => {
						const next = {
							...c,
							template_id: t._id,
							template_name: t.name,
							// Name the step after the template until it's renamed
							title:
								!c.title ||
								c.title === "Send Email" ||
								c.title === c.template_name
									? t.name
									: c.title,
						};
						setC(next);
						onSave(next, true);
						setPicking(false);
					}}
				/>
			)}
		</PanelShell>
	);
}

// The selected template in the email panel: a preview, its subject and
// buttons to preview it in full or swap it
function ChosenTemplate({
	id,
	name,
	onChange,
	onEdit,
}: {
	id: string;
	name: string;
	onChange: () => void;
	// Without it, Edit opens the template in a new tab
	onEdit?: () => void;
}) {
	const { data } = useEmailTemplate(id);
	const { data: me } = useUserProfile();
	const sendTest = useTestEmailTemplate();
	return (
		<div className="flex flex-col overflow-hidden rounded-lg border border-[#D9E1E8] bg-white">
			<div className="h-44 border-b border-[#E2E8F0]">
				<SavedThumbnail id={id} />
			</div>
			<div className="flex flex-col gap-0.5 px-3 py-2.5">
				<span className="truncate text-sm font-medium text-[#0F172A]">
					{data?.name ?? name}
				</span>
				<span className="truncate text-xs text-[#475569]">
					Subject: {data?.subject || "—"}
				</span>
			</div>
			<div className="flex gap-2 border-t border-[#E2E8F0] px-3 py-2.5">
				<button
					type="button"
					onClick={onChange}
					className="flex-1 flex items-center justify-center gap-1.5 h-8 rounded-full border border-[#D9E1E8] text-xs text-[#334155] hover:bg-gray-50 cursor-pointer"
				>
					<Eye size={14} />
					Preview or change
				</button>
				{onEdit ? (
					<button
						type="button"
						onClick={onEdit}
						className="flex items-center justify-center gap-1.5 h-8 rounded-full border border-[#D9E1E8] px-3 text-xs text-[#334155] hover:bg-gray-50 cursor-pointer"
					>
						<Pencil size={14} />
						Edit
					</button>
				) : (
					<Link
						href={`/bulk-email/templates/${id}`}
						target="_blank"
						className="flex items-center justify-center gap-1.5 h-8 rounded-full border border-[#D9E1E8] px-3 text-xs text-[#334155] hover:bg-gray-50"
					>
						<ExternalLink size={14} />
						Edit
					</Link>
				)}
			</div>
			<div className="flex flex-col gap-1 border-t border-[#E2E8F0] px-3 py-2.5">
				<button
					type="button"
					onClick={() => sendTest.mutate(id)}
					disabled={sendTest.isPending}
					className="flex items-center justify-center gap-1.5 h-8 rounded-full bg-[#E6F2FF] text-xs font-medium text-[#0091FE] hover:bg-[#D5E9FF] disabled:opacity-60 disabled:cursor-wait cursor-pointer"
				>
					{sendTest.isPending ? (
						<LoaderCircle size={14} className="animate-spin" />
					) : (
						<Send size={14} />
					)}
					{sendTest.isPending ? "Sending…" : "Send me a test"}
				</button>
				<span className="text-center text-[11px] text-[#64748B] truncate">
					{sendTest.isSuccess
						? `Sent to ${me?.email ?? "your inbox"}. Check your inbox.`
						: `Goes to ${me?.email ?? "you"}, with sample data in merge tags`}
				</span>
			</div>
		</div>
	);
}

export function SplitPanel({
	initial,
	onSave,
	onDelete,
}: {
	initial: SplitConfig;
	onSave: (config: SplitConfig) => void;
	onDelete: () => void;
}) {
	const [c, setC] = useState(initial);
	const conditions = SPLIT_CONDITIONS[c.category];
	return (
		<PanelShell
			type="split"
			title="Split setup"
			onSave={() => onSave(c)}
			onDelete={onDelete}
		>
			<Field label="Split title">
				<TextInput
					value={c.title}
					onChange={(e) => setC({ ...c, title: e.target.value })}
				/>
			</Field>
			<Field label="Condition">
				<SelectInput
					value={c.category}
					options={SPLIT_CATEGORIES}
					onChange={(v) => {
						const category = v as SplitConfig["category"];
						const options = SPLIT_CONDITIONS[category];
						setC({ ...c, category, path_a: options[0], path_b: options[1] });
					}}
				/>
			</Field>
			<Field label="Choose path A condition">
				<SelectInput
					value={c.path_a}
					options={conditions}
					onChange={(path_a) => setC({ ...c, path_a })}
				/>
			</Field>
			<Field label="Choose path B condition">
				<SelectInput
					value={c.path_b}
					options={conditions}
					onChange={(path_b) => setC({ ...c, path_b })}
				/>
			</Field>
		</PanelShell>
	);
}

export function ActionPanel({
	initial,
	onSave,
	onDelete,
}: {
	initial: ActionConfig;
	onSave: (config: ActionConfig) => void;
	onDelete: () => void;
}) {
	const [c, setC] = useState(initial);
	return (
		<PanelShell
			type="action"
			title="Action setup"
			onSave={() => onSave(c)}
			onDelete={onDelete}
		>
			<Field label="WHAT ACTION SHOULD BE PERFORMED?">
				<SelectInput
					value={c.action}
					placeholder="Choose an action"
					options={ACTIONS}
					onChange={(action) => setC({ action })}
				/>
			</Field>
		</PanelShell>
	);
}
