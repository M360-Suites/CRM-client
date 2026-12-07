"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
	ExternalLink,
	Mail,
	Monitor,
	Plus,
	Search,
	Smartphone,
	X,
} from "lucide-react";
import {
	Dialog,
	DialogClose,
	DialogContent,
	DialogDescription,
	DialogTitle,
} from "@/components/ui/dialog";
import { useEmailTemplate, useEmailTemplates } from "@/hooks/bulk_email/templates";
import { useDebounced } from "@/hooks/bulk_email/use_debounced";
import { formatRelativeDateTime } from "@/lib/utils";
import { EmailTemplate } from "@/types/bulk_email";
import { loadDesign } from "@/components/bulk_email/email_editor/design";
import { renderPreviewHtml } from "@/components/bulk_email/email_editor/render";
import SavedThumbnail from "@/components/bulk_email/templates/saved_thumbnail";

// How many templates the list loads; searching narrows it further
const LIMIT = 50;
const WIDTHS = { desktop: "100%", mobile: "390px" };

// The HTML a template sends: rendered from its design when it was made in
// the editor, otherwise the saved HTML
export function useTemplatePreviewHtml(id?: string | null) {
	const { data, isLoading, isError } = useEmailTemplate(id ?? undefined);
	const html = useMemo(() => {
		if (!data) return "";
		const loaded = loadDesign(data);
		return typeof loaded.initial === "string"
			? (data.html ?? "")
			: renderPreviewHtml(loaded.design);
	}, [data]);
	return { template: data, html, isLoading, isError };
}

function TemplateRow({
	template,
	active,
	onClick,
}: {
	template: EmailTemplate;
	active: boolean;
	onClick: () => void;
}) {
	return (
		<button
			type="button"
			onClick={onClick}
			aria-pressed={active}
			className={`flex w-full items-center gap-3 rounded-lg border p-2 text-left cursor-pointer transition-colors ${
				active
					? "border-[#0091FE] bg-[#F0F7FF]"
					: "border-transparent hover:bg-[#F8FAFC]"
			}`}
		>
			<span className="block h-20 w-16 shrink-0 overflow-hidden rounded-md border border-[#E2E8F0] bg-white">
				<SavedThumbnail id={template._id} />
			</span>
			<span className="flex min-w-0 flex-col gap-0.5">
				<span className="truncate text-sm font-medium text-[#0F172A]">
					{template.name}
				</span>
				<span className="truncate text-xs text-[#475569]">
					{template.subject || "No subject"}
				</span>
				{template.updated_at && (
					<span className="text-[11px] text-[#94A3B8]">
						Edited {formatRelativeDateTime(template.updated_at)}
					</span>
				)}
			</span>
		</button>
	);
}

