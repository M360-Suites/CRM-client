import { apiClient } from "../apiclient";
import { unwrap } from "../bulk_email/normalize";

export interface BulkDeleteResult {
	deleted: number;
	deleted_ids: string[];
	not_found_ids: string[];
}

// POST /contacts/bulk-delete takes up to 1,000 ids; larger picks are sent in
// batches and the results added up
const BATCH = 1000;

export const BulkDeleteContacts = async (ids: string[]): Promise<BulkDeleteResult> => {
	const total: BulkDeleteResult = { deleted: 0, deleted_ids: [], not_found_ids: [] };
	for (let i = 0; i < ids.length; i += BATCH) {
		const data = unwrap<Partial<BulkDeleteResult>>(
			await apiClient.post<Partial<BulkDeleteResult>>("/contacts/bulk-delete", {
				ids: ids.slice(i, i + BATCH),
			}),
		);
		total.deleted += Number(data?.deleted ?? 0);
		total.deleted_ids.push(...(data?.deleted_ids ?? []));
		total.not_found_ids.push(...(data?.not_found_ids ?? []));
	}
	return total;
};
