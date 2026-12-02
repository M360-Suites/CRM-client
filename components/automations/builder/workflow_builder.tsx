"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
	CircleAlert,
	CloudCheck,
	LoaderCircle,
	PanelRightClose,
	PanelRightOpen,
} from "lucide-react";
import { toast } from "sonner";
import {
	useCreateEmailTrigger,
	useEmailTrigger,
	useUpdateEmailTrigger,
} from "@/hooks/automations/email_triggers";
import ConfirmationModal from "@/components/bulk_email/confirmation_modal";
import {
	Automation,
	EmailTrigger,
	EmailTriggerInput,
	WorkflowStep,
} from "@/types/automation";
import { canSave, checks, fromTrigger, toInput } from "../api";
import { createAutomation, createStep } from "../data";
import { findStep, insertStep, removeStep, updateStep } from "../workflow";
import BuilderHeader, { UndoRedo, headerCta } from "./builder_header";
import { BUILDER_TOAST } from "./fields";
import {
	ActionPanel,
	DelayPanel,
	EmailPanel,
	SplitPanel,
	TriggerPanel,
} from "./panels";
import PublishModal from "./publish_modal";
import { useHistory } from "./use_history";
import WorkflowCanvas from "./workflow_canvas";

const STATUS_LABEL = { draft: "Draft", active: "Active", paused: "Paused" };

