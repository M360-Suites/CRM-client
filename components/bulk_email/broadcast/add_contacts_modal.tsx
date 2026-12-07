"use client";

import { useMemo, useRef, useState } from "react";
import { AtSign, Flame, Search, Snowflake, Sun, Upload, Users, X } from "lucide-react";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogTitle,
} from "@/components/ui/dialog";
import { useGetAllContacts } from "@/hooks/contact/get_all_contacts";
import { useDebounced } from "@/hooks/bulk_email/use_debounced";
import { BroadcastAudience, ContactTemperature } from "@/types/bulk_email";
import { Contact } from "@/types/contact";
import {
	TEMPERATURE_STYLES,
	isAllContacts,
	externalList,
	parseRecipients,
	parseRecipientsCsv,
} from "../data";
import { Bone } from "../skeletons";

const PAGE = 50;
// The API's limit for audience.external_recipients
const MAX_EMAILS = 10000;

type Person = { email: string; name: string };

const FILTERS: {
	label: string;
	value: ContactTemperature | "all";
	icon: React.ElementType;
}[] = [
	{ label: "All contacts", value: "all", icon: Users },
	{ label: "Hot", value: "hot", icon: Flame },
	{ label: "Warm", value: "warm", icon: Sun },
	{ label: "Cold", value: "cold", icon: Snowflake },
];

const fullName = (c: Contact) =>
	[c.first_name, c.last_name].filter(Boolean).join(" ") || c.email || "Unnamed";

// The backend skips contacts without an email, so they can't be picked
const canEmail = (c: Contact) => !!c.email?.trim();

const temperatureOf = (c: Contact) =>
	(c.temperature?.toLowerCase() ?? "") as ContactTemperature | "";

interface Props {
	audience: BroadcastAudience;
	onDone: (audience: BroadcastAudience) => void;
	onClose: () => void;
}

