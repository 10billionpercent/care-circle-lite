import { useEffect, useState } from "react";
import { CaretLeftIcon, CaretRightIcon, CalendarBlankIcon, CheckCircleIcon, PencilSimpleIcon } from "@phosphor-icons/react";
import { AnimatePresence, motion } from "framer-motion";
import type { Task, CareRecipient, Caregiver } from "../types";
import { formatDueDate } from "../lib/utils";
import { getCaregiverAvatar } from "../lib/caregiverAvatar";

type SectionProps = {
  title: string;
  tasks: Task[];
  color: string;
  caregivers: Caregiver[];
  recipients: CareRecipient[];
  onEdit: (task: Task) => void;
  onComplete: (task: Task) => void;
};

export default function TaskSection({
  title,
  tasks,
  color,
  caregivers,
  recipients,
  onEdit,
  onComplete,
}: SectionProps) {
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    setCurrentIndex((current) =>
      Math.min(current, Math.max(tasks.length - 1, 0))
    );
  }, [tasks.length]);

  const task = tasks[currentIndex];

  const assignedCaregiver = task
    ? caregivers.find((caregiver) => caregiver.id === task.assigned_to_id)
    : undefined;

  const completedCaregiver = task
  ? caregivers.find((caregiver) => caregiver.id === task.completed_by_id)
  : undefined;

  const recipient = task
    ? recipients.find((recipient) => recipient.id === task.recipient_id)
    : undefined;

  function previous() {
    setCurrentIndex((current) => Math.max(0, current - 1));
  }

  function next() {
    setCurrentIndex((current) =>
      Math.min(tasks.length - 1, current + 1)
    );
  }

  return (
    <section
      className="overflow-hidden rounded-2xl border border-border bg-surface"
      style={{ borderTopColor: color, borderTopWidth: 3 }}
    >
      <header className="flex min-h-[68px] items-center justify-between gap-3 border-b border-border px-4 py-3 sm:px-5">
        <h2 className="font-display text-xl text-text-primary">{title}</h2>

        {task && (
          <div className="flex shrink-0 items-center gap-1.5 rounded-xl border border-border-subtle bg-background p-1">
            <button
              type="button"
              onClick={previous}
              disabled={currentIndex === 0}
              aria-label="Previous task"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-text-secondary transition hover:bg-surface-hover disabled:cursor-not-allowed disabled:opacity-30"
            >
              <CaretLeftIcon size={17} />
            </button>

            <span className="min-w-[42px] text-center text-xs tabular-nums text-text-secondary">
              {currentIndex + 1}
              <span className="mx-1 text-text-muted">/</span>
              {tasks.length}
            </span>

            <button
              type="button"
              onClick={next}
              disabled={currentIndex >= tasks.length - 1}
              aria-label="Next task"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-text-secondary transition hover:bg-surface-hover disabled:cursor-not-allowed disabled:opacity-30"
            >
              <CaretRightIcon size={17} />
            </button>
          </div>
        )}
      </header>

      <div className="p-3 sm:p-4">
        {!task ? (
          <p className="py-8 text-center text-sm text-text-muted">
            Nothing here right now.
          </p>
        ) : (
          <>
            <AnimatePresence mode="wait">
              <motion.article
                key={task.id}
                initial={{ opacity: 0, x: 24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -24 }}
                transition={{ duration: 0.18 }}
                drag="x"
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={0.12}
                onDragEnd={(_, info) => {
                  if (info.offset.x < -60) next();
                  if (info.offset.x > 60) previous();
                }}
                className="touch-pan-y rounded-xl border border-border-subtle bg-background p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="break-words font-medium text-text-primary">
                      {task.title}
                    </h3>

                    {task.description && (
                      <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-text-secondary">
                        {task.description}
                      </p>
                    )}

                    {recipient && (
                      <p className="mt-2 text-xs text-text-muted">
                        For {recipient.name}
                      </p>
                    )}
                  </div>

                  <span className="shrink-0 rounded-md bg-surface-elevated px-2 py-1 text-xs capitalize text-text-secondary">
                    {task.task_type.replace("_", " ")}
                  </span>
                </div>

                <div className="mt-4 grid gap-2 text-xs text-text-secondary">
                  <span className="inline-flex items-start gap-1.5">
                    <CalendarBlankIcon size={14} className="mt-0.5 shrink-0" />
                    {formatDueDate(task.due_at)}
                  </span>

                 <span className="inline-flex items-center gap-2">
  {assignedCaregiver ? (
    <>
      <img
        src={getCaregiverAvatar(assignedCaregiver.name).src}
        alt=""
        className="h-6 w-6 shrink-0 rounded-full border border-border object-cover"
      />
      <span>Assigned to {assignedCaregiver.name}</span>
    </>
  ) : (
    <span className="text-text-muted">Assigned to nobody</span>
  )}
</span>

{task.status === "completed" && completedCaregiver && (
  <span className="inline-flex items-center gap-2">
    <img
      src={getCaregiverAvatar(completedCaregiver.name).src}
      alt=""
      className="h-6 w-6 shrink-0 rounded-full border border-border object-cover"
    />
    <span>Completed by {completedCaregiver.name}</span>
  </span>
)}
                </div>
                  {task.status !== "completed" && (
                <div className="mt-3 flex justify-end gap-2 border-t border-border-subtle pt-3">
                       <button
                    onClick={() => onEdit(task)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-sm text-text-secondary transition hover:bg-surface-hover hover:text-text-primary"
                  >
                    <PencilSimpleIcon size={14} />
                    Edit
                  </button>

                    <button
                      onClick={() => onComplete(task)}
                      className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm text-background bg-sage font-medium transition hover:bg-surface-hover hover:text-sage"
                    >
                      <CheckCircleIcon size={16} />
                      Complete
                    </button>


               
                </div>
                                  )}
              </motion.article>
            </AnimatePresence>

            <p className="mt-2 text-center text-xs text-text-muted sm:hidden">
              Swipe to browse tasks
            </p>
          </>
        )}
      </div>
    </section>
  );
}
