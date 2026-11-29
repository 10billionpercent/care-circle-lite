// ─────────────────────────────────────────────
// Shared
// ─────────────────────────────────────────────

export type UUID = string;
export type ISODate = string;
export type ISODateTime = string;


// ─────────────────────────────────────────────
// Care Recipients
// ─────────────────────────────────────────────

export interface CareRecipientCreate {
  name: string;
  date_of_birth: ISODate;
  medical_conditions?: string | null;
  allergies?: string | null;
  care_guide?: string | null;
}

export interface CareRecipient {
  id: UUID;
  name: string;
  date_of_birth: ISODate;
  medical_conditions: string | null;
  allergies: string | null;
  care_guide: string | null;
  created_at: ISODateTime;
}


// ─────────────────────────────────────────────
// Caregivers
// ─────────────────────────────────────────────

export interface CaregiverLink {
  caregiver_ids: UUID[];
}

export interface CaregiverCreate {
  name: string;
  occupation?: string | null;
  availability?: string;
  strengths?: string | null;
}

export interface Caregiver {
  id: UUID;
  name: string;
  occupation: string | null;
  availability: string;
  strengths: string | null;
  created_at: ISODateTime;
}


// ─────────────────────────────────────────────
// Tasks
// ─────────────────────────────────────────────

export type TaskType =
  | "medication"
  | "appointment"
  | "check_in"
  | "other";

export type TaskStatus = "pending" | "completed";

export interface TaskCreate {
  recipient_id: UUID;
  assigned_to_id?: UUID | null;
  title: string;
  description?: string | null;
  task_type?: TaskType;
  due_at: ISODateTime;
}

export interface TaskUpdate {
  title?: string | null;
  description?: string | null;
  task_type?: TaskType | null;
  due_at?: ISODateTime | null;
  assigned_to_id?: UUID | null;
}

export interface TaskComplete {
  completed_by_id: UUID;
}

export interface Task {
  id: UUID;
  recipient_id: UUID;
  assigned_to_id: UUID | null;
  completed_by_id: UUID | null;
  title: string;
  description: string | null;
  task_type: TaskType;
  due_at: ISODateTime;
  status: TaskStatus;
  completed_at: ISODateTime | null;
  created_at: ISODateTime;
}


// ─────────────────────────────────────────────
// Today's Tasks
// ─────────────────────────────────────────────

export interface TodayResponse {
  date: ISODate;
  overdue: Task[];
  due: Task[];
  done: Task[];
}


// ─────────────────────────────────────────────
// API Validation Errors
// ─────────────────────────────────────────────

export interface FieldError {
  field: string | null;
  message: string;
}

export interface APIValidationError {
  detail: FieldError[];
}


// ─────────────────────────────────────────────
// AI Interaction Logs
// ─────────────────────────────────────────────

export interface AIInteractionLog {
  id: UUID;
  question: string;
  model: string;
  latency_ms: number;
  created_at: ISODateTime;
}

export interface AIInteractionDetail extends AIInteractionLog {
  context: Record<string, unknown>;
  answer: string;
}

// ─────────────────────────────────────────────
// Encouragement
// ─────────────────────────────────────────────

export interface EncouragementResponse {
  message: string;
}