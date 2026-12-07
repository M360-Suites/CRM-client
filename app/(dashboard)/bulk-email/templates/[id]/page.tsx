import { Metadata } from "next";
import TemplateEditor from "@/components/bulk_email/editor/template_editor";
import { safeAutomationReturn } from "@/components/automations/builder/return_draft";

export const metadata: Metadata = {
	title: "Edit Template | CRM360",
};

export default async function Page({
	params,
	searchParams,
}: {
	params: Promise<{ id: string }>;
	// ?returnTo=/automations/<id> when opened from an automation's email step
	searchParams: Promise<{ returnTo?: string }>;
}) {
	const { id } = await params;
	const { returnTo } = await searchParams;
	return <TemplateEditor id={id} returnTo={safeAutomationReturn(returnTo)} />;
}