function AddContactsWindow({ audience, onDone, onClose }: Props) {
	const { data: contacts, isLoading, isError } = useGetAllContacts();
	// "All contacts" is its own state so it keeps covering contacts added later
	const [all, setAll] = useState(isAllContacts(audience));
	const [ids, setIds] = useState(() => new Set(audience.contact_ids ?? []));
	// Older broadcasts were saved with a temperature group ("Hot contacts")
	// instead of a list. Start those ticked with the matching contacts.
	const legacyTemps = !audience.contact_ids?.length ? (audience.temperature ?? []) : [];
	const [seeded, setSeeded] = useState(legacyTemps.length === 0);
	const [filter, setFilter] = useState<ContactTemperature | "all">("all");
	const [search, setSearch] = useState("");
	const [shown, setShown] = useState(PAGE);
	const [view, setView] = useState<"contacts" | "emails">("contacts");
	// Addresses outside the CRM (audience.external_recipients)
	const [emails, setEmails] = useState<Person[]>(() => externalList(audience));
	const term = useDebounced(search.trim().toLowerCase(), 200);

	const emailable = useMemo(() => (contacts ?? []).filter(canEmail), [contacts]);
	const emailableIds = useMemo(() => new Set(emailable.map((c) => c._id)), [emailable]);

	if (!seeded && contacts) {
		const temps = new Set<string>(legacyTemps);
		setSeeded(true);
		setIds(new Set(emailable.filter((c) => temps.has(temperatureOf(c))).map((c) => c._id)));
	}

	// Saved picks can point at contacts that were deleted or lost their email;
	// those can't be sent to, so they don't count and are dropped on Done
	const validIds = useMemo(
		() => (contacts ? Array.from(ids).filter((id) => emailableIds.has(id)) : Array.from(ids)),
		[contacts, ids, emailableIds],
	);

	const matches = useMemo(
		() =>
			(contacts ?? []).filter((c) => {
				if (filter !== "all" && temperatureOf(c) !== filter) return false;
				if (!term) return true;
				return [fullName(c), c.email, c.company_id?.name, c.role_title]
					.filter(Boolean)
					.some((v) => v!.toLowerCase().includes(term));
			}),
		[contacts, filter, term],
	);

	const narrowed = filter !== "all" || !!term;
	const isChecked = (c: Contact) => canEmail(c) && (all || ids.has(c._id));
	const shownEmailable = matches.filter(canEmail);
	const selectAllChecked = narrowed
		? shownEmailable.length > 0 && shownEmailable.every(isChecked)
		: all;
	const selectedCount = all ? emailable.length : validIds.length;
	const canFinish = all || selectedCount > 0 || emails.length > 0;

	// Ticking everyone one by one is the same as "all contacts"
	const commit = (next: Set<string>) => {
		if (emailable.length > 0 && emailable.every((c) => next.has(c._id))) {
			setAll(true);
			setIds(new Set());
		} else {
			setIds(next);
		}
	};

	// Leaving "all" mode turns it into an explicit list of everyone
	const expandAll = () => {
		const everyone = new Set(emailable.map((c) => c._id));
		setAll(false);
		return everyone;
	};

	const toggle = (c: Contact) => {
		if (!canEmail(c)) return;
		const next = all ? expandAll() : new Set(ids);
		if (next.has(c._id)) next.delete(c._id);
		else next.add(c._id);
		commit(next);
	};

	const toggleSelectAll = () => {
		if (!narrowed) {
			// No filter or search: this is the "send to all contacts" switch
			if (all) {
				setAll(false);
				setIds(new Set());
			} else {
				setAll(true);
			}
			return;
		}
		// Filter/search active: tick or untick everyone currently shown
		const next = all ? expandAll() : new Set(ids);
		shownEmailable.forEach((c) => (selectAllChecked ? next.delete(c._id) : next.add(c._id)));
		commit(next);
	};

	// Clicking a group in the sidebar picks exactly that group: "All contacts"
	// selects everyone, a temperature selects only its contacts (and clears
	// the rest). Ticking boxes afterwards still fine-tunes the pick.
	const selectGroup = (value: ContactTemperature | "all") => {
		setFilter(value);
		setSearch("");
		setShown(PAGE);
		setView("contacts");
		if (value === "all") {
			setAll(true);
			setIds(new Set());
			return;
		}
		setAll(false);
		setIds(new Set(emailable.filter((c) => temperatureOf(c) === value).map((c) => c._id)));
	};

	const done = () => {
		if (!canFinish) return;
		const base: BroadcastAudience = all ? { all: true } : { contact_ids: validIds };
		onDone(
			emails.length
				? {
						// Only pasted addresses: an explicit empty pick, never "everyone"
						...(base.all || base.contact_ids?.length ? base : { contact_ids: [] }),
						external_recipients: emails.map((p) =>
							p.name ? { email: p.email, name: p.name } : p.email,
						),
					}
				: base,
		);
	};

	const counts = useMemo(() => {
		const c: Record<string, number> = { all: (contacts ?? []).length };
		for (const x of contacts ?? []) {
			const t = temperatureOf(x);
			if (t) c[t] = (c[t] ?? 0) + 1;
		}
		return c;
	}, [contacts]);

	const filterLabel = FILTERS.find((f) => f.value === filter)?.label;
	const showing = narrowed
		? ` · showing ${matches.length} ${term ? "matching" : filterLabel}`
		: "";
	const summary = [
		all
			? `All ${emailable.length} contacts${showing}`
			: selectedCount
				? `${selectedCount} ${selectedCount === 1 ? "contact" : "contacts"}`
				: null,
		emails.length ? `${emails.length} other ${emails.length === 1 ? "email" : "emails"}` : null,
	]
		.filter(Boolean)
		.join(" + ");

	return (
		<Dialog open onOpenChange={(o) => !o && onClose()}>
			<DialogContent
				showCloseButton={false}
				className="sm:max-w-[1100px] w-[calc(100%-2rem)] h-[min(760px,calc(100vh-4rem))] p-0 gap-0 flex flex-col overflow-hidden rounded-none ring-0"
			>
				<div className="flex items-center justify-between border-b border-[#E2E8F0] px-6 py-4">
					<div className="flex flex-col">
						<DialogTitle className="text-lg font-semibold text-[#0F172A]">
							Add recipients
						</DialogTitle>
						<DialogDescription className="text-xs text-[#64748B]">
							Pick contacts from your CRM, or add email addresses of people who
							aren&apos;t in it.
						</DialogDescription>
					</div>
					<button
						type="button"
						aria-label="Close"
						onClick={onClose}
						className="p-1 rounded hover:bg-gray-100 cursor-pointer"
					>
						<X size={20} color="#0F172A" />
					</button>
				</div>

				<div className="flex max-md:flex-col flex-1 min-h-0 gap-6 pl-6 pr-1.5 pt-5">
					<div className="md:w-60 shrink-0 flex flex-col gap-5">
						<div className="flex items-center gap-2 rounded-full border border-[#D9E1E8] bg-[#F2F7FB] px-4 py-2">
							<Search size={16} color="#3A2418" />
							<input
								value={search}
								onChange={(e) => {
									setSearch(e.target.value);
									setShown(PAGE);
									setView("contacts");
								}}
								placeholder="Search contacts"
								className="flex-1 min-w-0 bg-transparent text-sm outline-none placeholder:text-[#64748B]"
							/>
						</div>
						<div className="flex flex-col gap-2 max-md:flex-row max-md:flex-wrap">
							<span className="px-3 text-[11px] font-medium uppercase tracking-wider text-[#94A3B8] max-md:hidden">
								Contacts
							</span>
							{FILTERS.map((f) => (
								<button
									key={f.value}
									type="button"
									onClick={() => selectGroup(f.value)}
									className={`flex items-center gap-2.5 rounded-md px-3 py-2 text-left text-sm cursor-pointer ${
										view === "contacts" && filter === f.value
											? "bg-[#E6F2FF] text-[#0076D6]"
											: "text-[#334155] hover:bg-gray-50"
									}`}
								>
									<f.icon size={16} className="shrink-0" />
									<span className="flex-1 truncate">{f.label}</span>
									<span className="text-xs text-[#94A3B8]">{counts[f.value] ?? 0}</span>
								</button>
							))}
							<span className="mt-3 px-3 text-[11px] font-medium uppercase tracking-wider text-[#94A3B8] max-md:hidden">
								Not in your CRM
							</span>
							<button
									type="button"
									onClick={() => setView("emails")}
									className={`flex items-center gap-2.5 rounded-md px-3 py-2 text-left text-sm cursor-pointer ${
										view === "emails"
											? "bg-[#E6F2FF] text-[#0076D6]"
											: "text-[#334155] hover:bg-gray-50"
									}`}
								>
									<AtSign size={16} className="shrink-0" />
									<span className="flex-1 truncate">Other emails</span>
									<span className="text-xs text-[#94A3B8]">{emails.length}</span>
								</button>
						</div>
					</div>

					<div className="flex-1 min-w-0 min-h-0 overflow-y-auto pb-6 pr-4">
						{view === "emails" ? (
							<PastedEmails emails={emails} setEmails={setEmails} contacts={contacts} />
						) : (
							<>
								<label className="sticky top-0 z-10 flex items-center gap-3 border-b border-[#E2E8F0] bg-white px-4 py-2.5 text-xs text-[#334155] cursor-pointer">
									<input
										type="checkbox"
										checked={selectAllChecked}
										onChange={toggleSelectAll}
										disabled={!contacts?.length}
										className="h-4 w-4 accent-[#0091FE] cursor-pointer"
									/>
									{narrowed ? "Select all shown" : "Select all contacts"}
									{!narrowed && all && (
										<span className="text-[#64748B]">
											· includes contacts added later
										</span>
									)}
								</label>
								{isLoading ? (
									<div className="flex flex-col">
										{Array.from({ length: 8 }, (_, i) => (
											<div
												key={i}
												className="grid grid-cols-[32px_1.2fr_1fr_1.4fr_72px] items-center gap-4 border-b border-[#F1F5F9] px-4 py-3.5 max-md:grid-cols-[32px_1fr_72px]"
											>
												<Bone className="h-4 w-4 rounded-sm" />
												<Bone className="h-3.5 w-3/4" />
												<Bone className="h-3.5 w-1/2 max-md:hidden" />
												<Bone className="h-3.5 w-2/3 max-md:hidden" />
												<Bone className="h-6 w-14 rounded-full" />
											</div>
										))}
									</div>
								) : isError ? (
									<p className="py-20 text-center text-sm text-[#DC2626]">
										Couldn&apos;t load your contacts. Try again shortly.
									</p>
								) : matches.length === 0 ? (
									<p className="py-20 text-center text-sm text-[#64748B]">
										{contacts?.length
											? "No contacts match your search"
											: "You don't have any contacts yet"}
									</p>
								) : (
									<div className="flex flex-col">
										{matches.slice(0, shown).map((c) => {
											const temp = temperatureOf(c);
											const disabled = !canEmail(c);
											return (
												<label
													key={c._id}
													className={`grid grid-cols-[32px_1.2fr_1fr_1.4fr_72px] items-center gap-4 border-b border-[#F1F5F9] px-4 py-3 text-sm text-[#334155] max-md:grid-cols-[32px_1fr_72px] ${
														disabled
															? "opacity-60 cursor-not-allowed"
															: "cursor-pointer hover:bg-[#F7FAFC]"
													}`}
												>
													<input
														type="checkbox"
														checked={isChecked(c)}
														disabled={disabled}
														onChange={() => toggle(c)}
														className="h-4 w-4 accent-[#0091FE] cursor-pointer disabled:cursor-not-allowed"
													/>
													<span className="flex min-w-0 flex-col">
														<span className="truncate font-medium text-[#0F172A]">
															{fullName(c)}
														</span>
														{c.role_title && (
															<span className="truncate text-xs text-[#64748B]">
																{c.role_title}
															</span>
														)}
													</span>
													<span className="truncate text-[#64748B] max-md:hidden">
														{c.company_id?.name || "—"}
													</span>
													<span className="truncate max-md:hidden">
														{disabled ? (
															<span className="italic text-[#94A3B8]">No email</span>
														) : (
															c.email
														)}
													</span>
													<span className="flex justify-end">
														{temp && TEMPERATURE_STYLES[temp] && (
															<span
																className={`rounded-full px-2.5 py-1 text-xs capitalize ${TEMPERATURE_STYLES[temp]}`}
															>
																{temp}
															</span>
														)}
													</span>
												</label>
											);
										})}
									</div>
								)}
								{matches.length > shown && (
									<div className="flex justify-center pt-4">
										<button
											type="button"
											onClick={() => setShown((n) => n + PAGE)}
											className="rounded-full border border-[#D9E1E8] bg-white px-5 py-2 text-xs text-[#334155] hover:bg-gray-50 cursor-pointer"
										>
											Show more ({matches.length - shown} left)
										</button>
									</div>
								)}
							</>
						)}
					</div>
				</div>

				<div className="flex items-center justify-between gap-3 border-t border-[#E2E8F0] px-6 py-3">
					<span className="text-sm text-[#334155] truncate">
						{summary || (
							<span className="text-[#94A3B8]">Nobody selected yet</span>
						)}
					</span>
					<div className="flex items-center gap-2 shrink-0">
						<button
							type="button"
							onClick={onClose}
							className="h-9 rounded-full border border-[#D9E1E8] px-5 text-sm text-[#334155] hover:bg-gray-50 cursor-pointer"
						>
							Cancel
						</button>
						<button
							type="button"
							onClick={done}
							disabled={!canFinish}
							title={canFinish ? undefined : "Pick a contact or add an email"}
							className="h-9 rounded-full bg-[#0091FE] px-6 text-sm font-medium text-white hover:bg-[#0082E6] cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
						>
							Done
						</button>
					</div>
				</div>
			</DialogContent>
		</Dialog>
	);
}

