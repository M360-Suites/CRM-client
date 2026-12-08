export interface Deal {
  id: string;
  title: string;
  summary?: string;
  value: number;
  currency?: string;
  source: string;
  industry: string;
  stage_id: string;
  company: { id: string; name: string } | null;
  stage_changed_at: string;
  custom_fields?: Record<string, unknown>;
  created_at: string;
  updated_at: string;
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
