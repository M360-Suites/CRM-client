"use client";

import { useMemo, useState } from "react";
import { UserPlus, Users, X } from "lucide-react";
import { useAudiencePreview } from "@/hooks/bulk_email/broadcasts";
import { useGetAllContacts } from "@/hooks/contact/get_all_contacts";
import { BroadcastAudience } from "@/types/bulk_email";
import { externalList, isAllContacts } from "../data";
import AddContactsModal from "./add_contacts_modal";
import { Bone } from "../skeletons";

const MAX_CHIPS = 8;

// Who the broadcast goes to (AUDIENCE section of the send panel): all contacts
// or a picked list, set in the Add Contacts modal, with a live count from the
// backend. The modal is controlled so the preview header's "Change" opens it too.
export default function RecipientsCard({
	audience,
	onChange,
	open,
	setOpen,
}: {
	audience: BroadcastAudience;
	onChange: (audience: BroadcastAudience) => void;
	open: boolean;
	setOpen: (open: boolean) => void;
}) {
	const { data: contacts } = useGetAllContacts();
	const reach = useAudiencePreview(audience);
	const all = isAllContacts(audience);
	// "+N more" opens the full list of picked contacts right here
	const [expanded, setExpanded] = useState(false);
	const picked = useMemo(() => audience.contact_ids ?? [], [audience.contact_ids]);

	const names = useMemo(() => {
		const byId = new Map((contacts ?? []).map((c) => [c._id, c]));
		return picked.flatMap((id) => {
			const c = byId.get(id);
			// Once contacts load, hide picks that were deleted since; the backend skips them
			if (contacts && !c) return [];
			// Chips show the address the email goes to; the name is on hover
			const name = c ? [c.first_name, c.last_name].filter(Boolean).join(" ") : "";
			const label = c ? c.email?.trim() || name || "No email" : "Loading…";
			return [{ id, name: label, title: name || undefined, external: false }];
		});
	}, [contacts, picked]);

	// Pasted addresses outside the CRM, shown after the contacts
	const external = useMemo(() => externalList(audience), [audience]);
	const chips = useMemo(
		() => [
			...(all ? [] : names),
			...external.map((p) => ({
				id: `ext:${p.email}`,
				name: p.email,
				title: p.name ? `${p.name} · not in your CRM` : "Not in your CRM",
				external: true,
			})),
		],
		[all, names, external],
	);

	// Keep the rest of the audience when one chip is removed
	const remove = (chip: { id: string; external: boolean }) => {
		if (chip.external) {
			const email = chip.id.slice(4);
			const rest = (audience.external_recipients ?? []).filter(
				(r) => (typeof r === "string" ? r : r.email) !== email,
			);
			onChange({ ...audience, external_recipients: rest });
		} else {
			onChange({ ...audience, contact_ids: picked.filter((x) => x !== chip.id) });
		}
	};
	const hasAnyone = all || picked.length > 0 || external.length > 0;

	return (
		<div className="flex flex-col gap-3 border-b border-[#F1F5F9] px-4 py-5">
			<div className="flex items-center justify-between gap-3">
				<span className="text-xs font-semibold tracking-wider text-[#334155]">AUDIENCE</span>
				<button
					type="button"
					onClick={() => setOpen(true)}
					className="flex items-center gap-1.5 rounded-full bg-[#E6F2FF] px-3 py-1 text-xs text-[#0091FE] hover:bg-[#D5E9FF] cursor-pointer"
				>
					<UserPlus size={14} />
					{hasAnyone ? "Edit" : "Add recipients"}
				</button>
			</div>

			{all && (
				<span className="flex items-center gap-2 text-sm text-[#0F172A]">
					<Users size={16} color="#0091FE" />
					All contacts
					{external.length > 0 && (
						<span className="text-xs text-[#64748B]">
							+ {external.length} other {external.length === 1 ? "email" : "emails"}
						</span>
					)}
				</span>
			)}
			{!hasAnyone ? (
				<span className="text-sm text-[#B45309]">No one yet. Add who should get this email.</span>
			) : chips.length === 0 ? null : (
				<div className="flex flex-wrap gap-1.5">
					{(expanded ? chips : chips.slice(0, MAX_CHIPS)).map((c) => (
						<span
							key={c.id}
							title={c.title}
							className={`flex items-center gap-1 rounded-full py-1 pl-2.5 pr-1 text-xs ${
								c.external ? "bg-[#E6F2FF] text-[#0F3D6E]" : "bg-[#F1F5F9] text-[#334155]"
							}`}
						>
							{c.name}
							<button
								type="button"
								aria-label={`Remove ${c.name}`}
								onClick={() => remove(c)}
								className="rounded-full p-0.5 text-[#94A3B8] hover:bg-white hover:text-[#DC2626] cursor-pointer"
							>
								<X size={12} />
							</button>
						</span>
					))}
					{chips.length > MAX_CHIPS && (
						<button
							type="button"
							onClick={() => setExpanded((e) => !e)}
							aria-expanded={expanded}
							className="rounded-full bg-[#F1F5F9] px-2.5 py-1 text-xs text-[#0091FE] hover:bg-[#E2E8F0] cursor-pointer"
						>
							{expanded ? "Show less" : `+${chips.length - MAX_CHIPS} more`}
						</button>
					)}
				</div>
			)}

			{hasAnyone && (
				<span className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#64748B]">
					{reach.isLoading ? (
						<Bone className="h-3 w-36" />
					) : reach.isError ? (
						"Couldn't count recipients"
					) : (
						<>
							<span className="font-semibold text-[#0F172A]">
								{reach.data?.external
									? `${(reach.data.contacts ?? reach.data.count - reach.data.external).toLocaleString()} ${
											(reach.data.contacts ?? 0) === 1 ? "contact" : "contacts"
										} + ${reach.data.external.toLocaleString()} other ${
											reach.data.external === 1 ? "email" : "emails"
										}`
									: `${(reach.data?.count ?? 0).toLocaleString()} ${
											reach.data?.count === 1 ? "contact" : "contacts"
										}`}
							</span>{" "}
							will receive this
							{!!reach.data?.opted_out &&
								` · ${reach.data.opted_out} left out (unsubscribed or bounced)`}
						</>
					)}
				</span>
			)}
			<p className="text-[11px] text-[#64748B] leading-[18px]">
				Contacts without an email address, and anyone who unsubscribed, are
				left out automatically. Blue chips aren&apos;t in your CRM.
			</p>

			<AddContactsModal
				open={open}
				audience={audience}
				onClose={() => setOpen(false)}
				onDone={(next) => {
					onChange(next);
					setOpen(false);
				}}
			/>
		</div>
	);
}