function Preview({ id }: { id: string | null }) {
	const [device, setDevice] = useState<keyof typeof WIDTHS>("desktop");
	const { template, html, isLoading, isError } = useTemplatePreviewHtml(id);

	if (!id) {
		return (
			<div className="flex h-full flex-col items-center justify-center gap-2 text-center text-sm text-[#64748B]">
				<Mail size={28} color="#94A3B8" />
				Pick a template on the left to preview it
			</div>
		);
	}

	return (
		<div className="flex h-full min-h-0 flex-col">
			<div className="flex items-start justify-between gap-4 border-b border-[#E2E8F0] bg-white px-5 py-3">
				<div className="flex min-w-0 flex-col gap-0.5">
					<span className="text-[11px] uppercase tracking-wider text-[#94A3B8]">
						Subject
					</span>
					<span className="truncate text-sm font-semibold text-[#0F172A]">
						{template?.subject || (isLoading ? "Loading…" : "No subject")}
					</span>
					<span className="truncate text-xs italic text-[#64748B]">
						{template?.preview_text || "No preview text"}
					</span>
				</div>
				<div className="flex shrink-0 rounded-md bg-[#F1F5F9] p-0.5">
					{(
						[
							["desktop", Monitor, "Desktop"],
							["mobile", Smartphone, "Mobile"],
						] as const
					).map(([key, Icon, label]) => (
						<button
							key={key}
							type="button"
							aria-pressed={device === key}
							onClick={() => setDevice(key)}
							className={`flex items-center gap-1.5 rounded-[5px] px-3 py-1 text-xs cursor-pointer ${
								device === key
									? "bg-white font-medium text-[#0F172A] shadow-sm"
									: "text-[#64748B] hover:text-[#0F172A]"
							}`}
						>
							<Icon size={14} />
							{label}
						</button>
					))}
				</div>
			</div>
			<div className="flex flex-1 min-h-0 justify-center bg-[#E2E8F0] p-4">
				{isLoading ? (
					<div className="h-full w-full max-w-[640px] animate-pulse rounded bg-white/70" />
				) : isError || !html ? (
					<div className="flex items-center text-sm text-[#64748B]">
						Couldn&apos;t load this template&apos;s preview
					</div>
				) : (
					<iframe
						title="Email preview"
						srcDoc={html}
						sandbox=""
						className="h-full bg-white shadow-sm transition-[width] duration-200"
						style={{ width: WIDTHS[device], maxWidth: "100%" }}
					/>
				)}
			</div>
		</div>
	);
}

// A button that leaves for the template editor in this tab when given
// onClick, or a link that opens it in a new tab
function TemplateLink({
	href,
	onClick,
	className,
	children,
}: {
	href: string;
	onClick?: () => void;
	className: string;
	children: React.ReactNode;
}) {
	return onClick ? (
		<button type="button" onClick={onClick} className={`${className} cursor-pointer`}>
			{children}
		</button>
	) : (
		<Link href={href} target="_blank" className={className}>
			{children}
		</Link>
	);
}

