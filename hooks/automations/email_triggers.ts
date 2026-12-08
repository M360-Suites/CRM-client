import {
	keepPreviousData,
	useMutation,
	useQuery,
	useQueryClient,
} from "@tanstack/react-query";
import {
	CreateEmailTrigger,
	DeleteEmailTrigger,
	GetEmailTrigger,
	GetEmailTriggerRuns,
	GetEmailTriggers,
	UpdateEmailTrigger,
} from "@/services/automations/email_triggers";
import { EmailTrigger } from "@/types/automation";

const KEY = ["email-triggers"];

export const useEmailTriggers = () =>
	useQuery({ queryKey: KEY, queryFn: GetEmailTriggers });

export const useEmailTrigger = (id?: string) =>
	useQuery({
		queryKey: [...KEY, id],
		queryFn: () => GetEmailTrigger(id!),
		enabled: !!id,
	});

export const useEmailTriggerRuns = (
	params: Parameters<typeof GetEmailTriggerRuns>[0],
	enabled = true,
) =>
	useQuery({
		queryKey: [...KEY, params.id, "runs", params],
		queryFn: () => GetEmailTriggerRuns(params),
		enabled: enabled && !!params.id,
		placeholderData: keepPreviousData,
	});

// Errors are left to the caller: the builder autosaves and shows its own
// status, while list actions toast
const useInvalidate = () => {
	const queryClient = useQueryClient();
	return (saved?: EmailTrigger) => {
		if (saved) queryClient.setQueryData([...KEY, saved._id], saved);
		return queryClient.invalidateQueries({ queryKey: KEY, exact: true });
	};
};

export const useCreateEmailTrigger = () => {
	const invalidate = useInvalidate();
	return useMutation({ mutationFn: CreateEmailTrigger, onSuccess: invalidate });
};

export const useUpdateEmailTrigger = () => {
	const invalidate = useInvalidate();
	return useMutation({ mutationFn: UpdateEmailTrigger, onSuccess: invalidate });
};

export const useDeleteEmailTrigger = () => {
	const invalidate = useInvalidate();
	return useMutation({
		mutationFn: DeleteEmailTrigger,
		onSuccess: () => invalidate(),
	});
};
