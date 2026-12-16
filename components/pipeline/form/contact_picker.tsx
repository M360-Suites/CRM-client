"use client";

import { useEffect, useId, useRef, useState } from "react";
import { CircleAlert, LoaderCircle, Plus, Search, X } from "lucide-react";
import { useGetContacts } from "@/hooks/contact/get_contacts";
import { useDebounced } from "@/hooks/bulk_email/use_debounced";

// The contact on the deal form. With an id it is an existing contact (sent
// as contact_id); without one it is a person typed in, sent as `contact`
// for the backend to match by email/phone or create.
export interface PickedContact {
	id?: string;
	name: string;
	email?: string | null;
	phone?: string | null;
}

const fullName = (c: { first_name?: string; last_name?: string }) =>
	[c.first_name, c.last_name].filter(Boolean).join(" ") || "Unnamed contact";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE = /^\+?[\d\s()-]{7,}$/;

function NewContactForm({
	initialName,
	onCreated,
	onCancel,
}: {
	initialName: string;
	onCreated: (c: PickedContact) => void;
	onCancel: () => void;
}) {
	const typed = initialName.trim();
	const [form, setForm] = useState({
		full_name: typed.includes("@") || PHONE.test(typed) ? "" : typed,
		email: typed.includes("@") ? typed : "",
		phone: !typed.includes("@") && PHONE.test(typed) ? typed : "",
	});
	const [error, setError] = useState("");

	// Nothing is saved here: the person goes with the deal, and the backend
	// links an existing contact with that email or phone, or creates one
	const submit = () => {
		const full_name = form.full_name.trim();
		const email = form.email.trim();
		const phone = form.phone.trim();
		if (!full_name && !email && !phone)
			return setError("Add a name, email or phone");
		if (email && !EMAIL.test(email)) return setError("That email doesn't look right");
		if (phone && !PHONE.test(phone)) return setError("That phone number doesn't look right");
		setError("");
		onCreated({
			name: full_name || email || phone,
			email: email || null,
			phone: phone || null,
		});
	};

	const input =
		"min-w-0 rounded-lg border border-[#D9E1E8] bg-white px-3 py-2 text-sm outline-none focus:border-[#00B3A6] disabled:opacity-60";

	return (
		<div className="flex flex-col gap-2 rounded-[10px] border border-[#D9E1E8] bg-[#F7FAFC] p-3">
			<span className="text-xs font-medium text-foreground">New contact</span>
			<input
				aria-label="Full name"
				placeholder="Full name"
				value={form.full_name}
				onChange={(e) => setForm({ ...form, full_name: e.target.value })}
				className={input}
			/>
			<input
				aria-label="Email"
				type="email"
				placeholder="Email (needed for automation emails)"
				value={form.email}
				onChange={(e) => setForm({ ...form, email: e.target.value })}
				className={input}
			/>
			<input
				aria-label="Phone"
				type="tel"
				placeholder="Phone (e.g. +2348012345678)"
				value={form.phone}
				onChange={(e) => setForm({ ...form, phone: e.target.value })}
				className={input}
			/>
			<span className="text-[11px] text-muted-foreground">
				If a contact with this email or phone exists, the deal is linked to them.
			</span>
			{error && <span className="text-xs text-foundation-error-6">{error}</span>}
			<div className="flex justify-end gap-2">
				<button
					type="button"
					onClick={onCancel}
						className="rounded-full px-3 py-1.5 text-xs text-[#334155] hover:bg-white cursor-pointer disabled:opacity-60"
				>
					Cancel
				</button>
				<button
					type="button"
					onClick={submit}
						className="flex items-center gap-1.5 rounded-full bg-[#0091FE] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#0082E6] cursor-pointer disabled:opacity-60"
				>
					Use this contact
				</button>
			</div>
		</div>
	);
}

