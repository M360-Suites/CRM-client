"use client";

/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useId, useRef, useState } from "react";
import { CircleAlert, LoaderCircle, Plus, Search, X } from "lucide-react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { useGetContacts } from "@/hooks/contact/get_contacts";
import { useDebounced } from "@/hooks/bulk_email/use_debounced";
import { apiClient } from "@/services/apiclient";

// What the form needs to show and hint about the chosen contact
export interface PickedContact {
	id: string;
	name: string;
	email?: string | null;
}

const fullName = (c: { first_name?: string; last_name?: string }) =>
	[c.first_name, c.last_name].filter(Boolean).join(" ") || "Unnamed contact";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// The created contact may come back bare or wrapped as { contact }
const createContact = async (body: {
	first_name: string;
	last_name: string;
	email?: string;
}): Promise<PickedContact> => {
	const res = await apiClient.post<any>("/contacts", body);
	if (!res.status) throw new Error(res.message || "Couldn't create the contact");
	const c = res.data?.contact ?? res.data;
	const id = c?._id ?? c?.id;
	if (!id) throw new Error("The server response was missing the contact's id");
	return { id: String(id), name: fullName(c ?? body), email: c?.email ?? body.email };
};

function NewContactForm({
	initialName,
	onCreated,
	onCancel,
}: {
	initialName: string;
	onCreated: (c: PickedContact) => void;
	onCancel: () => void;
}) {
	const queryClient = useQueryClient();
	const [first, ...rest] = initialName.trim().split(/\s+/);
	const [form, setForm] = useState({
		first_name: initialName.includes("@") ? "" : (first ?? ""),
		last_name: initialName.includes("@") ? "" : rest.join(" "),
		email: initialName.includes("@") ? initialName.trim() : "",
	});
	const [saving, setSaving] = useState(false);
	const [error, setError] = useState("");

	const submit = async () => {
		const first_name = form.first_name.trim();
		const last_name = form.last_name.trim();
		const email = form.email.trim();
		if (!first_name || !last_name) return setError("First and last name are required");
		if (email && !EMAIL.test(email)) return setError("That email doesn't look right");
		setError("");
		setSaving(true);
		try {
			const created = await createContact({
				first_name,
				last_name,
				...(email ? { email } : {}),
			});
			queryClient.invalidateQueries({ queryKey: ["contacts"] });
			toast.success("Contact created");
			onCreated(created);
		} catch (e) {
			setError(e instanceof Error ? e.message : "Couldn't create the contact");
		} finally {
			setSaving(false);
		}
	};

	const input =
		"min-w-0 rounded-lg border border-[#D9E1E8] bg-white px-3 py-2 text-sm outline-none focus:border-[#00B3A6] disabled:opacity-60";

	return (
		<div className="flex flex-col gap-2 rounded-[10px] border border-[#D9E1E8] bg-[#F7FAFC] p-3">
			<span className="text-xs font-medium text-foreground">New contact</span>
			<div className="grid grid-cols-2 gap-2">
				<input
					aria-label="First name"
					placeholder="First name"
					value={form.first_name}
					disabled={saving}
					onChange={(e) => setForm({ ...form, first_name: e.target.value })}
					className={input}
				/>
				<input
					aria-label="Last name"
					placeholder="Last name"
					value={form.last_name}
					disabled={saving}
					onChange={(e) => setForm({ ...form, last_name: e.target.value })}
					className={input}
				/>
			</div>
			<input
				aria-label="Email"
				type="email"
				placeholder="Email (needed for automation emails)"
				value={form.email}
				disabled={saving}
				onChange={(e) => setForm({ ...form, email: e.target.value })}
				className={input}
			/>
			{error && <span className="text-xs text-foundation-error-6">{error}</span>}
			<div className="flex justify-end gap-2">
				<button
					type="button"
					onClick={onCancel}
					disabled={saving}
					className="rounded-full px-3 py-1.5 text-xs text-[#334155] hover:bg-white cursor-pointer disabled:opacity-60"
				>
					Cancel
				</button>
				<button
					type="button"
					onClick={submit}
					disabled={saving}
					className="flex items-center gap-1.5 rounded-full bg-[#0091FE] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#0082E6] cursor-pointer disabled:opacity-60"
				>
					{saving && <LoaderCircle size={12} className="animate-spin" />}
					Create and select
				</button>
			</div>
		</div>
	);
}

// Search contacts by name, email or phone, or create one inline. Used on
// new deals: automations that email the contact need it set at creation.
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
						<span className="truncate text-sm text-foreground">{value.name}</span>
						<span
							className={`truncate text-xs ${noEmail ? "text-[#B45309]" : "text-muted-foreground"}`}
						>
							{value.email || "No email"}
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
										pick({ id: c._id, name: fullName(c), email: c.email || null })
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

			{(!value || noEmail) && !creating && (
				<span className="flex items-start gap-1.5 text-xs text-[#92400E]">
					<CircleAlert size={13} className="mt-px shrink-0" />
					Automations that email the contact won&apos;t send for this deal.
				</span>
			)}
		</div>
	);
}
