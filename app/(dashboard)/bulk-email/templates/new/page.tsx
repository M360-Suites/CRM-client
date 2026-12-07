import { Metadata } from "next";
import ChooseTemplate from "@/components/bulk_email/templates/choose_template";
import { safeAutomationReturn } from "@/components/automations/builder/return_draft";

export const metadata: Metadata = {
	title: "Choose a Template | CRM360",
};

export default async function Page({
	searchParams,
}: {
	// ?returnTo=/automations/<id> when making a template from an automation
	searchParams: Promise<{ returnTo?: string }>;
}) {
	const { returnTo } = await searchParams;
	return <ChooseTemplate returnTo={safeAutomationReturn(returnTo)} />;
}
