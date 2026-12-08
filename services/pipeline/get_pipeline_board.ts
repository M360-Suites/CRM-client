import { apiClient } from "../apiclient";
import { normalizeBoard } from "@/lib/deal";

export const GetPipelineBoard = async () => {
  const response = await apiClient.get(`/pipeline`, true);
  return normalizeBoard(response.data);
};