// Choose which saved template an email step sends, with a full preview
// before confirming
export default function EmailTemplatePicker({
	open,
	onOpenChange,
	selectedId,
	previewFirst,
	onUse,
	onEdit,
	onCreate,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	selectedId: string | null;
	// The template to preview on open, if not the selected one
	previewFirst?: string | null;
	onUse: (template: EmailTemplate) => void;
	// Given these, Edit and New template stay in this tab; otherwise they
	// open a new one
	onEdit?: (templateId: string) => void;
	onCreate?: () => void;
}) {
	const [search, setSearch] = useState("");
	const term = useDebounced(search.trim());
	const [previewId, setPreviewId] = useState<string | null>(
		previewFirst ?? selectedId,
	);
	const { data, isLoading, isError } = useEmailTemplates({
		search: term || undefined,
		limit: LIMIT,
	});
	const templates = data?.data ?? [];
	// The one being previewed may not be in the current search results;
	// fall back to its own record (shared cache with the preview)
	const { data: previewed } = useEmailTemplate(previewId ?? undefined);
	const chosen = templates.find((t) => t._id === previewId) ?? previewed;

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent
				showCloseButton={false}
				className="sm:max-w-[1180px] w-[calc(100%-2rem)] h-[min(820px,calc(100vh-4rem))] p-0 gap-0 flex flex-col overflow-hidden rounded-xl"
			>
				<div className="flex items-center justify-between gap-4 border-b border-[#E2E8F0] px-6 py-4">
					<div className="flex flex-col gap-0.5">
						<DialogTitle className="text-lg font-semibold text-[#0F172A]">
							Choose an email template
						</DialogTitle>
						<DialogDescription className="text-xs text-[#64748B]">
							This step sends the template as it is when the email goes out.
							Edit it any time in Bulk Email → Templates.
						</DialogDescription>
					</div>
					<DialogClose
						aria-label="Close"
						className="p-1 rounded hover:bg-gray-100 cursor-pointer"
					>
						<X size={20} color="#0F172A" />
					</DialogClose>
				</div>

				<div className="flex flex-1 min-h-0 max-md:flex-col">
					<div className="md:w-[340px] shrink-0 flex flex-col min-h-0 border-r border-[#E2E8F0] max-md:max-h-[40%]">
						<div className="p-4 pb-2">
							<div className="flex items-center gap-2 rounded-full border border-[#D9E1E8] bg-[#F2F7FB] px-4 py-2">
								<Search size={16} color="#3A2418" />
								<input
									value={search}
									onChange={(e) => setSearch(e.target.value)}
									placeholder="Search your templates..."
									className="flex-1 min-w-0 bg-transparent text-sm outline-none"
								/>
							</div>
						</div>
						<div className="flex-1 min-h-0 overflow-y-auto px-2 pb-2 flex flex-col gap-1">
							{isLoading &&
								Array.from({ length: 5 }, (_, i) => (
									<div key={i} className="flex items-center gap-3 p-2">
										<div className="h-20 w-16 rounded-md bg-[#F1F5F9] animate-pulse" />
										<div className="flex flex-1 flex-col gap-2">
											<div className="h-3 w-3/4 rounded bg-[#F1F5F9] animate-pulse" />
											<div className="h-3 w-1/2 rounded bg-[#F1F5F9] animate-pulse" />
										</div>
									</div>
								))}
							{!isLoading && templates.length === 0 && (
								<div className="flex flex-col items-center gap-3 px-4 py-10 text-center text-sm text-[#64748B]">
									{isError
										? "Couldn't load your templates"
										: term
											? "No templates match your search"
											: "You haven't saved any templates yet"}
									<TemplateLink
										href="/bulk-email/templates/new"
										onClick={onCreate}
										className="flex items-center gap-1.5 text-[#0091FE] hover:underline"
									>
										<Plus size={14} />
										Create a template
									</TemplateLink>
								</div>
							)}
							{templates.map((t) => (
								<TemplateRow
									key={t._id}
									template={t}
									active={t._id === previewId}
									onClick={() => setPreviewId(t._id)}
								/>
							))}
							{(data?.total ?? 0) > LIMIT && (
								<p className="px-2 py-2 text-center text-[11px] text-[#94A3B8]">
									Showing {LIMIT} of {data?.total}. Search to find others.
								</p>
							)}
						</div>
					</div>

					<div className="flex-1 min-w-0 min-h-0">
						<Preview key={previewId ?? "none"} id={previewId} />
					</div>
				</div>

				<div className="flex max-sm:flex-col-reverse items-center justify-between gap-3 border-t border-[#E2E8F0] px-6 py-3">
					<div className="flex items-center gap-4 text-xs">
						<TemplateLink
							href="/bulk-email/templates/new"
							onClick={onCreate}
							className="flex items-center gap-1.5 text-[#0091FE] hover:underline"
						>
							<Plus size={14} />
							New template
						</TemplateLink>
						{previewId && (
							<TemplateLink
								href={`/bulk-email/templates/${previewId}`}
								onClick={onEdit && (() => onEdit(previewId))}
								className="flex items-center gap-1.5 text-[#334155] hover:underline"
							>
								{!onEdit && <ExternalLink size={14} />}
								Edit this template
							</TemplateLink>
						)}
					</div>
					<div className="flex items-center gap-2">
						<DialogClose className="h-9 rounded-full border border-[#D9E1E8] px-5 text-sm text-[#334155] hover:bg-gray-50 cursor-pointer">
							Cancel
						</DialogClose>
						<button
							type="button"
							disabled={!chosen}
							onClick={() => chosen && onUse(chosen)}
							className="h-9 rounded-full bg-[#0091FE] px-5 text-sm font-medium text-white hover:bg-[#0082E6] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
						>
							Use this template
						</button>
					</div>
				</div>
			</DialogContent>
		</Dialog>
	);
}
