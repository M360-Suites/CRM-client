import {
	Automation,
	DelayConfig,
	DelayUnit,
	EmailTrigger,
	EmailTriggerInput,
	WorkflowStep,
} from "@/types/automation";
import { createStep, createTrigger } from "./data";

// The builder edits a workflow (trigger -> steps); the API stores an email
// trigger: one deal event, an optional wait and one template email. These
// helpers convert between the two and say what stops a workflow being saved.

const UNIT_MINUTES: Record<DelayUnit, number> = {
	minutes: 1,
	hours: 60,
	days: 60 * 24,
	weeks: 60 * 24 * 7,
};
// The API's limit: 90 days
export const MAX_DELAY_MINUTES = 129600;

const toMinutes = (c: DelayConfig) =>
	c.wait_for === "time_delay" ? c.amount * UNIT_MINUTES[c.unit] : 0;

// 2880 -> 2 days, 90 -> 90 minutes
const fromMinutes = (minutes: number): Pick<DelayConfig, "amount" | "unit"> => {
	for (const unit of ["weeks", "days", "hours"] as const) {
		const size = UNIT_MINUTES[unit];
		if (minutes % size === 0) return { amount: minutes / size, unit };
	}
	return { amount: minutes, unit: "minutes" };
};

type EmailStep = Extract<WorkflowStep, { type: "email" }>;
type DelayStep = Extract<WorkflowStep, { type: "delay" }>;

// The email the automation sends and the wait before it
export const plan = (steps: WorkflowStep[]) => {
	let delay: DelayStep | undefined;
	let email: EmailStep | undefined;
	for (const s of steps) {
		if (s.type === "email") {
			email = s;
			break;
		}
		if (s.type === "delay") delay = s;
	}
	return { delay, email };
};

export interface Check {
	ok: boolean;
	label: string;
}

// Everything the API needs, in the order a person would fix it
export const checks = (a: Automation): Check[] => {
	const { delay, email } = plan(a.steps);
	const emails = a.steps.filter((s) => s.type === "email").length;
	const delays = a.steps.filter((s) => s.type === "delay").length;
	const stageNeeded = a.trigger.event === "deal.stage_entered";
	return [
		{ ok: !!a.trigger.event, label: "Choose what starts the automation" },
		...(stageNeeded ? [{ ok: !!a.trigger.stage_id, label: "Choose the stage" }] : []),
		{ ok: emails > 0, label: "Add an email step" },
		...(email ? [{ ok: !!email.config.template_id, label: "Choose the email's template" }] : []),
		...(emails > 1 ? [{ ok: false, label: "Only one email per automation. Delete the extra ones." }] : []),
		...(delays > 1 || (delays === 1 && !delay)
			? [{ ok: false, label: "Use one wait, placed before the email" }]
			: []),
		...(delay?.config.wait_for === "specific_date"
			? [{ ok: false, label: "Waiting until a date isn't supported. Use a time delay." }]
			: []),
		...(delay && toMinutes(delay.config) > MAX_DELAY_MINUTES
			? [{ ok: false, label: "Waits can be at most 90 days" }]
			: []),
	];
};

export const canSave = (a: Automation) => checks(a).every((c) => c.ok);

// What the API stores. Only call when canSave(a).
export const toInput = (a: Automation): EmailTriggerInput => {
	const { delay, email } = plan(a.steps);
	const stage = a.trigger.event === "deal.stage_entered";
	return {
		name: a.name.trim() || "Untitled automation",
		event: a.trigger.event || undefined,
		// The API rejects stage_id on other events (it clears it on its own)
		...(stage ? { stage_id: a.trigger.stage_id } : {}),
		template_id: email?.config.template_id ?? undefined,
		recipient: email?.config.recipient ?? "contact",
		delay_minutes: delay ? toMinutes(delay.config) : 0,
		min_deal_value: a.trigger.min_deal_value,
	};
};

const statusOf = (t: EmailTrigger) =>
	t.is_active ? "active" : t.sent_count || t.last_fired_at ? "paused" : "draft";

// A saved trigger as a workflow: trigger -> wait (if any) -> email
export const fromTrigger = (t: EmailTrigger): Automation => {
	const email = createStep("email") as EmailStep;
	email.config = {
		...email.config,
		title: t.template?.name || "Send Email",
		template_id: t.template?.id ?? null,
		template_name: t.template?.name ?? "",
		recipient: t.recipient ?? "contact",
	};
	const steps: WorkflowStep[] = [email];
	if (t.delay_minutes > 0) {
		const delay = createStep("delay") as DelayStep;
		delay.config = { ...delay.config, wait_for: "time_delay", ...fromMinutes(t.delay_minutes) };
		steps.unshift(delay);
	}
	return {
		_id: t._id,
		name: t.name,
		status: statusOf(t),
		active: t.is_active,
		trigger: {
			...createTrigger(),
			event: t.event,
			stage_id: t.stage?.id ?? null,
			stage_name: t.stage?.name ?? "",
			min_deal_value: t.min_deal_value ?? null,
		},
		steps,
		sent_count: t.sent_count ?? 0,
		last_fired_at: t.last_fired_at ?? null,
		updated_at: t.updated_at ?? t.created_at ?? new Date().toISOString(),
	};
};
