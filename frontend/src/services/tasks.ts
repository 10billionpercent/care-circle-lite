import { api } from "../lib/api";
import type {
  Task,
  TaskCreate,
  TaskUpdate,
  TaskComplete,
  TodayResponse,
  UUID,
} from "../types";

// Get tasks, optionally filtered by recipient
export async function getTasks(recipientId?: UUID) {
  const { data } = await api.get<Task[]>("/tasks/", {
    params: recipientId ? { recipient_id: recipientId } : undefined,
  });

  return data;
}

// Get today's tasks grouped by overdue, due, and done
export async function getTodayTasks() {
  const { data } = await api.get<TodayResponse>("/tasks/today");
  return data;
}

// Create a task
export async function createTask(payload: TaskCreate) {
  const { data } = await api.post<Task>("/tasks/", payload);
  return data;
}

// Update a task
export async function updateTask(taskId: UUID, payload: TaskUpdate) {
  const { data } = await api.patch<Task>(
    `/tasks/${taskId}`,
    payload,
  );

  return data;
}

// Complete a task
export async function completeTask(
  taskId: UUID,
  payload: TaskComplete,
) {
  const { data } = await api.post<Task>(
    `/tasks/${taskId}/complete`,
    payload,
  );

  return data;
}