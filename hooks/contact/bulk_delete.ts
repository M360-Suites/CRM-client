import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { BulkDeleteContacts } from "@/services/contact/bulk_delete";

export const useBulkDeleteContacts = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: BulkDeleteContacts,
		onSuccess: ({ deleted, not_found_ids }) => {
			toast.success(
				`Deleted ${deleted} ${deleted === 1 ? "contact" : "contacts"}` +
					(not_found_ids.length ? ` · ${not_found_ids.length} were already gone` : ""),
			);
			queryClient.invalidateQueries({ queryKey: ["contacts"] });
		},
		onError: (err: Error) => toast.error(err.message || "Couldn't delete those contacts"),
	});
};
