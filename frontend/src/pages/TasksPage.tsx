
import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, } from "framer-motion";
import { PlusIcon, XIcon } from "@phosphor-icons/react";

import type { Task, CareRecipient, TaskType } from "../types";
import {
  getTodayTasks,
  createTask,
  updateTask,
  completeTask,
} from "../services/tasks";
import { getRecipients } from "../services/recipients";
import  TaskSection from "../components/TaskSection";
import { useCaregiver } from "../context/CaregiverContext";

import TaskComposer from "../components/TaskComposer";

export default function TasksPage() {
  const { caregivers, activeCaregiver } = useCaregiver();

  const [recipients, setRecipients] = useState<CareRecipient[]>([]);
  const [overdue, setOverdue] = useState<Task[]>([]);
  const [due, setDue] = useState<Task[]>([]);
  const [done, setDone] = useState<Task[]>([]);

  const [loading, setLoading] = useState(true);
  const [taskError, setTaskError] = useState("");
  const [recipientError, setRecipientError] = useState("");

  const errors = [taskError, recipientError].filter(Boolean);
  const error = errors.join(" ");
  const [showComposer, setShowComposer] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);

  const refreshTasks = useCallback(async () => {
    try {
      const data = await getTodayTasks();
      setOverdue(data.overdue);
      setDue(data.due);
      setDone(data.done);
      setTaskError("");
    } catch (err) {
      console.error(err);
      setTaskError("Couldn't load tasks. Please try again.");
    }
  }, []);

useEffect(() => {
  async function load() {
    try {
      const today = await getTodayTasks();

      setOverdue(today.overdue);
      setDue(today.due);
      setDone(today.done);
      setTaskError("");
    } catch (err) {
      console.error("Failed to load today's tasks:", err);
      setTaskError("Couldn't load today's tasks. Please try again.");
    }

    try {
      const recipientData = await getRecipients();
      setRecipients(recipientData);
      setRecipientError("");
    } catch (err) {
      console.error("Failed to load care recipients:", err);
      setRecipientError("Care recipient information couldn't be loaded.");
    }

    setLoading(false);
  }

  load();
}, []);

  async function handleAdd(
    recipientId: string,
    title: string,
    description: string,
    taskType: TaskType,
    dueAt: string,
    assignedToId: string
  ) {
    try {
      await createTask({
        recipient_id: recipientId,
        title,
        description: description || null,
        task_type: taskType,
        due_at: new Date(dueAt).toISOString(),
        assigned_to_id: assignedToId || null,
      });

      setShowComposer(false);
      await refreshTasks();
    } catch (err) {
      console.error(err);
      setTaskError("Couldn't create the task.");
    }
  }

  async function handleEdit(
    task: Task,
    title: string,
    description: string,
    taskType: TaskType,
    dueAt: string,
    assignedToId: string
  ) {
    try {
      await updateTask(task.id, {
        title,
        description: description || null,
        task_type: taskType,
        due_at: new Date(dueAt).toISOString(),
        assigned_to_id: assignedToId || null,
      });

      setEditingTask(null);
      await refreshTasks();
    } catch (err) {
      console.error(err);
      setTaskError("Couldn't update the task.");
    }
  }

  async function handleComplete(task: Task) {
    if (!activeCaregiver) {
      setTaskError("Select a caregiver before completing a task.");
      return;
    }

    try {
      await completeTask(task.id, {
        completed_by_id: activeCaregiver.id,
      });
      await refreshTasks();
    } catch (err) {
      console.error(err);
      setTaskError("Couldn't complete the task.");
    }
  }

  if (loading) {
    return (
      <div className="py-20 text-center text-sm text-text-secondary">
        Loading today's tasks...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.15em] text-sage">
            Care coordination
          </p>
          <h1 className="mt-1 font-display text-3xl text-text-primary sm:text-4xl">
            Today's Tasks
          </h1>
          <p className="mt-2 text-sm text-text-secondary">
            Little things that help keep care moving.
          </p>
        </div>

        <button
  onClick={() => {
    setEditingTask(null);
    setShowComposer(true);
  }}
  disabled={showComposer || Boolean(editingTask)}
  className="inline-flex items-center justify-center gap-2 rounded-xl bg-sage px-4 py-3 font-medium text-background transition hover:bg-sage-hover disabled:cursor-not-allowed disabled:opacity-50"
>
  <PlusIcon size={18} />
  Add Task
</button>
      </header>

      {error && (
  <div className="flex items-start justify-between gap-4 rounded-xl border border-red-900/40 bg-red-950/20 px-4 py-3 text-sm text-red-300">
    <p>{error}</p>

    <button
      onClick={() => {
        setTaskError("");
        setRecipientError("");
      }}
      aria-label="Dismiss error"
      className="shrink-0 rounded-md p-1 transition hover:bg-red-900/30"
    >
      <XIcon size={16} />
    </button>
  </div>
)}  
      <AnimatePresence>
        {(showComposer || editingTask) && (
          <TaskComposer
            key={editingTask?.id ?? "new-task"}
            caregivers={caregivers}
            recipients={recipients}
            initialTask={editingTask ?? undefined}
            onCancel={() => {
              setShowComposer(false);
              setEditingTask(null);
            }}
            onAdd={handleAdd}
            onEdit={handleEdit}
          />
        )}
      </AnimatePresence>

      <div className="grid gap-5 lg:grid-cols-3">
        <TaskSection
          title="Overdue"
          tasks={overdue}
          color="#C77D78"
          caregivers={caregivers}
          recipients={recipients}
          onEdit={(task) => {
            setShowComposer(false);
            setEditingTask(task);
          }}
          onComplete={handleComplete}
        />

        <TaskSection
          title="Due"
          tasks={due}
          color="#D0AE72"
          caregivers={caregivers}
          recipients={recipients}
          onEdit={(task) => {
            setShowComposer(false);
            setEditingTask(task);
          }}
          onComplete={handleComplete}
        />

        <TaskSection
          title="Done"
          tasks={done}
          color="#91A982"
          caregivers={caregivers}
          recipients={recipients}
          onEdit={(task) => {
            setShowComposer(false);
            setEditingTask(task);
          }}
          onComplete={handleComplete}
        />
      </div>
    </div>
  );
}
