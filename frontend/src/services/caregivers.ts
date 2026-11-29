import { api } from "../lib/api";
import type { Caregiver, CaregiverCreate } from "../types";

// Create a caregiver
export async function createCaregiver(payload: CaregiverCreate) {
  const { data } = await api.post<Caregiver>("/caregivers/", payload);
  return data;
}

// Get all caregivers
export async function getCaregivers() {
  const { data } = await api.get<Caregiver[]>("/caregivers/");
  return data;
}