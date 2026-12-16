// What the UI works with. Raw API deals vary a lot in shape, so they go
// through normalizeDeal (lib/deal.ts) first; only id, title, value,
// stage_id, emails, phones and custom_fields are guaranteed.
export interface Deal {
  id: string;
  title: string;
  summary?: string;
  // From email/emails/phone/phones on the deal or in custom_fields
  emails: string[];
  phones: string[];
  // custom_fields keys the emails/phones were read from
  contactFieldKeys: string[];
  value: number;
  currency?: string;
  source?: string;
  industry?: string;
  stage_id: string;
  // id is missing when the backend only sent a company name
  company: { id?: string; name: string } | null;
  // The person on the deal; null when there is none
  contact: DealContact | null;
  stage_changed_at?: string;
  custom_fields: Record<string, unknown>;
  created_at?: string;
  updated_at?: string;
}

export interface DealContact {
  id: string;
  name: string;
  first_name?: string;
  last_name?: string;
  email?: string;
  phone?: string;
}

// A person typed into the deal form. Sent as `contact` on POST /deals and
// PATCH /pipeline/deals/:id; the backend links an existing contact with the
// same email or phone, or creates one. Needs a name, email or phone.
export interface DealContactInput {
  full_name?: string;
  email?: string;
  phone?: string;
}

// How the deal form changes the contact: link an existing one, add a typed
// person, or (null) take the contact off the deal
export type DealContactChange =
  | { contact_id: string }
  | { contact: DealContactInput }
  | { contact_id: null };

// automations on the create-deal response: emails queued, and why others
// were skipped (e.g. "Deal has no contact email")
export interface DealAutomationsResult {
  queued?: number | unknown[];
  skipped?: (string | { reason?: string; message?: string; name?: string })[];
}

// One line of custom_fields.cart_items (a JSON string) on deals from the
// website's cart checkout
export interface DealCartItem {
  category?: string;
  mediaId?: string;
  mediaName?: string;
  group?: string;
  option?: string;
  unitPrice?: number;
  currency?: string;
  quantity?: number;
}

export interface PipelineStage {
  id: string;
  name: string;
  position: number;
  is_won: boolean;
  is_lost: boolean;
}

export interface PipelineTeamMembers {
  id: string;
  display_name: string;
  email: string;
}

export interface PipelineBoard {
  stages: {
    id: string;
    name: string;
    total_deals: number;
    total_value: number;
    position: number;
    is_won: boolean;
    is_lost: boolean;
    deals: Deal[];
  }[];
  team_members: PipelineTeamMembers[];
}

export type Comment = {
  id: string;
  stage_id: string;
  content: string;
  edited: boolean;
  sender: {
    id: string;
    display_name: string;
    email: string;
  };
  is_owner: boolean;
  created_at: string;
  updated_at: string;
};

export type PipelineComment = {
  data: Comment[];
  total: number;
  page: number;
  limit: number;
  total_pages: number;
};

export type AssignmentMode = "auto" | "manual";

// Response of POST /deals/bulk-import. The error shape isn't documented, so
// rows may carry either `message` or `error`.
export interface BulkImportResult {
  imported: number;
  failed: number;
  // Rows the backend left out without counting them as failures
  skipped?: number;
  // Contacts made from rows whose email wasn't a contact yet
  contacts_created?: number;
  custom_columns?: string[];
  errors?: { row?: number; message?: string; error?: string }[];
}
