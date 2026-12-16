import addDeal from "@/services/pipeline/add_deal";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { DealAutomationsResult } from "@/types/pipeline";

const skipReason = (
  s: NonNullable<DealAutomationsResult["skipped"]>[number],
) =>
  typeof s === "string"
    ? s
    : [s?.name, s?.reason ?? s?.message].filter(Boolean).join(": ");

export default function useAddDeal() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: addDeal,
    onSuccess: (data) => {
      if (data.status) {
        toast.success(data.message || "Deal added successfully");
        // Tell the user when an automation won't email for this deal
        const res = data.data as
          | { automations?: DealAutomationsResult }
          | undefined;
        const automations =
          res?.automations ??
          (data as { automations?: DealAutomationsResult }).automations;
        const reasons = Array.from(
          new Set((automations?.skipped ?? []).map(skipReason).filter(Boolean)),
        );
        if (reasons.length) {
          toast.warning(
            reasons.length === 1
              ? `An automation didn't send: ${reasons[0]}`
              : `${reasons.length} automations didn't send`,
            reasons.length > 1 ? { description: reasons.join(" · ") } : undefined,
          );
        }
        queryClient.invalidateQueries({ queryKey: ["pipeline"] });
        queryClient.invalidateQueries({ queryKey: ["deals"] });
      } else {
        toast.error(data.message || "Failed to add deal");
      }
    },
    onError: () => {
      toast.error("Failed to add deal");
    },
  });
}