// "Other emails": paste addresses separated by commas (or new lines) or
// upload a CSV; they're checked, deduplicated and shown as removable chips.
// Nothing is saved until Done.
function PastedEmails({
	emails,
	setEmails,
	contacts,
}: {
	emails: Person[];
	setEmails: (emails: Person[]) => void;
	contacts?: Contact[];
}) {
	const [text, setText] = useState("");
	const [rejected, setRejected] = useState<string[]>([]);
	const [note, setNote] = useState("");
	const fileRef = useRef<HTMLInputElement>(null);
	const known = useMemo(
		() => new Set((contacts ?? []).map((c) => c.email?.trim().toLowerCase()).filter(Boolean)),
		[contacts],
	);
	const inCrm = emails.filter((e) => known.has(e.email));

	// Add new people within the 10,000 cap. An address already listed without
	// a name picks up the name if the new entry has one.
	const merge = (incoming: Person[]) => {
		const byEmail = new Map(incoming.map((p) => [p.email, p.name]));
		const updated = emails.map((e) =>
			!e.name && byEmail.get(e.email) ? { ...e, name: byEmail.get(e.email)! } : e,
		);
		const have = new Set(emails.map((e) => e.email));
		const fresh = incoming.filter((p) => !have.has(p.email));
		const room = Math.max(0, MAX_EMAILS - emails.length);
		setEmails([...updated, ...fresh.slice(0, room)]);
		return { added: Math.min(fresh.length, room), over: Math.max(0, fresh.length - room), dupes: incoming.length - fresh.length };
	};

	const add = (input = text) => {
		const { valid, invalid } = parseRecipients(input);
		const { added, over } = merge(valid);
		setRejected([...invalid, ...(over ? [`${over} over the ${MAX_EMAILS.toLocaleString()} limit`] : [])]);
		setNote(added ? `${added} added` : "");
		setText("");
	};

	const importCsv = async (file: File) => {
		if (file.size > 5 * 1024 * 1024) {
			setRejected([`${file.name} is over 5 MB`]);
			return;
		}
		const { recipients, invalid, rows } = parseRecipientsCsv(await file.text());
		const { added, over, dupes } = merge(recipients);
		setRejected([
			...invalid.slice(0, 20).map((r) => `row ${r.row}: ${r.value}`),
			...(invalid.length > 20 ? [`and ${invalid.length - 20} more rows`] : []),
			...(over ? [`${over} over the ${MAX_EMAILS.toLocaleString()} limit`] : []),
		]);
		setNote(
			`${file.name}: ${added} added from ${rows} ${rows === 1 ? "row" : "rows"}` +
				(dupes ? `, ${dupes} already on the list` : ""),
		);
	};

	return (
		<div className="flex flex-col gap-4 pt-1">
			<div className="flex flex-col gap-1">
				<span className="text-sm font-medium text-[#0F172A]">
					Send to people who aren&apos;t in your CRM
				</span>
				<span className="text-xs text-[#64748B]">
					Paste addresses separated by commas (add names like Ada Lovelace
					&lt;ada@example.com&gt;), or upload a CSV with an email column and a
					name or first name column. Names fill {"{{contact.first_name}}"}. They get this email along with any
					contacts you picked, aren&apos;t added to your contacts, and get
					their own unsubscribe link.
				</span>
			</div>
			<div className="flex flex-col gap-2 rounded-lg border border-[#D9E1E8] bg-[#F7FAFC] p-3 focus-within:border-[#0091FE] focus-within:bg-white">
				<textarea
					autoFocus
					value={text}
					onChange={(e) => setText(e.target.value)}
					onKeyDown={(e) => {
						if (e.key === "Enter" && !e.shiftKey) {
							e.preventDefault();
							add();
						}
					}}
					onPaste={(e) => {
						// Pasting a list adds it straight away
						const pasted = e.clipboardData.getData("text");
						if (/[,;\n]/.test(pasted)) {
							e.preventDefault();
							add(`${text},${pasted}`);
						}
					}}
					rows={4}
					placeholder={'Ada Lovelace <ada@example.com>, tunde@company.co, "Eze, Sam" <sam@studio.io>'}
					className="w-full resize-none bg-transparent text-sm text-[#0F172A] outline-none placeholder:text-[#94A3B8]"
				/>
				<div className="flex items-center justify-between gap-3">
					<span className="text-[11px] text-[#94A3B8]">
						Press Enter to add · up to {MAX_EMAILS.toLocaleString()} addresses
					</span>
					<div className="flex items-center gap-2">
						<input
							ref={fileRef}
							type="file"
							accept=".csv,text/csv,text/plain"
							className="hidden"
							onChange={(e) => {
								const file = e.target.files?.[0];
								if (file) importCsv(file);
								e.target.value = "";
							}}
						/>
						<button
							type="button"
							onClick={() => fileRef.current?.click()}
							className="flex items-center gap-1.5 h-8 rounded-full border border-[#D9E1E8] bg-white px-3 text-xs text-[#334155] hover:bg-gray-50 cursor-pointer"
						>
							<Upload size={13} />
							Upload CSV
						</button>
						<button
							type="button"
							onClick={() => add()}
							disabled={!text.trim()}
							className="h-8 rounded-full bg-[#0091FE] px-4 text-xs font-medium text-white hover:bg-[#0082E6] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
						>
							Add emails
						</button>
					</div>
				</div>
			</div>

			{note && <p className="text-xs text-[#047857]">{note}</p>}

			{rejected.length > 0 && (
				<p className="rounded-md bg-[#FEF2F2] px-3 py-2 text-xs text-[#B91C1C]">
					Not added, these don&apos;t look like email addresses:{" "}
					<span className="font-medium">{rejected.join(", ")}</span>
				</p>
			)}

			{emails.length > 0 && (
				<div className="flex flex-col gap-2">
					<div className="flex items-center justify-between">
						<span className="text-xs font-medium text-[#334155]">
							{emails.length.toLocaleString()} {emails.length === 1 ? "address" : "addresses"} added
						</span>
						<button
							type="button"
							onClick={() => {
								setEmails([]);
								setRejected([]);
								setNote("");
							}}
							className="text-xs text-[#64748B] hover:text-[#DC2626] cursor-pointer"
						>
							Clear all
						</button>
					</div>
					<div className="flex flex-wrap gap-1.5">
						{emails.slice(0, 300).map((p) => (
							<span
								key={p.email}
								title={p.name || undefined}
								className="flex items-center gap-1 rounded-full bg-[#E6F2FF] py-1 pl-3 pr-1 text-xs text-[#0F172A]"
							>
								{p.name ? (
									<span>
										<span className="font-medium">{p.name}</span>{" "}
										<span className="text-[#64748B]">{p.email}</span>
									</span>
								) : (
									p.email
								)}
								<button
									type="button"
									aria-label={`Remove ${p.email}`}
									onClick={() => setEmails(emails.filter((x) => x.email !== p.email))}
									className="rounded-full p-0.5 text-[#64748B] hover:bg-white hover:text-[#DC2626] cursor-pointer"
								>
									<X size={12} />
								</button>
							</span>
						))}
						{emails.length > 300 && (
							<span className="px-2 py-1 text-xs text-[#64748B]">
								and {(emails.length - 300).toLocaleString()} more
							</span>
						)}
					</div>
					{emails.some((p) => !p.name && !known.has(p.email)) && (
						<p className="text-[11px] text-[#B45309]">
							{emails.filter((p) => !p.name && !known.has(p.email)).length} without a
							name, so {"{{contact.first_name}}"} will be empty for them. Add names
							(Name &lt;email&gt;) or use a fallback like{" "}
							{"{{contact.first_name | there}}"}.
						</p>
					)}
					{inCrm.length > 0 && (
						<p className="text-[11px] text-[#64748B]">
							{inCrm.length === 1 ? "One of these is" : `${inCrm.length} of these are`}{" "}
							already a contact, so they&apos;re sent as that contact (their name
							and unsubscribe settings apply) and only get it once.
						</p>
					)}
				</div>
			)}
		</div>
	);
}

// Mounted only while open, so Cancel always throws away unsaved picks
export default function AddContactsModal({ open, ...props }: Props & { open: boolean }) {
	if (!open) return null;
	return <AddContactsWindow {...props} />;
}
