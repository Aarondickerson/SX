/**
 * Postgres row shapes returned by the SX backend (snake_case), mirroring
 * supabase/migrations/0001_schema.sql. These are the wire types; mappers in
 * mappers.ts translate them to/from the camelCase domain model in lib/types.ts
 * so pages keep consuming the existing shapes unchanged.
 */
import type {
  ConsentStatus,
  ContactType,
  LeadSource,
  PipelineStageKey,
  Provenance,
  TaskKind,
  TaskStatus,
} from '../types';

export interface ContactRow {
  id: string;
  workspace_id: string;
  location_id: string;
  type: ContactType;
  first_name: string;
  last_name: string;
  phone: string | null;
  email: string | null;
  source: LeadSource;
  source_provenance: Provenance;
  consent: ConsentStatus;
  archived: boolean;
  created_by: string | null;
  created_at: string;
}

/** A contact joined with its opportunity + current pipeline stage (read model). */
export interface ContactWithPipelineRow extends ContactRow {
  confidence: number | null;
  stage_key: PipelineStageKey | null;
  pipeline_entry_id: string | null;
  updated_at: string | null;
  pipeline_entry_version: number | null;
}

export interface ActivityRow {
  id: string;
  workspace_id: string;
  location_id: string | null;
  contact_id: string | null;
  kind: string;
  actor_id: string | null;
  summary: string;
  detail: string | null;
  created_at: string;
}

/** Arguments for the intake_inquiry RPC (server-authoritative). */
export interface IntakeInquiryArgs {
  p_key: string;
  p_location: string;
  p_first: string;
  p_last: string;
  p_phone: string | null;
  p_email: string | null;
  p_source: LeadSource;
  p_consent: ConsentStatus;
  p_service?: string | null;
  p_with_task?: boolean;
  p_task_title?: string | null;
}

export interface MoveStageArgs {
  p_entry: string;
  p_to_stage_key: PipelineStageKey;
}

/** A task joined with its contact's name (task_board read model). */
export interface TaskBoardRow {
  id: string;
  workspace_id: string;
  location_id: string;
  contact_id: string | null;
  title: string;
  kind: string;
  status: TaskStatus;
  assignee_id: string | null;
  due_at: string | null;
  created_at: string;
  completed_at: string | null;
  contact_first_name: string | null;
  contact_last_name: string | null;
}

/** Arguments for the create_task RPC (server-authoritative; idempotent). */
export interface CreateTaskArgs {
  p_key: string;
  p_contact: string;
  p_title: string;
  p_kind: TaskKind;
  p_due: string | null;
}

/** Arguments for the add_note RPC (append-only activity; idempotent). */
export interface AddNoteArgs {
  p_key: string;
  p_contact: string;
  p_body: string;
}

/** The caller's own membership joined with its role modules (my_membership view). */
export interface MembershipRow {
  workspace_id: string;
  user_id: string;
  role_key: string;
  location_ids: string[];
  all_locations: boolean;
  modules: string[];
}

export interface LocationRow {
  id: string;
  workspace_id: string;
  name: string;
}

/** Row from `contact_associations` (RLS: visible only when both records are). */
export interface AssociationRow {
  id: string;
  workspace_id: string;
  inquiry_id: string;
  person_id: string;
  created_by: string | null;
  created_at: string;
  unlinked_at: string | null;
  unlinked_by: string | null;
}
