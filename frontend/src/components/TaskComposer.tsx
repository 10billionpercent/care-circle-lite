
import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";

import DateTimePicker from "./DateTimePicker";
import Dropdown from "./Dropdown";
import type { Task, TaskType, Caregiver, CareRecipient } from "../types";

type Props = {
  caregivers: Caregiver[];
  recipients: CareRecipient[];
  initialTask?: Task;
  onCancel: () => void;
  onAdd: (
    recipientId: string,
    title: string,
    description: string,
    taskType: TaskType,
    dueAt: string,
    assignedToId: string
  ) => void;
  onEdit: (
    task: Task,
    title: string,
    description: string,
    taskType: TaskType,
    dueAt: string,
    assignedToId: string
  ) => void;
};

const TASK_TYPES: { value: TaskType; label: string }[] = [
  { value: "medication", label: "Medication" },
  { value: "appointment", label: "Appointment" },
  { value: "check_in", label: "Check-in" },
  { value: "other", label: "Other" },
];

function toLocalInputValue(value?: string) {
  const date = value ? new Date(value) : new Date();

  if (!value) {
    date.setHours(date.getHours() + 2);
  }

  const adjusted = new Date(
    date.getTime() - date.getTimezoneOffset() * 60000
  );

  return adjusted.toISOString().slice(0, 16);
}

export default function TaskComposer({
  caregivers,
  recipients,
  initialTask,
  onCancel,
  onAdd,
  onEdit,
}: Props) {
  const isEditing = Boolean(initialTask);

  const [title, setTitle] = useState(initialTask?.title ?? "");
  const [description, setDescription] = useState(
    initialTask?.description ?? ""
  );
  const [taskType, setTaskType] = useState<TaskType>(
    initialTask?.task_type ?? "other"
  );
  const [dueAt, setDueAt] = useState(
    toLocalInputValue(initialTask?.due_at)
  );
  const [recipientId, setRecipientId] = useState(
    initialTask?.recipient_id ?? recipients[0]?.id ?? ""
  );
  const [assignedToId, setAssignedToId] = useState(
    initialTask?.assigned_to_id ?? ""
  );

  const titleRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    titleRef.current?.focus();
  }, []);

  const hasChanges =
    isEditing && initialTask
      ? title.trim() !== initialTask.title ||
        description.trim() !== (initialTask.description ?? "") ||
        taskType !== initialTask.task_type ||
        dueAt !== toLocalInputValue(initialTask.due_at) ||
        assignedToId !== (initialTask.assigned_to_id ?? "")
      : true;

  const now = new Date();
now.setSeconds(0, 0);

const isPastDue = Boolean(dueAt && new Date(dueAt) < now);

const canSubmit =
  title.trim().length > 0 &&
  Boolean(dueAt) &&
  !isPastDue &&
  (isEditing ? hasChanges : Boolean(recipientId));

  function cancel() {
    onCancel();
  }

  function submit() {
    if (!canSubmit) return;

    if (isEditing && initialTask) {
      onEdit(
        initialTask,
        title.trim(),
        description.trim(),
        taskType,
        dueAt,
        assignedToId
      );
      return;
    }

    onAdd(
      recipientId,
      title.trim(),
      description.trim(),
      taskType,
      dueAt,
      assignedToId
    );
  }

  function handleKeyDown(event: React.KeyboardEvent) {
    if (event.key === "Escape") cancel();

    if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      submit();
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, height: 0, y: -6 }}
      animate={{ opacity: 1, height: "auto", y: 0 }}
      exit={{ opacity: 0, height: 0, y: -6 }}
      transition={{ duration: 0.25 }}
      className="rounded-2xl border border-border bg-surface"
      onKeyDown={handleKeyDown}
    >
      <div className="grid gap-4 p-4 sm:p-5">
        <p className="text-xs font-semibold uppercase tracking-wider text-sage">
          {isEditing ? "Editing task" : "New task"}
        </p>

        {/* Task title */}
        <label className="grid gap-1.5 text-sm">
          <span className="text-text-secondary">Task title</span>
          <textarea
            ref={titleRef}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            rows={1}
            placeholder="e.g. Give evening medication"
            className="w-full resize-none rounded-xl border border-border bg-background px-3 py-3 text-base font-medium text-text-primary outline-none transition focus:border-sage"
          />
        </label>

        {/* Description */}
        <label className="grid gap-1.5 text-sm">
          <span className="text-text-secondary">
            Description <span className="text-text-muted">(optional)</span>
          </span>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            placeholder="e.g. Give 1 tablet after dinner. Check that it was taken."
            className="w-full resize-y rounded-xl border border-border bg-background px-3 py-3 text-sm text-text-primary outline-none transition focus:border-sage"
          />
        </label>

        {/* Task type */}
        {/* Task type */}
<label className="grid gap-1.5 text-sm">
  <span className="text-text-secondary">Task type</span>

  <Dropdown
    value={taskType}
    onChange={(value) => setTaskType(value as TaskType)}
    options={TASK_TYPES}
  />
</label>

        {/* Due date & time */}
        <label className="grid gap-1.5 text-sm">
          <span className="text-text-secondary">Due date & time</span>
          <DateTimePicker value={dueAt} onChange={setDueAt} />
        </label>

       {/* Care recipient */}
<label className="grid gap-1.5 text-sm">
  <span className="text-text-secondary">Care recipient</span>

  <Dropdown
    value={recipientId}
    onChange={setRecipientId}
    disabled={isEditing}
    placeholder="Select care recipient"
    options={recipients.map((recipient) => ({
      value: recipient.id,
      label: recipient.name,
    }))}
  />
</label>

        {/* Assign to */}
       {/* Assign to */}
<label className="grid gap-1.5 text-sm">
  <span className="text-text-secondary">Assign to</span>

  <Dropdown
    value={assignedToId}
    onChange={setAssignedToId}
    placeholder="Nobody"
    options={[
      { value: "", label: "Nobody" },
      ...caregivers.map((caregiver) => ({
        value: caregiver.id,
        label: caregiver.name,
      })),
    ]}
  />
</label>

        {/* Actions */}
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={cancel}
            className="rounded-lg border border-border px-4 py-2.5 text-sm text-text-secondary transition hover:bg-surface-hover"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={submit}
            disabled={!canSubmit}
            className="rounded-lg bg-sage px-4 py-2.5 text-sm font-medium text-background transition hover:bg-sage-hover disabled:cursor-not-allowed disabled:opacity-40"
          >
            {isEditing ? "Save changes" : "Add task"}
          </button>
        </div>

        <p className="text-xs text-text-muted">
          Ctrl + Enter to save · Esc to cancel
        </p>
      </div>
    </motion.div>
  );
}
