import {
	BroadcastAudience,
	BroadcastStatus,
	ContactTemperature,
	RecipientStatus,
	TemplateCategory,
} from "@/types/bulk_email";

// Defaults, labels and the built-in starter designs for the bulk email screens.

// Contact temperature badge colours (contacts list, Add Contacts modal)
export const TEMPERATURE_STYLES: Record<ContactTemperature, string> = {
	hot: "bg-[#0091FE] text-white",
	warm: "bg-[#00B3A6] text-white",
	cold: "bg-[#94A3B8] text-white",
};

const TEMPERATURE_LABELS: Record<ContactTemperature, string> = {
	hot: "Hot",
	warm: "Warm",
	cold: "Cold",
};

export const isAllContacts = (audience?: BroadcastAudience) =>
	!audience || (!!audience.all && !audience.contact_ids?.length);

// Has someone to send to: all contacts, picked contacts or pasted emails
export const hasRecipients = (audience?: BroadcastAudience) =>
	isAllContacts(audience) ||
	!!audience?.contact_ids?.length ||
	!!audience?.external_recipients?.length;

// external_recipients entries as { email, name }
export const externalList = (audience?: BroadcastAudience) =>
	(audience?.external_recipients ?? []).map((r) =>
		typeof r === "string" ? { email: r, name: "" } : { email: r.email, name: r.name ?? "" },
	);

