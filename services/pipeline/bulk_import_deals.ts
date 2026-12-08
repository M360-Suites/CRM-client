import { apiClient } from "../apiclient";
import { BulkImportResult } from "@/types/pipeline";

// create_contacts: make a contact for each row whose email isn't a contact
// yet (existing contacts are matched by email and reused)
export const BulkImportDeals = async ({
  file,
  createContacts = true,
}: {
  file: File;
  createContacts?: boolean;
}) => {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("create_contacts", String(createContacts));
  const response = await apiClient.post<BulkImportResult>(
    "/deals/bulk-import",
    formData,
  );
  return response;
};
