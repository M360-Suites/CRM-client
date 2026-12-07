import { Automation } from "@/types/automation";

// Editing an email step's template leaves the builder for the template editor
// in the same tab. The API only stores part of a workflow (and nothing until
// it's complete), so the full builder state waits here for the trip back.
// sessionStorage keeps it to this tab.

const KEY = "automation-builder-return";
// A draft older than this is from an abandoned trip; start from the API
const MAX_AGE_MS = 6 * 60 * 60 * 1000;

export interface ReturnDraft {
	automation: Automation;
	// The step to reopen in the setup panel
	selected: string | null;
	// Left from the template picker: reopen it, previewing this template
	picker?: { previewId: string | null };
}

interface Stored extends ReturnDraft {
	id: string;
	at: number;
}

export const stashReturnDraft = (id: string, draft: ReturnDraft) => {
	try {
		const stored: Stored = { id, at: Date.now(), ...draft };
		sessionStorage.setItem(KEY, JSON.stringify(stored));
	} catch {
		// Storage blocked or full: the API copy is still there
	}
};

// Reads and clears the draft left for automation `id`, if there is one
export const takeReturnDraft = (id: string): ReturnDraft | null => {
	try {
		const raw = sessionStorage.getItem(KEY);
		if (!raw) return null;
		const stored = JSON.parse(raw) as Stored;
		if (stored.id !== id) return null;
		sessionStorage.removeItem(KEY);
		if (Date.now() - stored.at > MAX_AGE_MS) return null;
		const { automation, selected, picker } = stored;
		return { automation, selected, picker };
	} catch {
		return null;
	}
};

// Where the template editor may send people back to. Only builder pages, so
// the query string can't redirect anywhere else.
export const safeAutomationReturn = (value?: string | null) =>
	value && /^\/automations\/[\w-]+$/.test(value) ? value : null;

// The template editor for templateId, or the new template page when null
export const templateEditHref = (templateId: string | null, returnTo: string) =>
	`/bulk-email/templates/${templateId ?? "new"}?returnTo=${encodeURIComponent(returnTo)}`;

// The builder again, telling it which template was just edited or made
export const automationReturnHref = (returnTo: string, templateId: string) =>
	`${returnTo}?pick=${encodeURIComponent(templateId)}`;
