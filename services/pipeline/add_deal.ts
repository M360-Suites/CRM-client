import { apiClient } from "@/services/apiclient";
import { AddDealOutputData } from "@/validation/pipeline";
import {
  DealAutomationsResult,
  DealContactInput,
} from "@/types/pipeline";

export type AddDealPayload = AddDealOutputData & {
  // An existing contact, or a typed person the backend links or creates
  contact_id?: string;
  contact?: DealContactInput;
};

// /deals (not /pipeline/deals) is the endpoint that accepts `currency`.
// Its response carries automations: { queued, skipped }.
export default function addDeal(data: AddDealPayload) {
  return apiClient.post<{ automations?: DealAutomationsResult }>(
    "/deals",
    data,
  );
}
