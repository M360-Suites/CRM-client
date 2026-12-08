export type AutomationStatus = "draft" | "active" | "paused";

// The deal events an automation can start from (matches /email-triggers)
export type TriggerEvent =
	| "deal.stage_entered"
	| "deal.created"
	| "deal.won"
	| "deal.lost";

export interface TriggerConfig {
	event: TriggerEvent | "";
	// Only for deal.stage_entered; the name is kept for labels
	stage_id: string | null;
	stage_name: string;
	// Only fire for deals worth at least this much (null = any value)
	min_deal_value: number | null;
}

export type DelayUnit = "minutes" | "hours" | "days" | "weeks";

export interface DelayConfig {
	title: string;
	// immediately = no wait: the next step runs the moment the trigger fires
	wait_for: "immediately" | "time_delay" | "specific_date";
	amount: number;
	unit: DelayUnit;
	date: string;
}

// Who an automated email goes to: the deal's contact, or the deal owner as an
// internal reminder (matches the email-triggers API)
export type EmailRecipient = "contact" | "deal_owner";

// An email step sends one of the team's saved templates (Bulk Email ->
// Templates); subject, preview text and design all come from the template
export interface EmailStepConfig {
	title: string;
	template_id: string | null;
	template_name: string;
	recipient: EmailRecipient;
}

export type SplitCategory = "email" | "subscriber" | "purchase";

export interface SplitConfig {
	title: string;
	category: SplitCategory;
	path_a: string;
	path_b: string;
}

export interface ActionConfig {
	action: string;
}

export type WorkflowStep =
	| { id: string; type: "email"; config: EmailStepConfig }
	| { id: string; type: "delay"; config: DelayConfig }
	| { id: string; type: "action"; config: ActionConfig }
	| {
			id: string;
			type: "split";
			config: SplitConfig;
			paths: { a: WorkflowStep[]; b: WorkflowStep[] };
	  };

export type StepType = WorkflowStep["type"];

// draft: never turned on; active: is_active; paused: turned off after it
// has sent (the API only has is_active, so "has sent" tells the two apart)
export interface Automation {
	_id: string;
	name: string;
	status: AutomationStatus;
	active: boolean;
	trigger: TriggerConfig;
	steps: WorkflowStep[];
	sent_count: number;
	last_fired_at: string | null;
	updated_at: string;
}

// ---- API: /email-triggers ----

export interface EmailTriggerRef {
	id: string;
	name?: string | null;
}

export interface EmailTrigger {
	_id: string;
	name: string;
	event: TriggerEvent;
	pipeline?: EmailTriggerRef | null;
	stage?: EmailTriggerRef | null;
	template?: EmailTriggerRef | null;
	recipient: EmailRecipient;
	delay_minutes: number;
	min_deal_value: number | null;
	is_active: boolean;
	sent_count?: number;
	last_fired_at?: string | null;
	created_at?: string;
	updated_at?: string;
}

// One time an automation fired for a deal (GET /email-triggers/:id/runs)
// scheduled: waiting for its send time (the automation has a wait step);
// sending: being handed to the email provider right now
export type EmailTriggerRunStatus =
	| "scheduled"
	| "sending"
	| "sent"
	| "skipped"
	| "failed";

export interface EmailTriggerRun {
	_id: string;
	deal?: { id: string; title?: string | null } | null;
	// Other values may come back; they're shown as they are
	status: EmailTriggerRunStatus | (string & {});
	to_email?: string | null;
	// Why it was skipped or failed, e.g. the contact has no email
	error?: string | null;
	subject?: string | null;
	send_at?: string | null;
	sent_at?: string | null;
	created_at?: string | null;
}

export interface EmailTriggerInput {
	name?: string;
	event?: TriggerEvent;
	stage_id?: string | null;
	template_id?: string;
	recipient?: EmailRecipient;
	delay_minutes?: number;
	min_deal_value?: number | null;
	is_active?: boolean;
}

