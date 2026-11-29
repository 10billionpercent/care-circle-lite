import { api } from "../lib/api";
import type {
  AIInteractionLog,
  AIInteractionDetail,
  UUID,
} from "../types";

// ─────────────────────────────────────────────
// Types specific to the Assistant API
// ─────────────────────────────────────────────

export interface AskRequest {
  recipient_id: UUID;
  question: string;
}

export interface EncouragementResponse {
  message: string;
  model: string;
  generated_for: string;
  cached: boolean;
}

// ─────────────────────────────────────────────
// Encouragement
// ─────────────────────────────────────────────

export async function getEncouragement() {
  const { data } = await api.get<EncouragementResponse>(
    "/assistant/encouragement",
  );

  return data;
}

// ─────────────────────────────────────────────
// Interaction Logs
// ─────────────────────────────────────────────

export async function getInteractionLogs(
  limit = 20,
  offset = 0,
) {
  const { data } = await api.get<AIInteractionLog[]>(
    "/assistant/logs",
    {
      params: { limit, offset },
    },
  );

  return data;
}

// Get a specific interaction with its context and answer
export async function getInteractionLog(interactionId: UUID) {
  const { data } = await api.get<AIInteractionDetail>(
    `/assistant/logs/${interactionId}`,
  );

  return data;
}