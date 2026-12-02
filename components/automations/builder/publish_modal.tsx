"use client";

import {
	ArrowDown,
	Check,
	CircleAlert,
	Hourglass,
	LoaderCircle,
	Mail,
	Send,
	Zap,
} from "lucide-react";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogTitle,
} from "@/components/ui/dialog";
import { useTestEmailTemplate } from "@/hooks/bulk_email/templates";
import { useUserProfile } from "@/hooks/user/profile";
import SavedThumbnail from "@/components/bulk_email/templates/saved_thumbnail";
import { Automation } from "@/types/automation";
import { checks as automationChecks, plan } from "../api";
import {
	recipientLabel,
	stepLabel,
	triggerCondition,
	triggerLabel,
} from "../data";

function Row({
	icon: Icon,
	label,
	children,
}: {
	icon: React.ElementType;
	label: string;
	children: React.ReactNode;
}) {
	return (
		<div className="flex items-start gap-3">
			<span className="mt-0.5 rounded-md bg-[#E6F2FF] p-1.5 text-[#0091FE]">
				<Icon size={14} />
			</span>
			<div className="flex min-w-0 flex-col">
				<span className="text-[11px] uppercase tracking-wider text-[#94A3B8]">{label}</span>
				<span className="text-sm text-[#0F172A]">{children}</span>
			</div>
		</div>
	);
}

// Review the automation before turning it on: a plain summary, the checks it
// has to pass, and a test send of the email
export default function PublishModal({
	open,
	onOpenChange,
	automation,
	publishing = false,
	onPublish,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	automation: Automation;
	// True while it's being saved and switched on
	publishing?: boolean;
	onPublish: () => void;
}) {
	const { data: me } = useUserProfile();
	const sendTest = useTestEmailTemplate();
	const { trigger } = automation;
	const { delay, email } = plan(automation.steps);
	const stage = trigger.event === "deal.stage_entered" ? trigger.stage_name : "";

	const checks = automationChecks(automation);
	const ready = checks.every((c) => c.ok);

	const when =
		!delay || delay.config.wait_for === "immediately"
			? "Immediately"
			: stepLabel(delay).replace(/^wait/, "After");

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="sm:max-w-[560px] p-0 gap-0 rounded-xl overflow-hidden">
				<div className="border-b border-[#E2E8F0] px-6 py-4">
					<DialogTitle className="text-lg font-semibold text-[#0F172A]">
						Turn on this automation
					</DialogTitle>
					<DialogDescription className="text-xs text-[#64748B]">
						Check what it will do, send yourself a test, then turn it on.
					</DialogDescription>
				</div>

				<div className="flex flex-col gap-5 px-6 py-5 max-h-[70vh] overflow-y-auto">
					<div className="flex gap-4 rounded-lg border border-[#E2E8F0] p-4">
						<div className="flex flex-1 min-w-0 flex-col gap-2">
							<Row icon={Zap} label="When">
								{triggerLabel(trigger)}
								{trigger.min_deal_value ? (
									<span className="text-[#64748B]"> · {triggerCondition(trigger)}</span>
								) : null}
							</Row>
							<ArrowDown size={14} className="ml-2 text-[#CBD5E1]" />
							<Row icon={Hourglass} label="Wait">
								{when}
							</Row>
							<ArrowDown size={14} className="ml-2 text-[#CBD5E1]" />
							<Row icon={Mail} label="Send">
								{email?.config.template_name || (
									<span className="text-[#94A3B8]">No template yet</span>
								)}
								<span className="block text-xs text-[#64748B]">
									To {recipientLabel(trigger, email?.config.recipient ?? "contact", true)}
								</span>
							</Row>
						</div>
						{email?.config.template_id && (
							<div className="hidden sm:block w-28 h-36 shrink-0 overflow-hidden rounded-md border border-[#E2E8F0]">
								<SavedThumbnail id={email.config.template_id} />
							</div>
						)}
					</div>

					{stage && (
						<p className="rounded-md bg-[#FFFBEB] px-3 py-2 text-xs text-[#92400E]">
							{`Only deals that enter ${stage} from now on get this. Deals already in ${stage} won't.`}
						</p>
					)}

					<div className="flex flex-col gap-1.5">
						{checks.map((c) => (
							<span
								key={c.label}
								className={`flex items-center gap-2 text-xs ${c.ok ? "text-[#334155]" : "text-[#B91C1C]"}`}
							>
								{c.ok ? (
									<Check size={14} className="shrink-0 text-[#10B981]" />
								) : (
									<CircleAlert size={14} className="shrink-0" />
								)}
								{c.label}
							</span>
						))}
					</div>

					{email?.config.template_id && (
						<div className="flex items-center justify-between gap-3 rounded-lg bg-[#F8FAFC] px-4 py-3">
							<span className="min-w-0 text-xs text-[#64748B]">
								{sendTest.isSuccess
									? `Test sent to ${me?.email ?? "your inbox"}.`
									: `See it in your inbox first. Goes to ${me?.email ?? "you"} with sample data.`}
							</span>
							<button
								type="button"
								onClick={() => sendTest.mutate(email.config.template_id!)}
								disabled={sendTest.isPending}
								className="flex shrink-0 items-center gap-1.5 h-8 rounded-full border border-[#D9E1E8] bg-white px-3 text-xs text-[#334155] hover:bg-gray-50 disabled:opacity-60 cursor-pointer"
							>
								{sendTest.isPending ? (
									<LoaderCircle size={14} className="animate-spin" />
								) : (
									<Send size={14} />
								)}
								{sendTest.isSuccess ? "Send again" : "Send me a test"}
							</button>
						</div>
					)}
				</div>

				<div className="flex items-center justify-end gap-2 border-t border-[#E2E8F0] px-6 py-3">
					<button
						type="button"
						onClick={() => onOpenChange(false)}
						className="h-9 rounded-full border border-[#D9E1E8] px-5 text-sm text-[#334155] hover:bg-gray-50 cursor-pointer"
					>
						Cancel
					</button>
					<button
						type="button"
						onClick={onPublish}
						disabled={!ready || publishing}
						title={ready ? undefined : "Fix the items marked in red first"}
						className="flex items-center gap-1.5 h-9 rounded-full bg-[#0091FE] px-5 text-sm font-medium text-white hover:bg-[#0082E6] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
					>
						{publishing && <LoaderCircle size={14} className="animate-spin" />}
						{publishing ? "Turning on…" : automation.active ? "Save and keep on" : "Turn on automation"}
					</button>
				</div>
			</DialogContent>
		</Dialog>
	);
}
