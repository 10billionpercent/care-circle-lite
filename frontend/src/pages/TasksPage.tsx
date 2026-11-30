import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  PlusIcon,
  XIcon,
  SparkleIcon,
  WarningCircleIcon,
} from "@phosphor-icons/react";

import AskAI from "../components/AskAI";
import { EncouragementCard } from "../components/EncouragementCard";
import TaskSection from "../components/TaskSection";
import TaskComposer from "../components/TaskComposer";

import type {
  Task,
  CareRecipient,
  TaskType,
  EncouragementResponse,
} from "../types";

import {
  getTodayTasks,
  createTask,
  updateTask,
  completeTask,
} from "../services/tasks";
import { getRecipients } from "../services/recipients";
import { getEncouragement } from "../services/assistant";

import { useCaregiver } from "../context/CaregiverContext";
import { getApiErrorMessage } from "../lib/apiError";

export default function TasksPage() {
  const { caregivers, activeCaregiver } = useCaregiver();

  const [recipients, setRecipients] = useState<CareRecipient[]>([]);
  const [overdue, setOverdue] = useState<Task[]>([]);
  const [due, setDue] = useState<Task[]>([]);
  const [done, setDone] = useState<Task[]>([]);

  const [encouragement, setEncouragement] =
    useState<EncouragementResponse | null>(null);

  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState("");

  const [showComposer, setShowComposer] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);

  const [askRecipientId, setAskRecipientId] = useState("");
  const [showAskAI, setShowAskAI] = useState(false);

  // Auto-dismiss toast
  useEffect(() => {
    if (!toast) return;

    const timer = setTimeout(() => setToast(""), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  // Refresh tasks
  const refreshTasks = useCallback(async () => {
    try {
      const data = await getTodayTasks();

      setOverdue(data.overdue);
      setDue(data.due);
      setDone(data.done);
    } catch (err) {
      console.error(err);
      setToast(
        getApiErrorMessage(err, "Couldn't load tasks. Please try again.")
      );
    }
  }, []);

  // Initial data loading
  useEffect(() => {
    async function load() {
      try {
        const tasks = await getTodayTasks();

        setOverdue(tasks.overdue);
        setDue(tasks.due);
        setDone(tasks.done);
      } catch (err) {
        console.error("Failed to load today's tasks:", err);
        setToast(
          getApiErrorMessage(err, "Couldn't load tasks. Please try again.")
        );
      }

      try {
        const data = await getRecipients();
        setRecipients(data);
      } catch (err) {
        console.error("Failed to load care recipients:", err);
        setToast(
          getApiErrorMessage(
            err,
            "Care recipient information couldn't be loaded."
          )
        );
      } finally {
        setLoading(false);
      }
    }

    load();
  }, []);

  // Fetch encouragement independently
  useEffect(() => {
    async function loadEncouragement() {
      try {
        const data = await getEncouragement();
        setEncouragement(data);
      } catch (err) {
        console.error("Failed to get encouragement:", err);
      }
    }

    loadEncouragement();
  }, []);

  // Default recipient for Ask AI
  useEffect(() => {
    if (!askRecipientId && recipients.length > 0) {
      setAskRecipientId(recipients[0].id);
    }
  }, [recipients, askRecipientId]);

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
      setToast(getApiErrorMessage(err, "Couldn't create the task."));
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
      setToast(getApiErrorMessage(err, "Couldn't update the task."));
    }
  }

  async function handleComplete(task: Task) {
    if (!activeCaregiver) {
      setToast("Select a caregiver before completing a task.");
      return;
    }

    try {
      await completeTask(task.id, {
        completed_by_id: activeCaregiver.id,
      });

      await refreshTasks();
    } catch (err) {
      console.error(err);
      setToast(getApiErrorMessage(err, "Couldn't complete the task."));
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
      {/* Encouragement */}
      {encouragement && (
        <EncouragementCard message={encouragement.message} />
      )}

      {/* Floating error toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            key="toast"
            initial={{ opacity: 0, y: -12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.96 }}
            transition={{ duration: 0.2 }}
            className="fixed right-4 top-10 z-[100] flex max-w-[calc(100vw-2rem)] items-start gap-3 rounded-xl border border-red-400 bg-surface px-4 py-3 shadow-xl sm:right-6 sm:top-6 sm:max-w-md"
          >
            <WarningCircleIcon
              size={20}
              weight="fill"
              className="mt-0.5 shrink-0 text-red-400"
            />

            <p className="min-w-0 flex-1 text-sm leading-relaxed text-text-primary">
              {toast}
            </p>

            <button
              type="button"
              onClick={() => setToast("")}
              aria-label="Dismiss notification"
              className="shrink-0 rounded-md p-1 text-text-muted transition hover:bg-surface-hover hover:text-text-primary"
            >
              <XIcon size={16} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header */}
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

        <div className="flex shrink-0 gap-4">
          <button
            onClick={() => {
              setShowAskAI((open) => !open);
              setShowComposer(false);
              setEditingTask(null);
            }}
            disabled={showComposer || Boolean(editingTask)}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-surface px-4 py-3 text-sm font-medium text-text-primary transition hover:border-sage hover:bg-surface-hover disabled:cursor-not-allowed disabled:opacity-50"
          >
            <SparkleIcon size={18} weight="fill" />
            Ask AI
          </button>

          <button
            onClick={() => {
              setEditingTask(null);
              setShowAskAI(false);
              setShowComposer(true);
            }}
            disabled={showComposer || Boolean(editingTask)}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-sage px-4 py-3 font-medium text-background transition hover:bg-sage-hover disabled:cursor-not-allowed disabled:opacity-50"
          >
            <PlusIcon size={18} />
            Add Task
          </button>
        </div>
      </header>

      {/* Ask AI */}
      <AnimatePresence>
        {showAskAI && (
          <motion.div
            key="ask-ai"
            initial={{ opacity: 0, height: 0, y: -6 }}
            animate={{ opacity: 1, height: "auto", y: 0 }}
            exit={{ opacity: 0, height: 0, y: -6 }}
            transition={{ duration: 0.25 }}
            className="overflow-hidden"
          >
            <AskAI
              recipients={recipients}
              initialRecipientId={askRecipientId}
              onClose={() => setShowAskAI(false)}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Task Composer */}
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

      {/* Task Sections */}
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