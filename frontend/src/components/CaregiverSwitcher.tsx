import { useEffect, useState } from "react";
import {
  CaretDownIcon,
  CheckIcon,
  ArrowClockwiseIcon,
} from "@phosphor-icons/react";
import { AnimatePresence, motion, type Variants } from "framer-motion";
import { useCaregiver } from "../context/CaregiverContext";
import { 
  getCaregiverAvatar, 
  preloadCaregiverAvatars 
} from "../lib/caregiverAvatar";

const menuVariants: Variants = {
  hidden: {
    opacity: 0,
    y: -8,
    scale: 0.97,
  },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      duration: 0.18,
      ease: "easeOut",
      staggerChildren: 0.035,
    },
  },
  exit: {
    opacity: 0,
    y: -5,
    scale: 0.98,
    transition: {
      duration: 0.12,
      ease: "easeIn",
    },
  },
};

const itemVariants: Variants = {
  hidden: {
    opacity: 0,
    y: -4,
  },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.16,
      ease: "easeOut",
    },
  },
};

export function CaregiverSwitcher() {
  const {
    caregivers,
    activeCaregiver,
    setActiveCaregiver,
    loading,
    error,
    refreshCaregivers,
  } = useCaregiver();

  const [open, setOpen] = useState(false);

  useEffect(() => {
  preloadCaregiverAvatars();
}, []);

  if (loading) {
    return (
      <div className="h-11 w-36 animate-pulse rounded-xl bg-elevated sm:w-44" />
    );
  }

  if (error || !activeCaregiver) {
    return (
      <button
        onClick={refreshCaregivers}
        disabled={loading}
        className="flex h-11 items-center gap-2 rounded-xl border border-border px-3 text-sm text-text-secondary transition-colors hover:bg-elevated"
      >
        <ArrowClockwiseIcon size={18} />
        <span>Retry</span>
      </button>
    );
  }

  const activeAvatar = getCaregiverAvatar(activeCaregiver.name);

  return (
    <div className="relative">
      {/* Active caregiver */}
      <button
        type="button"
        onClick={() => setOpen((previous) => !previous)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="flex min-h-11 items-center gap-2 rounded-xl border border-border px-2.5 py-1.5 transition-colors hover:bg-elevated sm:gap-3 sm:px-3"
      >
        <img
          src={activeAvatar.src}
          alt=""
          className="size-8 shrink-0 rounded-full object-cover"
        />

        <span className="max-w-28 truncate text-sm font-medium text-text-primary sm:max-w-none">
          {activeCaregiver.name}
        </span>

        <CaretDownIcon
          size={16}
          className={`shrink-0 text-text-secondary transition-transform duration-200 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      <AnimatePresence>
        {open && (
          <>
            {/* Backdrop */}
            <motion.button
              type="button"
              aria-label="Close caregiver menu"
              className="fixed inset-0 z-40 cursor-default"
              onClick={() => setOpen(false)}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            />

            {/* Dropdown */}
            <motion.div
              role="menu"
              variants={menuVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="absolute right-0 top-full z-50 mt-2 w-64 origin-top-right overflow-hidden rounded-xl border border-border bg-surface p-1.5 shadow-xl"
            >
              <div className="px-3 py-2">
                <p className="text-xs font-medium text-text-muted">
                  SWITCH CAREGIVER
                </p>
              </div>

              <div className="space-y-0.5">
                {caregivers.map((caregiver) => {
                  const isActive = caregiver.id === activeCaregiver.id;
                  const avatar = getCaregiverAvatar(caregiver.name);

                  return (
                    <motion.button
                      key={caregiver.id}
                      type="button"
                      role="menuitem"
                      variants={itemVariants}
                      onClick={() => {
                        setActiveCaregiver(caregiver.id);
                        setOpen(false);
                      }}
                      className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors ${
                        isActive
                          ? "bg-elevated text-text-primary"
                          : "text-text-secondary hover:bg-elevated hover:text-text-primary"
                      }`}
                    >
                      <img
                        src={avatar.src}
                        alt=""
                        className="size-9 shrink-0 rounded-full object-cover"
                      />

                      <span className="min-w-0 flex-1 truncate text-sm font-medium">
                        {caregiver.name}
                      </span>

                      {isActive && (
                        <CheckIcon
                          size={18}
                          weight="bold"
                          className="shrink-0 text-sage"
                        />
                      )}
                    </motion.button>
                  );
                })}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}