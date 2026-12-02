import { apiClient } from "@/services/apiclient";
import { EmailTrigger, EmailTriggerInput } from "@/types/automation";
import { toEntity, unwrap, withId } from "../bulk_email/normalize";

// Automations are stored as email triggers: one deal event, an optional wait
// and one template email (see components/automations/api.ts for the mapping)

export const GetEmailTriggers = async (): Promise<EmailTrigger[]> => {
	const data = unwrap<unknown>(await apiClient.get<unknown>("/email-triggers"));
	const list = Array.isArray(data)
		? data
		: ((data as { data?: unknown[] })?.data ?? []);
	return list.map((t) => withId<EmailTrigger>(t));
};

export const GetEmailTrigger = async (id: string) =>
	toEntity<EmailTrigger>(
		unwrap(await apiClient.get<unknown>(`/email-triggers/${id}`)),
		"trigger",
	);

export const CreateEmailTrigger = async (input: EmailTriggerInput) =>
	toEntity<EmailTrigger>(
		unwrap(await apiClient.post<unknown>("/email-triggers", input)),
		"trigger",
	);

export const UpdateEmailTrigger = async ({
	id,
	...input
}: EmailTriggerInput & { id: string }) =>
	toEntity<EmailTrigger>(
		unwrap(await apiClient.patch<unknown>(`/email-triggers/${id}`, input)),
		"trigger",
	);

export const DeleteEmailTrigger = async (id: string) =>
	unwrap(await apiClient.delete<unknown>(`/email-triggers/${id}`));
