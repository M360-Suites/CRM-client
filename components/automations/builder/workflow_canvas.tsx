"use client";

import { useState } from "react";
import { Plus, User, UserCog } from "lucide-react";
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from "@/components/ui/popover";
import SavedThumbnail from "@/components/bulk_email/templates/saved_thumbnail";
import { StepType, TriggerConfig, WorkflowStep } from "@/types/automation";
import { STEP_LABELS, recipientLabel, stepLabel, triggerLabel } from "../data";
import { InsertPoint } from "../workflow";
import { STEP_ICONS } from "./panels";

// What "+" can add at a position. Automations run as one optional wait
// followed by one email (the /email-triggers shape), so only those are offered,
// each once, and the wait only above the email.
const addable = (steps: WorkflowStep[], index: number): StepType[] => {
	const emailAt = steps.findIndex((s) => s.type === "email");
	const hasDelay = steps.some((s) => s.type === "delay");
	return [
		...(!hasDelay && (emailAt === -1 || index <= emailAt) ? (["delay"] as const) : []),
		...(emailAt === -1 ? (["email"] as const) : []),
	];
};

const Line = ({ className = "h-12" }: { className?: string }) => (
	<span className={`block w-px bg-[#A4A4A4] ${className}`} />
);

function AddStep({
	at,
	options,
	onAdd,
	last,
}: {
	at: InsertPoint;
	options: StepType[];
	onAdd: (at: InsertPoint, type: StepType) => void;
	last?: boolean;
}) {
	const [open, setOpen] = useState(false);
	// Nothing more fits here: keep the connecting line, drop the button
	if (options.length === 0) return last ? null : <Line />;
	return (
		<div className="flex flex-col items-center">
			<Line />
			<Popover open={open} onOpenChange={setOpen}>
				<PopoverTrigger asChild>
					<button
						aria-label="Add a step"
						className={`h-14 w-14 flex items-center justify-center cursor-pointer ${open ? "outline outline-[#0091FE]" : ""}`}
					>
						<span className="h-9.5 w-9.5 rounded-full bg-[#0091FE] flex items-center justify-center text-white hover:bg-[#0082E6]">
							<Plus size={18} />
						</span>
					</button>
				</PopoverTrigger>
				<PopoverContent
					align="center"
					sideOffset={-16}
					className="w-[355px] p-0 rounded-none border border-[#D9E1E8] shadow-sm gap-0"
				>
					<p className="py-3 text-center text-base text-black border-b border-[#D9E1E8]">
						Add new steps
					</p>
					<div
						className="grid py-2 border-b border-[#D9E1E8]"
						style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
					>
						{options.map((type) => {
							const Icon = STEP_ICONS[type];
							return (
								<button
									key={type}
									onClick={() => {
										setOpen(false);
										onAdd(at, type);
									}}
									className="flex flex-col items-center gap-1.5 py-2 text-xs text-[#4A4A4A] hover:bg-[#F2F7FB] cursor-pointer"
								>
									<Icon size={22} color="#0F172A" />
									{STEP_LABELS[type]}
								</button>
							);
						})}
					</div>
					<p className="py-3 text-center text-xs text-[#4A4A4A]">
						An automation is one optional wait, then one email
					</p>
				</PopoverContent>
			</Popover>
			{!last && <Line />}
		</div>
	);
}

function Node({
	type,
	label,
	selected,
	onSelect,
	small,
}: {
	type: StepType | "trigger";
	label: string;
	selected: boolean;
	onSelect: () => void;
	small?: boolean;
}) {
	const Icon = STEP_ICONS[type];
	return (
		<button
			onClick={onSelect}
			className={`flex items-center justify-center gap-2 bg-white px-4 text-base font-medium text-black cursor-pointer ${
				small ? "w-57.5 h-14" : "w-71.5 h-17.5"
			} ${selected ? "step-active" : "outline outline-[#D9E1E8] hover:outline-[#0076D6]/60"}`}
		>
			<Icon size={20} className="shrink-0" />
			<span className="truncate">{label}</span>
		</button>
	);
}

