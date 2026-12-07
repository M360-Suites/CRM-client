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
	// ?pick=<id> comes back from the template editor (see return_draft.ts)
	searchParams: Promise<{ template?: string; name?: string; pick?: string }>;
}) {
	const { id } = await params;
	// /automations/new?template=<id>&name=<name> starts from a saved template
	const { template, name, pick } = await searchParams;
	return (
		<WorkflowBuilder
			id={id}
			template={template ? { id: template, name: name || "New automation" } : undefined}
			pick={pick}
		/>
	);
}