// Search contacts by name, email or phone, or type in a new person. Used on
// the deal form: automations that email the contact need its email.
export default function ContactPicker({
	value,
	onChange,
}: {
	value: PickedContact | null;
	onChange: (contact: PickedContact | null) => void;
}) {
	const [search, setSearch] = useState("");
	const [open, setOpen] = useState(false);
	const [creating, setCreating] = useState(false);
	const term = useDebounced(search.trim(), 300);
	const { data, isFetching, isError } = useGetContacts({
		search: term || undefined,
		limit: 8,
	});
	const results = data?.data ?? [];
	const boxRef = useRef<HTMLDivElement>(null);
	const listId = useId();

	// Close the list when clicking elsewhere
	useEffect(() => {
		if (!open) return;
		const onDown = (e: PointerEvent) => {
			if (!boxRef.current?.contains(e.target as Node)) setOpen(false);
		};
		document.addEventListener("pointerdown", onDown);
		return () => document.removeEventListener("pointerdown", onDown);
	}, [open]);

	const pick = (c: PickedContact) => {
		onChange(c);
		setSearch("");
		setOpen(false);
		setCreating(false);
	};

	const noEmail = value && !value.email;

	return (
		<div className="relative w-full flex flex-col gap-2 font-inter">
			<label className="text-foreground font-regular text-sm/[110%] max-md:text-xs">
				Contact (optional)
			</label>

			{value ? (
				<div className="flex items-center justify-between gap-3 rounded-[10px] border border-[#D9E1E8] bg-[#F2F7FB] px-3 py-2.5">
					<div className="flex min-w-0 flex-col">
						<span className="flex items-center gap-2 min-w-0">
							<span className="truncate text-sm text-foreground">{value.name}</span>
							{!value.id && (
								<span className="shrink-0 rounded-full bg-[#E0F2FE] px-2 py-0.5 text-[10px] font-medium text-[#0369A1]">
									New
								</span>
							)}
						</span>
						<span
							className={`truncate text-xs ${noEmail ? "text-[#B45309]" : "text-muted-foreground"}`}
						>
							{[value.email || "No email", value.phone].filter(Boolean).join(" · ")}
						</span>
					</div>
					<button
						type="button"
						aria-label="Remove contact"
						onClick={() => onChange(null)}
						className="rounded-full p-1 text-[#64748B] hover:bg-white cursor-pointer"
					>
						<X size={16} />
					</button>
				</div>
			) : creating ? (
				<NewContactForm
					initialName={search}
					onCreated={pick}
					onCancel={() => setCreating(false)}
				/>
			) : (
				<div ref={boxRef} className="relative">
					<div className="flex items-center gap-2 rounded-[10px] border border-[#D9E1E8] bg-[#F2F7FB] px-3 focus-within:border-[#00B3A6]">
						<Search size={16} className="shrink-0 text-[#64748B]" />
						<input
							type="text"
							role="combobox"
							aria-expanded={open}
							aria-controls={listId}
							aria-label="Search contacts"
							placeholder="Search by name, email or phone"
							value={search}
							onFocus={() => setOpen(true)}
							onChange={(e) => {
								setSearch(e.target.value);
								setOpen(true);
							}}
							onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
							className="flex-1 min-w-0 bg-transparent py-3 text-sm outline-none placeholder:text-foundation-gray-4"
						/>
						{isFetching && (
							<LoaderCircle size={14} className="animate-spin text-[#94A3B8]" />
						)}
					</div>

					{open && (
						<div
							id={listId}
							role="listbox"
							className="absolute z-20 mt-1 max-h-64 w-full overflow-y-auto rounded-[10px] border border-[#D9E1E8] bg-white p-1 shadow-lg"
						>
							{results.map((c) => (
								<button
									key={c._id}
									type="button"
									role="option"
									aria-selected={false}
									onClick={() =>
										pick({
											id: c._id,
											name: fullName(c),
											email: c.email || null,
											phone: c.phone || null,
										})
									}
									className="flex w-full items-center justify-between gap-3 rounded-md px-2.5 py-2 text-left hover:bg-[#F2F7FB] cursor-pointer"
								>
									<span className="flex min-w-0 flex-col">
										<span className="truncate text-sm text-foreground">{fullName(c)}</span>
										<span className="truncate text-xs text-muted-foreground">
											{c.email || c.phone || ""}
										</span>
									</span>
									{!c.email && (
										<span className="shrink-0 rounded-full bg-[#FFFBEB] px-2 py-0.5 text-[10px] font-medium text-[#B45309]">
											No email
										</span>
									)}
								</button>
							))}
							{!isFetching && results.length === 0 && (
								<p className="px-2.5 py-2 text-xs text-muted-foreground">
									{isError
										? "Couldn't load contacts"
										: term
											? "No contacts match"
											: "No contacts yet"}
								</p>
							)}
							<button
								type="button"
								onClick={() => {
									setCreating(true);
									setOpen(false);
								}}
								className="mt-1 flex w-full items-center gap-2 rounded-md border-t border-[#E2E8F0] px-2.5 py-2 text-left text-sm text-[#0091FE] hover:bg-[#F0F7FF] cursor-pointer"
							>
								<Plus size={14} />
								New contact{term ? ` "${term}"` : ""}
							</button>
						</div>
					)}
				</div>
			)}

			{/* Nothing picked: a plain note on what the contact is for */}
			{!value && !creating && (
				<span className="text-xs text-muted-foreground">
					The person this deal is with. Automated emails for the deal are sent
					to them.
				</span>
			)}
			{/* Picked, but there's no address to email */}
			{noEmail && (
				<span className="flex items-start gap-1.5 text-xs text-[#92400E]">
					<CircleAlert size={13} className="mt-px shrink-0" />
					{value.name} has no email, so they won&apos;t get automated emails
					about this deal.
				</span>
			)}
		</div>
	);
}