function EmailNode({
	step,
	trigger,
	selected,
	onSelect,
}: {
	step: Extract<WorkflowStep, { type: "email" }>;
	trigger: TriggerConfig;
	selected: boolean;
	onSelect: () => void;
}) {
	const Icon = STEP_ICONS.email;
	// A div, not a button: the email preview inside contains its own button
	return (
		<div
			role="button"
			tabIndex={0}
			onClick={onSelect}
			onKeyDown={(e) => {
				if (e.key === "Enter" || e.key === " ") {
					e.preventDefault();
					onSelect();
				}
			}}
			className={`w-71.5 bg-white text-left cursor-pointer ${selected ? "step-active" : "outline outline-[#D9E1E8] hover:outline-[#0076D6]/60"}`}
		>
			<span className="flex items-center justify-center gap-2 h-11 border-b border-[#D9E1E8] text-base font-medium text-black">
				<Icon size={20} />
				<span className="truncate">{stepLabel(step)}</span>
			</span>
			<span className="block p-3.5">
				{step.config.template_id ? (
					<span className="block h-46.5 overflow-hidden rounded-lg border border-[#E2E8F0] bg-[#F2F7FB] pointer-events-none">
						<SavedThumbnail id={step.config.template_id} />
					</span>
				) : (
					<span className="flex h-46.5 flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-[#B6C2CF] bg-[#F8FAFC] text-center">
						<span className="text-sm font-medium text-[#334155]">
							No template yet
						</span>
						<span className="text-xs text-[#64748B]">
							Click to choose one
						</span>
					</span>
				)}
			</span>
			<span className="flex items-center gap-1.5 border-t border-[#D9E1E8] px-3.5 py-2.5 text-xs text-[#475569]">
				{step.config.recipient === "deal_owner" ? (
					<UserCog size={14} className="shrink-0 text-[#0091FE]" />
				) : (
					<User size={14} className="shrink-0 text-[#0091FE]" />
				)}
				<span className="truncate">
					To:{" "}
					<span className="font-medium text-[#0F172A]">{recipientLabel(trigger, step.config.recipient ?? "contact", true)}</span>
				</span>
			</span>
		</div>
	);
}

interface ListProps {
	// What starts the automation; email boxes word their recipient after it
	trigger: TriggerConfig;
	selected: string | null;
	onSelect: (id: string) => void;
	onAdd: (at: InsertPoint, type: StepType) => void;
}

function StepList({
	steps,
	parentId,
	path,
	...props
}: ListProps & {
	steps: WorkflowStep[];
	parentId: string | null;
	path: "a" | "b" | null;
}) {
	const small = path !== null;
	return (
		<>
			<AddStep
				at={{ parentId, path, index: 0 }}
				options={addable(steps, 0)}
				onAdd={props.onAdd}
				last={steps.length === 0}
			/>
			{steps.map((step, i) => (
				<div key={step.id} className="flex flex-col items-center">
					{step.type === "email" ? (
						<EmailNode
							step={step}
							trigger={props.trigger}
							selected={props.selected === step.id}
							onSelect={() => props.onSelect(step.id)}
						/>
					) : (
						<Node
							type={step.type}
							label={stepLabel(step)}
							small={small}
							selected={props.selected === step.id}
							onSelect={() => props.onSelect(step.id)}
						/>
					)}
					{step.type === "split" && (
						<>
							<Line className="h-8" />
							<div className="relative flex gap-16 items-start">
								{/* bar joining the two branches */}
								<span className="absolute top-0 left-[calc(25%-16px)] right-[calc(25%-16px)] h-px bg-[#A4A4A4]" />
								{(["a", "b"] as const).map((p) => (
									<div key={p} className="flex-1 basis-0 min-w-61 flex flex-col items-center">
										<Line className="h-10" />
										<span
											className={`w-61 h-12.5 rounded-lg flex items-center justify-center px-3 text-base font-medium text-black text-center ${
												p === "a" ? "bg-[#D8F3F1]" : "bg-[#FEE2E2]"
											}`}
										>
											{p === "a" ? step.config.path_a : step.config.path_b}
										</span>
										<StepList
											{...props}
											steps={step.paths[p]}
											parentId={step.id}
											path={p}
										/>
									</div>
								))}
							</div>
						</>
					)}
					<AddStep
						at={{ parentId, path, index: i + 1 }}
						options={addable(steps, i + 1)}
						onAdd={props.onAdd}
						last={i === steps.length - 1}
					/>
				</div>
			))}
		</>
	);
}

export default function WorkflowCanvas({
	steps,
	...props
}: ListProps & { steps: WorkflowStep[] }) {
	const { trigger } = props;
	return (
		<div className="min-w-max flex flex-col items-center px-10 pt-24 pb-40">
			<Node
				type="trigger"
				label={triggerLabel(trigger)}
				selected={props.selected === "trigger"}
				onSelect={() => props.onSelect("trigger")}
			/>
			<StepList {...props} steps={steps} parentId={null} path={null} />
		</div>
	);
}
