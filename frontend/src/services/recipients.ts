import { api } from "../lib/api";
import type {
  CareRecipient,
  CareRecipientCreate,
  CaregiverLink,
  UUID,
} from "../types";

// Create a care recipient
export async function createRecipient(payload: CareRecipientCreate) {
  const { data } = await api.post<CareRecipient>("/recipients/", payload);
  return data;
}

// Get all care recipients
export async function getRecipients() {
  const { data } = await api.get<CareRecipient[]>("/recipients/");
  return data;
}

// Get a care recipient by ID
export async function getRecipient(recipientId: UUID) {
  const { data } = await api.get<CareRecipient>(
    `/recipients/${recipientId}`,
  );
  return data;
}

// Link caregivers to a care recipient
export async function linkCaregivers(
  recipientId: UUID,
  payload: CaregiverLink,
) {
  await api.post<void>(
    `/recipients/${recipientId}/caregivers`,
    payload,
  );
}