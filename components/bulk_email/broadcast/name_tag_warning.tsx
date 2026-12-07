"use client";

import { useMemo } from "react";
import { TriangleAlert } from "lucide-react";
import { useGetAllContacts } from "@/hooks/contact/get_all_contacts";
import { BroadcastAudience } from "@/types/bulk_email";
import { NameTag, externalList, isAllContacts } from "../data";

const LABEL: Record<NameTag, string> = {
	first_name: "{{contact.first_name}}",
	last_name: "{{contact.last_name}}",
	full_name: "{{contact.full_name}}",
};

// Shown on the send step when the email uses a name tag without a fallback
// and some recipients have no name: "Hi {{contact.first_name}}," would read
// "Hi ," for them. Offers to add the fallback in one click.
export default function NameTagWarning({
	tags,
	audience,
	onFix,
}: {
	// Name tags used without a fallback (subject, preview text or body)
	tags: NameTag[];
	audience: BroadcastAudience;
	onFix: () => void;
}) {
	const { data: contacts } = useGetAllContacts();

	const missing = useMemo(() => {
		if (!tags.length) return 0;
		const needsFirst = tags.includes("first_name") || tags.includes("full_name");
		const needsLast = tags.includes("last_name");
		const blank = (first?: string, last?: string) =>
			(needsFirst && !first?.trim()) || (needsLast && !last?.trim());

		const emailable = (contacts ?? []).filter((c) => c.email?.trim());
		const picked = isAllContacts(audience)
			? emailable
			: emailable.filter((c) => audience.contact_ids?.includes(c._id));
		const known = new Set(emailable.map((c) => c.email!.trim().toLowerCase()));

		const contactsMissing = picked.filter((c) => blank(c.first_name, c.last_name)).length;
		// Pasted addresses that belong to a contact are sent as that contact
		const externalMissing = externalList(audience).filter((p) => {
			if (known.has(p.email)) return false;
			const [first, ...rest] = p.name.trim().split(/\s+/).filter(Boolean);
			return blank(first, rest.join(" "));
		}).length;
		return contactsMissing + externalMissing;
	}, [tags, audience, contacts]);

	if (!tags.length || missing === 0) return null;
	const fixable = tags.some((t) => t !== "last_name");

	return (
		<div className="flex flex-col gap-2 border-b border-[#F1F5F9] px-4 py-4">
			<div className="flex gap-2.5 rounded-lg border border-[#FDE68A] bg-[#FFFBEB] p-3">
				<TriangleAlert size={16} className="mt-0.5 shrink-0 text-[#D97706]" />
				<div className="flex flex-col gap-2 text-xs text-[#92400E]">
					<p>
						<span className="font-semibold">
							{missing.toLocaleString()} {missing === 1 ? "recipient has" : "recipients have"} no
							name.
						</span>{" "}
						This email uses {tags.map((t) => LABEL[t]).join(", ")}, so for them
						&ldquo;Hi {LABEL[tags[0]]},&rdquo; would read &ldquo;Hi ,&rdquo;.
					</p>
					{fixable ? (
						<div className="flex flex-wrap items-center gap-2">
							<button
								type="button"
								onClick={onFix}
								className="rounded-full bg-[#D97706] px-3 py-1 text-xs font-medium text-white hover:bg-[#B45309] cursor-pointer"
							>
								Add fallback &ldquo;there&rdquo;
							</button>
							<span className="text-[11px]">
								Becomes {"{{contact.first_name | there}}"}: &ldquo;Hi there,&rdquo;
								when there&apos;s no name.
							</span>
						</div>
					) : (
						<p className="text-[11px]">
							Last names have no good fallback. Reword it, or add names to those
							recipients.
						</p>
					)}
				</div>
			</div>
		</div>
	);
}