// Pull email addresses out of pasted text (commas, semicolons, spaces or new
// lines between them, and "Name <a@b.com>" works too). Returns the valid ones,
// deduplicated case-insensitively, and the bits that aren't addresses.
const EMAIL_RE = /^[^\s@<>(),;:"]+@[^\s@<>(),;:"]+\.[^\s@<>(),;:"]{2,}$/;
export const parseEmails = (text: string) => {
	const valid: string[] = [];
	const invalid: string[] = [];
	const seen = new Set<string>();
	for (const raw of text.split(/[,;\n\t]+/)) {
		const part = raw.trim();
		if (!part) continue;
		const inner = part.match(/<([^>]+)>/)?.[1] ?? part;
		for (const bit of inner.split(/\s+/)) {
			const email = bit.trim().replace(/^mailto:/i, "").toLowerCase();
			if (!email) continue;
			if (!EMAIL_RE.test(email)) invalid.push(bit);
			else if (!seen.has(email)) {
				seen.add(email);
				valid.push(email);
			}
		}
	}
	return { valid, invalid };
};

// Who a broadcast goes to, in a few words. Audiences are "all contacts" or a
// picked list; older broadcasts may have been saved with a temperature group.
export const audienceSummary = (audience?: BroadcastAudience) => {
	const extra = audience?.external_recipients?.length ?? 0;
	const plusEmails = extra ? ` + ${extra} ${extra === 1 ? "email" : "emails"}` : "";
	if (audience?.contact_ids?.length) {
		const n = audience.contact_ids.length;
		return {
			label: `${n} ${n === 1 ? "contact" : "contacts"}${plusEmails}`,
			style: "bg-[#0091FE] text-white",
		};
	}
	if (extra && !audience?.all) {
		return { label: `${extra} ${extra === 1 ? "email" : "emails"}`, style: "bg-[#0091FE] text-white" };
	}
	if (isAllContacts(audience))
		return { label: `All contacts${plusEmails}`, style: "bg-[#FBBF24] text-white" };
	const temps = audience?.temperature ?? [];
	if (temps.length === 1) {
		return { label: `${TEMPERATURE_LABELS[temps[0]]} contacts`, style: TEMPERATURE_STYLES[temps[0]] };
	}
	return { label: "Custom", style: "bg-[#64748B] text-white" };
};

export const STATUS_STYLES: Record<BroadcastStatus, string> = {
	draft: "bg-[#F1F5F9] text-[#334155]",
	scheduled: "bg-[#EFF6FF] text-[#1D4ED8]",
	sending: "bg-[#FFFBEB] text-[#B45309]",
	sent: "bg-[#ECFDF5] text-[#059669]",
	cancelled: "bg-[#F1F5F9] text-[#64748B]",
	failed: "bg-[#FEF2F2] text-[#DC2626]",
};

// Only these can still be edited (PATCH) on the backend
export const EDITABLE_STATUSES: BroadcastStatus[] = ["draft", "scheduled"];

export const RECIPIENT_STATUS_STYLES: Record<RecipientStatus, string> = {
	queued: "bg-[#F1F5F9] text-[#334155]",
	sending: "bg-[#FFFBEB] text-[#B45309]",
	sent: "bg-[#ECFDF5] text-[#059669]",
	failed: "bg-[#FEF2F2] text-[#DC2626]",
	bounced: "bg-[#FEF2F2] text-[#DC2626]",
	complained: "bg-[#FFF7ED] text-[#C2410C]",
	skipped: "bg-[#F1F5F9] text-[#64748B]",
};

export const TEMPLATE_CATEGORIES: {
	value: TemplateCategory;
	label: string;
	isNew?: boolean;
	heading: string;
	description: string;
}[] = [
	{
		value: "starting",
		label: "Starting points",
		isNew: true,
		heading: "Starting points",
		description:
			"With starting points you can save customized designs and default content for your future emails. These templates give you access to the latest version of our email editor.",
	},
	{
		value: "classic",
		label: "Classic templates",
		heading: "Classic templates",
		description:
			"They are supported everywhere in CRM360 but offer less customization options.",
	},
	{
		value: "library",
		label: "Template library",
		isNew: true,
		heading: "Templates Library",
		description:
			"With starting points you can save customized designs and default content for your future emails. These templates give you access to the latest version of our email editor.",
	},
];

export const personName = (
	p?: {
		display_name?: string | null;
		first_name?: string;
		last_name?: string;
		name?: string | null;
		email?: string | null;
	} | null,
) => {
	if (!p) return "";
	return (
		p.display_name ||
		p.name ||
		[p.first_name, p.last_name].filter(Boolean).join(" ") ||
		p.email ||
		""
	);
};

// Pasted addresses, keeping names written the way mail apps copy them:
// "Ada Lovelace <ada@example.com>", "\"Lovelace, Ada\" <ada@example.com>"
// (turned into "Ada Lovelace") or plain addresses. Commas inside quotes or
// <...> don't split entries.
const splitEntries = (text: string) => {
	const out: string[] = [];
	let cur = "";
	let quoted = false;
	let angle = false;
	for (const ch of text) {
		if (ch === '"') quoted = !quoted;
		else if (ch === "<") angle = true;
		else if (ch === ">") angle = false;
		if (!quoted && !angle && /[,;\n\t]/.test(ch)) {
			out.push(cur);
			cur = "";
		} else cur += ch;
	}
	out.push(cur);
	return out.map((e) => e.trim()).filter(Boolean);
};

const cleanName = (raw: string) => {
	let name = raw.trim().replace(/^["']|["']$/g, "").trim();
	// "Lovelace, Ada" -> "Ada Lovelace"
	const parts = name.split(",").map((p) => p.trim()).filter(Boolean);
	if (parts.length === 2) name = `${parts[1]} ${parts[0]}`;
	return name.replace(/\s+/g, " ").slice(0, 200);
};

export const parseRecipients = (text: string) => {
	const valid: { email: string; name: string }[] = [];
	const invalid: string[] = [];
	const seen = new Set<string>();
	const push = (email: string, name: string) => {
		if (seen.has(email)) return;
		seen.add(email);
		valid.push({ email, name });
	};
	for (const entry of splitEntries(text)) {
		const named = entry.match(/^(.*?)<([^>]+)>\s*$/);
		if (named) {
			const email = named[2].trim().replace(/^mailto:/i, "").toLowerCase();
			if (EMAIL_RE.test(email)) push(email, cleanName(named[1]));
			else invalid.push(entry);
			continue;
		}
		// Plain addresses (possibly several separated by spaces)
		const found = parseEmails(entry);
		found.valid.forEach((email) => push(email, ""));
		invalid.push(...found.invalid);
	}
	return { valid, invalid };
};

// Name tags used without a fallback, e.g. "Hi {{contact.first_name}}" (which
// reads "Hi ," for someone with no name). {{contact.first_name | there}} is fine.
export type NameTag = "first_name" | "last_name" | "full_name";
const BARE_NAME_TAG = /\{\{\s*contact\.(first_name|last_name|full_name)\s*\}\}/g;

export const bareNameTags = (...texts: string[]): NameTag[] => {
	const found = new Set<NameTag>();
	for (const t of texts) for (const m of t.matchAll(BARE_NAME_TAG)) found.add(m[1] as NameTag);
	return [...found];
};

// Give first_name / full_name tags a fallback; last_name has no sensible one
export const addNameFallbacks = (text: string, fallback = "there") =>
	text.replace(BARE_NAME_TAG, (whole, tag: NameTag) =>
		tag === "last_name" ? whole : `{{contact.${tag} | ${fallback}}}`,
	);

// Minimal CSV reader for the "Upload CSV" option: quoted fields, commas or
// semicolons, CRLF. Matches the backend importer's rules: the email column is
// found by header (email, email_address, e_mail, mail, or any header with
// "email"); names come from name / full_name, or first_name + last_name;
// a file of plain addresses with no header row works too.
const splitCsvLine = (line: string, sep: string) => {
	const out: string[] = [];
	let cur = "";
	let quoted = false;
	for (let i = 0; i < line.length; i++) {
		const ch = line[i];
		if (quoted) {
			if (ch === '"' && line[i + 1] === '"') {
				cur += '"';
				i++;
			} else if (ch === '"') quoted = false;
			else cur += ch;
		} else if (ch === '"') quoted = true;
		else if (ch === sep) {
			out.push(cur.trim());
			cur = "";
		} else cur += ch;
	}
	out.push(cur.trim());
	return out;
};

export const parseRecipientsCsv = (text: string) => {
	const lines = text.replace(/^﻿/, "").split(/\r?\n/).filter((l) => l.trim());
	const recipients: { email: string; name: string }[] = [];
	const invalid: { row: number; value: string }[] = [];
	if (!lines.length) return { recipients, invalid, rows: 0 };

	const sep = (lines[0].match(/;/g)?.length ?? 0) > (lines[0].match(/,/g)?.length ?? 0) ? ";" : ",";
	// "E-mail address" -> "e_mail_address"
	const header = splitCsvLine(lines[0], sep).map((h) => h.toLowerCase().replace(/[\s-]+/g, "_"));
	const emailCol = header.findIndex(
		(h) => h === "mail" || h.includes("email") || h.includes("e_mail"),
	);
	const hasHeader = emailCol !== -1;
	const col = (names: string[]) => header.findIndex((h) => names.includes(h));
	// The API keeps one name per address; it fills first / last / full name
	// tags from it. Phone, company and other columns can't be stored.
	const nameCol = hasHeader
		? col(["name", "full_name", "fullname", "contact_name", "display_name", "customer_name"])
		: -1;
	const firstCol = hasHeader
		? col(["first_name", "firstname", "first", "fname", "given_name", "forename"])
		: -1;
	const lastCol = hasHeader
		? col(["last_name", "lastname", "last", "lname", "surname", "family_name"])
		: -1;

	const seen = new Set<string>();
	lines.slice(hasHeader ? 1 : 0).forEach((line, i) => {
		const cells = splitCsvLine(line, sep);
		const raw = (hasHeader ? cells[emailCol] : cells[0]) ?? "";
		const row = i + (hasHeader ? 2 : 1);
		const { valid } = parseEmails(raw);
		if (valid.length !== 1) {
			if (raw) invalid.push({ row, value: raw });
			return;
		}
		const email = valid[0];
		if (seen.has(email)) return;
		seen.add(email);
		const name =
			(nameCol !== -1 ? cells[nameCol] : "") ||
			[firstCol !== -1 ? cells[firstCol] : "", lastCol !== -1 ? cells[lastCol] : ""]
				.filter(Boolean)
				.join(" ");
		recipients.push({ email, name: name ?? "" });
	});
	return { recipients, invalid, rows: lines.length - (hasHeader ? 1 : 0) };
};
