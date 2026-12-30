export interface Voter {
  id: string;
  serial_no: string;
  name: string;
  gender: "male" | "female";
  father_husband_name: string;
  mother_name: string;
  occupation: string;
  birth_date: string;
  age: number | null;
  address_full: string;
  area_id: string;
  ward_name: string;
  family_id: string;
  slip_given: boolean;
  slip_given_at?: string | null;
  slip_given_by?: string | null;
  is_starred: boolean;
  upload_id?: string;
  campaign_tag?: "supporter" | "undecided" | "expatriate" | "needs_transport" | string | null;
  follow_up_note?: string | null;
  voter_status?: "active" | "duplicate" | "deceased" | "expatriate" | string | null;
}

export interface UploadRow {
  id: string;
  filename: string;
  area_id: string;
  gender: string;
  row_count: number;
  uploaded_by: string;
  uploaded_at: string;
}

export interface DeleteRequestRow {
  id: string;
  voter_id: string;
  requested_by: string;
  reason: string;
  status: "pending" | "approved" | "rejected";
  request_type?: "delete" | "dob_view" | "correction" | string;
  correction_field?: string | null;
  correction_value?: string | null;
  created_at?: string;
}

export interface OpinionRow {
  id: string;
  name: string;
  phone?: string | null;
  message: string;
  status: "নতুন" | "চলছে" | "সমাধান" | "unread" | "read" | string;
  tracking_code?: string | null;
  assigned_to?: string | null;
  admin_reply?: string | null;
  user_id?: string | null;
  created_at: string;
  updated_at?: string | null;
  is_read?: boolean;
}

export interface AreaRow {
  id: string;
  name: string;
  union_name?: string | null;
  district?: string | null;
}

export interface UserProfile {
  id: string;
  name?: string | null;
  email?: string | null;
  phone?: string | null;
  role: string;
  can_view_dob?: boolean;
  dob_request_pending?: boolean;
  daily_search_limit?: number | null;
  daily_card_limit?: number | null;
  is_suspended?: boolean;
  suspended_reason?: string | null;
  suspended_at?: string | null;
  created_at?: string;
}

export interface ManagerAreaRow {
  id: string;
  manager_id: string;
  area_id: string;
}

export type ModalState =
  | { type: "voter"; voter: Voter }
  | { type: "family"; voter: Voter };

export interface DeleteBatchRow {
  id: string;
  batch_type: "all_data" | "area" | "upload" | "voter" | string;
  label: string;
  deleted_by?: string | null;
  deleted_at: string;
  expires_at: string;
  voter_count: number;
  area_count: number;
  upload_count: number;
  opinion_count: number;
  request_count: number;
  restored_at?: string | null;
  restored_by?: string | null;
}

export interface ActivityLogRow {
  id: string;
  actor?: string | null;
  action: string;
  entity: string;
  entity_id?: string | null;
  details: Record<string, any>;
  created_at: string;
}

export interface VolunteerApplicationRow {
  id: string;
  name: string;
  phone: string;
  area_id?: string | null;
  ward_name?: string | null;
  message?: string | null;
  user_id?: string | null;
  generated_email?: string | null;
  assigned_to?: string | null;
  status: "pending" | "approved" | "rejected";
  created_at: string;
}

export type VolunteerTaskType =
  | "slip"
  | "campaign"
  | "center_support"
  | "transport"
  | "survey"
  | "other";

export type VolunteerTaskStatus = "pending" | "in_progress" | "completed";

export interface VolunteerTaskRow {
  id: string;
  volunteer_id: string;
  area_id?: string | null;
  ward_name?: string | null;
  title: string;
  task_type: VolunteerTaskType;
  description?: string | null;
  target_count: number;
  completed_count: number;
  status: VolunteerTaskStatus;
  due_date?: string | null;
  assigned_by?: string | null;
  volunteer_note?: string | null;
  created_at: string;
  updated_at: string;
}

export interface VolunteerCheckinRow {
  id: string;
  volunteer_id: string;
  checkin_date: string;
  slips_distributed: number;
  houses_visited: number;
  voters_assisted: number;
  note?: string | null;
  created_at: string;
}

export interface InboxMessageRow {
  id: string;
  user_id: string;
  sender_id: string;
  sender_role: string;
  sender_name?: string | null;
  message: string;
  is_read_by_admin: boolean;
  is_read_by_user: boolean;
  edited_at?: string | null;
  created_at: string;
}