function Builder({ initial }: { initial: Automation }) {
	const router = useRouter();
	const { state: automation, set, undo, redo, canUndo, canRedo } =
		useHistory(initial);
	const createTrigger = useCreateEmailTrigger();
	const updateTrigger = useUpdateEmailTrigger();
	// The trigger's id once it exists in the API ("new" until the first save)
	const savedId = useRef<string | null>(initial._id === "new" ? null : initial._id);
	// What the API last stored, to know when there are unsaved changes
	const [savedKey, setSavedKey] = useState(() =>
		initial._id === "new" ? "" : JSON.stringify(toInput(initial)),
	);
	const [saving, setSaving] = useState(false);
	const [saveError, setSaveError] = useState("");
	// Saves run one after another, so a quick second edit can't create twice
	const queue = useRef<Promise<unknown>>(Promise.resolve());
	const [selected, setSelected] = useState<string | null>("trigger");
	// The setup panel can be folded away to give the canvas more room;
	// picking a step opens it again
	const [panelOpen, setPanelOpen] = useState(true);
	const selectStep = (id: string | null) => {
		setSelected(id);
		if (id) setPanelOpen(true);
	};
	const [publishing, setPublishing] = useState(false);
	const [turningOn, setTurningOn] = useState(false);
	const [published, setPublished] = useState(false);

	// Create the trigger (paused) the first time, update it after that
	const persist = (a: Automation, extra: EmailTriggerInput = {}) => {
		const input = toInput(a);
		const run = async (): Promise<EmailTrigger> => {
			setSaving(true);
			try {
				const saved = savedId.current
					? await updateTrigger.mutateAsync({ id: savedId.current, ...input, ...extra })
					: await createTrigger.mutateAsync({ is_active: false, ...input, ...extra });
				if (!savedId.current) {
					savedId.current = saved._id;
					// Point the address at the saved automation without reloading
					window.history.replaceState(null, "", `/automations/${saved._id}`);
				}
				setSavedKey(JSON.stringify(input));
				setSaveError("");
				return saved;
			} catch (e) {
				setSaveError(e instanceof Error ? e.message : "Couldn't save");
				throw e;
			} finally {
				setSaving(false);
			}
		};
		const next = queue.current.then(run, run);
		queue.current = next.catch(() => undefined);
		return next;
	};

	// Autosave shortly after each change, once the API has what it needs
	const ready = canSave(automation);
	const key = ready ? JSON.stringify(toInput(automation)) : "";
	useEffect(() => {
		if (!ready || key === savedKey) return;
		const t = setTimeout(() => {
			persist(automation).catch(() => undefined);
		}, 800);
		return () => clearTimeout(t);
		// persist only reads refs and the latest automation
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [ready, key, savedKey]);

	const missing = checks(automation).find((c) => !c.ok);
	const saveStatus = saving ? (
		<span className="flex items-center gap-1.5">
			<LoaderCircle size={13} className="animate-spin" />
			Saving…
		</span>
	) : saveError ? (
		<span className="flex items-center gap-1.5" title={saveError}>
			<CircleAlert size={13} />
			Not saved: {saveError}
		</span>
	) : !ready ? (
		<span className="flex items-center gap-1.5" title={missing?.label}>
			<CircleAlert size={13} />
			Not saved yet: {missing?.label.toLowerCase()}
		</span>
	) : key === savedKey ? (
		<span className="flex items-center gap-1.5">
			<CloudCheck size={13} />
			Saved
		</span>
	) : (
		<span className="flex items-center gap-1.5">
			<LoaderCircle size={13} className="animate-spin" />
			Saving…
		</span>
	);

	const setSteps = (fn: (steps: WorkflowStep[]) => WorkflowStep[]) =>
		set((a) => ({ ...a, steps: fn(a.steps) }));

	const saveConfig = <T extends WorkflowStep>(
		id: string,
		config: T["config"],
		quiet = false,
	) => {
		setSteps((steps) =>
			updateStep(steps, id, (s) => ({ ...s, config }) as WorkflowStep),
		);
		if (!quiet) toast.success("Step saved", BUILDER_TOAST);
	};

	const deleteStep = (id: string) => {
		setSteps((steps) => removeStep(steps, id));
		setSelected(null);
	};

	const step = selected && selected !== "trigger"
		? findStep(automation.steps, selected)
		: undefined;

	const panel = (() => {
		if (selected === "trigger")
			return (
				<TriggerPanel
					key="trigger"
					initial={automation.trigger}
					onSave={(trigger) => {
						set((a) => ({ ...a, trigger }));
						toast.success("Trigger saved", BUILDER_TOAST);
					}}
				/>
			);
		if (!step) return null;
		const onDelete = () => deleteStep(step.id);
		switch (step.type) {
			case "delay":
				return (
					<DelayPanel
						key={step.id}
						onDelete={onDelete}
						initial={step.config}
						trigger={automation.trigger}
						onSave={(c) => saveConfig(step.id, c)}
					/>
				);
			case "email":
				return (
					<EmailPanel
						key={step.id}
						onDelete={onDelete}
						initial={step.config}
						trigger={automation.trigger}
						onSave={(c, quiet) => saveConfig(step.id, c, quiet)}
					/>
				);
			case "split":
				return (
					<SplitPanel
						key={step.id}
						onDelete={onDelete}
						initial={step.config}
						onSave={(c) => saveConfig(step.id, c)}
					/>
				);
			case "action":
				return (
					<ActionPanel
						key={step.id}
						onDelete={onDelete}
						initial={step.config}
						onSave={(c) => saveConfig(step.id, c)}
					/>
				);
		}
	})();

	// The modal lists anything still missing, so it always opens
	const startPublish = () => setPublishing(true);

	return (
		<div className="min-h-screen flex flex-col">
			<BuilderHeader
				backHref="/automations"
				title={automation.name}
				onTitleChange={(name) => set((a) => ({ ...a, name }))}
				center={
					<div className="flex items-center gap-3 max-lg:hidden min-w-0">
						<span className="rounded-md bg-white px-3 py-1 text-xs text-[#0091FE]">
							{STATUS_LABEL[automation.status]}
						</span>
						<span className="truncate max-w-80 text-xs text-white/90">
							{saveStatus}
						</span>
					</div>
				}
				actions={
					<UndoRedo
						onUndo={undo}
						onRedo={redo}
						canUndo={canUndo}
						canRedo={canRedo}
					/>
				}
				cta={
					<button onClick={startPublish} className={headerCta}>
						Publish workflow
					</button>
				}
			/>

			<div className="flex max-lg:flex-col flex-1">
				<div
					className="flex-1 min-w-0 overflow-auto lg:m-2.5 bg-[#F7FAFC] bg-[radial-gradient(#6B7D9180_1px,transparent_1px)] bg-size-[16px_16px] max-lg:min-h-[70vh]"
					onClick={(e) => e.target === e.currentTarget && selectStep(null)}
				>
					<WorkflowCanvas
						trigger={automation.trigger}
						steps={automation.steps}
						selected={selected}
						onSelect={selectStep}
						onAdd={(at, type) => {
							const created = createStep(type);
							setSteps((steps) => insertStep(steps, at, created));
							selectStep(created.id);
						}}
					/>
				</div>

				{panelOpen ? (
					<aside className="relative lg:w-[383px] w-full shrink-0 bg-white border border-[#D9E1E8] rounded-lg px-5 pt-6 pb-10 lg:sticky lg:top-16 lg:h-[calc(100vh-4rem)] overflow-y-auto">
						<button
							onClick={() => setPanelOpen(false)}
							aria-label="Collapse panel"
							title="Collapse panel"
							className="absolute top-5 right-4 p-1.5 rounded-md text-[#64748B] hover:bg-gray-100 hover:text-[#0F172A] cursor-pointer"
						>
							<PanelRightClose size={18} />
						</button>
						{panel ?? (
							<p className="pt-10 text-center text-sm text-[#64748B]">
								Select a step to set it up, or use + to add one.
							</p>
						)}
					</aside>
				) : (
					<aside className="lg:w-12 w-full shrink-0 bg-white border border-[#D9E1E8] rounded-lg lg:sticky lg:top-16 lg:h-[calc(100vh-4rem)] flex lg:flex-col items-center lg:pt-5 max-lg:p-2">
						<button
							onClick={() => setPanelOpen(true)}
							aria-label="Expand panel"
							title="Expand panel"
							className="flex lg:flex-col items-center gap-2 p-1.5 rounded-md text-[#64748B] hover:bg-gray-100 hover:text-[#0F172A] cursor-pointer"
						>
							<PanelRightOpen size={18} />
							<span className="text-xs font-medium lg:[writing-mode:vertical-rl]">
								Step setup
							</span>
						</button>
					</aside>
				)}
			</div>

			{publishing && (
				<PublishModal
					open
					onOpenChange={setPublishing}
					automation={automation}
					publishing={turningOn}
					onPublish={async () => {
						setTurningOn(true);
						try {
							await persist(automation, { is_active: true });
							set((a) => ({ ...a, status: "active", active: true }));
							setPublishing(false);
							setPublished(true);
						} catch (e) {
							toast.error(
								e instanceof Error ? e.message : "Couldn't turn it on",
								BUILDER_TOAST,
							);
						} finally {
							setTurningOn(false);
						}
					}}
				/>
			)}

			<ConfirmationModal
				open={published}
				title="Automation is on"
				description="It will send for every deal that matches from now on. You can pause it any time from the Automations list."
				actionLabel="Done"
				onAction={() => router.push("/automations")}
			/>
		</div>
	);
}

// /automations/new starts an unsaved automation (optionally sending a chosen
// template); anything else loads the saved trigger from the API
export default function WorkflowBuilder({
	id,
	template,
}: {
	id: string;
	template?: { id: string; name: string };
}) {
	const isNew = id === "new";
	const { data, isLoading, isError } = useEmailTrigger(isNew ? undefined : id);
	const [fresh] = useState(() => {
		if (!isNew) return null;
		const automation = createAutomation(template && { name: template.name });
		const email = automation.steps[0];
		if (template && email?.type === "email")
			email.config = {
				...email.config,
				title: template.name,
				template_id: template.id,
				template_name: template.name,
			};
		return automation;
	});

	if (fresh) return <Builder key="new" initial={fresh} />;

	if (isLoading) {
		return (
			<div className="flex flex-col items-center gap-3 py-32 text-sm text-[#64748B]">
				<LoaderCircle size={22} className="animate-spin text-[#0091FE]" />
				Loading automation…
			</div>
		);
	}

	if (isError || !data) {
		return (
			<div className="flex flex-col items-center gap-4 py-24">
				<span className="text-base text-foreground">
					This automation couldn&apos;t be found
				</span>
				<Link href="/automations" className="text-sm text-[#0091FE] hover:underline">
					Back to automations
				</Link>
			</div>
		);
	}

	// Keyed so switching automations resets the builder state
	return <Builder key={id} initial={fromTrigger(data)} />;
}
