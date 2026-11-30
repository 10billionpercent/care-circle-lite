import { AnimatePresence, motion } from "framer-motion";
import {
  CheckCircleIcon,
  WarningCircleIcon,
  XIcon,
} from "@phosphor-icons/react";

type ToastProps = {
  message: string;
  type: "success" | "error";
  onClose: () => void;
};

export function Toast({ message, type, onClose }: ToastProps) {
  const isSuccess = type === "success";

  return (
    <AnimatePresence>
      {message && (
        <motion.div
          key="toast"
          initial={{ opacity: 0, y: -12, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -8, scale: 0.96 }}
          transition={{ duration: 0.2 }}
          className={`fixed right-4 top-10 z-[100] flex max-w-[calc(100vw-2rem)] items-start gap-3 rounded-xl border bg-surface px-4 py-3 shadow-xl sm:right-6 sm:top-6 sm:max-w-md ${
            isSuccess ? "border-sage" : "border-red-400"
          }`}
        >
          {isSuccess ? (
            <CheckCircleIcon
              size={20}
              weight="fill"
              className="mt-0.5 shrink-0 text-sage"
            />
          ) : (
            <WarningCircleIcon
              size={20}
              weight="fill"
              className="mt-0.5 shrink-0 text-red-400"
            />
          )}

          <p className="min-w-0 flex-1 text-sm leading-relaxed text-text-primary">
            {message}
          </p>

          <button
            type="button"
            onClick={onClose}
            aria-label="Dismiss notification"
            className="shrink-0 rounded-md p-1 text-text-muted transition hover:bg-surface-hover hover:text-text-primary"
          >
            <XIcon size={16} />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}