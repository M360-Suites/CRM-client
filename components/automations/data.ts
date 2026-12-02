import {
	ActionConfig,
	Automation,
	DelayConfig,
	DelayUnit,
	EmailRecipient,
	EmailStepConfig,
	SplitCategory,
	SplitConfig,
	StepType,
	TriggerConfig,
	TriggerEvent,
	WorkflowStep,
} from "@/types/automation";

// Options and placeholder data for the automations UI. Everything lives in the
// client store until the automation endpoints exist.

export const TRIGGER_EVENTS: {
	value: TriggerEvent;
	label: string;
	description: string;
}[] = [
	{
		value: "deal.stage_entered",
		label: "Deal enters a stage",
		description: "When a deal is moved into a stage you pick",
	},
	{
		value: "deal.created",
		label: "Deal is created",
		description: "As soon as a new deal is added",
	},
	{
		value: "deal.won",
		label: "Deal is won",
		description: "When a deal moves to a won stage",
	},
	{
		value: "deal.lost",
		label: "Deal is lost",
		description: "When a deal moves to a lost stage",
	},
];

export const DELAY_UNITS: { value: DelayUnit; label: string }[] = [
	{ value: "minutes", label: "Minute" },
	{ value: "hours", label: "Hour" },
	{ value: "days", label: "Day" },
	{ value: "weeks", label: "Week" },
];

export const SPLIT_CATEGORIES: { value: SplitCategory; label: string }[] = [
	{ value: "email", label: "Email activity" },
	{ value: "subscriber", label: "Subscriber activity" },
	{ value: "purchase", label: "Purchase and custom events" },
];

export const SPLIT_CONDITIONS: Record<SplitCategory, string[]> = {
	email: [
		"Email is opened",
		"Email is not opened",
		"Link is clicked",
		"Link is not clicked",
		"Email is delivered",
		"Email bounces",
		"Email is unsubscribed from",
	],
	subscriber: [
		"Contact has subscribed",
		"Contact has unsubscribed",
		"Contact has completed a form",
		"Contact has clicked a signup link",
		"Contact has been added to a group",
		"Contact has been removed from a group",
	],
	purchase: [
		"Order has been placed",
		"Order has not been placed",
		"Purchase amount is greater than a value",
		"Purchase amount is less than a value",
		"Custom event has occurred",
		"Custom event has not occurred",
	],
};

export const ACTIONS = [
	"Move subscriber to another group",
	"Copy subscriber to another group",
	"Remove subscriber from group",
	"Mark subscriber as unsubscribed",
	"Update subscriber's custom field",
	"Remove subscriber's custom field",
	"Add tag to subscriber",
	"Remove tag from subscriber",
];

export const STEP_LABELS: Record<StepType, string> = {
	delay: "Delay",
	email: "Email",
	split: "Split",
	action: "Action",
};

export const createTrigger = (): TriggerConfig => ({
	event: "",
	stage_id: null,
	stage_name: "",
	min_deal_value: null,
});

const createEmailConfig = (): EmailStepConfig => ({
	title: "Send Email",
	template_id: null,
	template_name: "",
	recipient: "contact",
});

// Who an email goes to, worded after the trigger: with "Deal enters Lead"
// the customer option reads "Customers in the Lead stage".
// `short` is for the canvas: "To: customers in Lead".
export const recipientLabel = (
	trigger: TriggerConfig,
	recipient: EmailRecipient,
	short = false,
) => {
	if (recipient === "deal_owner")
		return short ? "deal owner" : "The deal owner (internal reminder)";
	const stage = trigger.stage_name;
	switch (trigger.event) {
		case "deal.stage_entered":
			return short
				? `customers in ${stage || "the stage"}`
				: `Customers in the ${stage ? `${stage} stage` : "chosen stage"}`;
		case "deal.created":
			return short ? "customers with a new deal" : "Customers with a new deal";
		case "deal.won":
			return short ? "customers whose deal is won" : "Customers whose deal is won";
		case "deal.lost":
			return short ? "customers whose deal is lost" : "Customers whose deal is lost";
		default:
			return short ? "customer on the deal" : "The customer on the deal";
	}
};

export const recipientOptions = (trigger: TriggerConfig) =>
	(["contact", "deal_owner"] as const).map((value) => ({
		value,
		label: recipientLabel(trigger, value),
	}));

