import { Metadata } from "next";
import WorkflowBuilder from "@/components/automations/builder/workflow_builder";

export const metadata: Metadata = {
	title: "Workflow Builder | CRM360",
};

export default async function Page({
	params,
	searchParams,
}: {
	params: Promise<{ id: string }>;
	searchParams: Promise<{ template?: string; name?: string }>;
}) {
	const { id } = await params;
	// /automations/new?template=<id>&name=<name> starts from a saved template
	const { template, name } = await searchParams;
	return (
		<WorkflowBuilder
			id={id}
			template={template ? { id: template, name: name || "New automation" } : undefined}
		/>
	);
}
