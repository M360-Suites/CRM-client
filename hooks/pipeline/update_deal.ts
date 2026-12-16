import {
  updateDeal,
  updateDealContact,
} from "@/services/pipeline/update_deal";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AddDealOutputData } from "@/validation/pipeline";
import { DealContactChange } from "@/types/pipeline";
import { toast } from "sonner";

export type UpdateDealInput = {
  id: string;
  // Deal fields to save; left out when only the contact changed
  fields?: Partial<AddDealOutputData>;
  contact?: DealContactChange;
};

// The fields and the contact go to different endpoints (see
// services/pipeline/update_deal.ts); the contact is saved second
const run = async ({ id, fields, contact }: UpdateDealInput) => {
  let res = fields ? await updateDeal({ id, ...fields }) : undefined;
  if (res && !res.status) return res;
  if (contact) res = await updateDealContact(id, contact);
  return res ?? { status: true, message: "Nothing to save" };
};

export default function useUpdateDeal() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: run,
    onSuccess: async (data) => {
      if (data.status) {
        toast.success(data.message || "Deal updated");
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: ["pipeline"] }),
          queryClient.invalidateQueries({ queryKey: ["deals"] }),
        ]);
      } else {
        toast.error(data.message || "Failed to update deal");
      }
    },
    onError: () => {
      toast.error("Failed to update deal");
    },
  });
}