// The line under the delay choice, worded after the trigger
export const delayHint = (trigger: TriggerConfig, c: DelayConfig) => {
	const stage = trigger.event === "deal.stage_entered" ? trigger.stage_name : "";
	if (c.wait_for === "immediately")
		return stage ? `As soon as a deal drops into ${stage}.` : "The moment it happens to the deal.";
	if (c.wait_for === "time_delay") {
		const after = `${c.amount} ${unitLabel(c.amount, c.unit)}`;
		return stage
			? `${after} after a deal enters ${stage}, and only if it's still in ${stage} by then.`
			: `${after} after it happens to the deal.`;
	}
	return "Waits until that date before the next step.";
};

// The line under "Who gets this email?"
export const recipientHint = (trigger: TriggerConfig, recipient: EmailRecipient) => {
	if (recipient === "deal_owner") return "Whoever on your team owns the deal, as a reminder.";
	if (trigger.event === "deal.stage_entered" && trigger.stage_name)
		return `Each customer gets this when their deal enters ${trigger.stage_name}. Customers already in ${trigger.stage_name} when you publish won't get it. Anyone who unsubscribed is skipped.`;
	return "Each customer gets this when it happens to their deal. Anyone who unsubscribed is skipped.";
};

const createDelayConfig = (): DelayConfig => ({
	title: "",
	wait_for: "time_delay",
	amount: 2,
	unit: "days",
	date: "",
});

const createSplitConfig = (): SplitConfig => ({
	title: "",
	category: "email",
	path_a: "Email is opened",
	path_b: "Email is not opened",
});

const createActionConfig = (): ActionConfig => ({ action: "" });

export const createStep = (type: StepType): WorkflowStep => {
	const id = crypto.randomUUID();
	switch (type) {
		case "email":
			return { id, type, config: createEmailConfig() };
		case "delay":
			return { id, type, config: createDelayConfig() };
		case "split":
			return { id, type, config: createSplitConfig(), paths: { a: [], b: [] } };
		case "action":
			return { id, type, config: createActionConfig() };
	}
};

const unitLabel = (amount: number, unit: DelayUnit) => {
	const base = DELAY_UNITS.find((u) => u.value === unit)!.label.toLowerCase();
	return amount === 1 ? base : `${base}s`;
};

// The text shown on a step's node in the workflow canvas
export const stepLabel = (step: WorkflowStep) => {
	switch (step.type) {
		case "email":
			return step.config.title || "Send Email";
		case "delay": {
			const c = step.config;
			if (c.title) return c.title;
			if (c.wait_for === "immediately") return "send immediately";
			if (c.wait_for === "specific_date")
				return c.date ? `wait until ${c.date}` : "wait until a date";
			return `wait ${c.amount} ${unitLabel(c.amount, c.unit)}`;
		}
		case "split":
			return step.config.title || `When ${step.config.path_a}`;
		case "action":
			return step.config.action || "Define action";
	}
};

// "Deal enters Proposal", "Deal is won", ...
export const triggerLabel = (trigger: TriggerConfig) => {
	if (trigger.event === "deal.stage_entered")
		return trigger.stage_name ? `Deal enters ${trigger.stage_name}` : "Deal enters a stage";
	return TRIGGER_EVENTS.find((e) => e.value === trigger.event)?.label ?? "Choose a trigger";
};

// The extra condition under the trigger, e.g. "Deals worth 500,000 or more"
export const triggerCondition = (trigger: TriggerConfig) =>
	trigger.min_deal_value
		? `Deals worth ${trigger.min_deal_value.toLocaleString()} or more`
		: "Any deal value";

export const countEmails = (steps: WorkflowStep[]): number =>
	steps.reduce(
		(n, s) =>
			n +
			(s.type === "email" ? 1 : 0) +
			(s.type === "split" ? countEmails(s.paths.a) + countEmails(s.paths.b) : 0),
		0,
	);

// A new, unsaved automation. A fresh one starts with an email step so the
// builder shows the shape the API supports: trigger -> (wait) -> email.
export const createAutomation = (
	from?: Partial<Pick<Automation, "name" | "trigger" | "steps">>,
): Automation => ({
	_id: "new",
	name: from?.name ?? "Untitled automation",
	status: "draft",
	active: false,
	trigger: from?.trigger ?? createTrigger(),
	steps: from?.steps ?? [createStep("email")],
	sent_count: 0,
	last_fired_at: null,
	updated_at: new Date().toISOString(),
});
