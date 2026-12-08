import { apiClient } from "../apiclient";
import { normalizeDeal } from "@/lib/deal";

export const GetDeals = async () => {
  const response = await apiClient.get(`pipeline/deals`, true);
  return (Array.isArray(response.data) ? response.data : []).map(normalizeDeal);
};
