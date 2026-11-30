
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CaretDownIcon, CheckIcon } from "@phosphor-icons/react";

export type DropdownOption = {
  value: string;
  label: string;
};

type Props = {
  value: string;
  options: DropdownOption[];
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
};

export default function Dropdown({
  value,
  options,
  onChange,
  placeholder = "Select an option",
  disabled = false,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);

  const selectedOption = options.find((option) => option.value === value);

  useEffect(() => {
    if (!open) return;

    function handleClickOutside(event: MouseEvent) {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  function selectOption(option: DropdownOption) {
    onChange(option.value);
    setOpen(false);
  }

  return (
    <div ref={containerRef} className="relative w-full">
      {/* Trigger */}
      <button
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
        className={`flex min-h-11 w-full items-center justify-between gap-3 rounded-xl border border-border bg-background px-3 text-left text-sm outline-none transition ${
          open
            ? "border-sage"
            : "hover:border-sage/60"
        } ${
          disabled
            ? "cursor-not-allowed opacity-60"
            : "cursor-pointer"
        }`}
      >
        <span
          className={`min-w-0 truncate ${
            selectedOption
              ? "text-text-primary"
              : "text-text-muted"
          }`}
        >
          {selectedOption?.label ?? placeholder}
        </span>

        <CaretDownIcon
          size={17}
          className={`shrink-0 text-text-secondary transition-transform duration-200 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

     {/* Options */}
<AnimatePresence>
  {open && !disabled && (
    <motion.div
      initial={{ opacity: 0, y: -5, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -5, scale: 0.98 }}
      transition={{ duration: 0.15 }}
      role="listbox"
      className="absolute left-0 right-0 top-full z-50 mt-2 max-h-60 overflow-y-auto rounded-xl border border-border bg-surface p-1.5 shadow-xl shadow-black/20"
    >
      {options.map((option) => {
        const isSelected = option.value === value;

        return (
          <button
            key={option.value}
            type="button"
            role="option"
            aria-selected={isSelected}
            onClick={() => selectOption(option)}
            className={`flex w-full items-center rounded-lg px-3 py-2.5 text-left text-sm transition ${
              isSelected
                ? "bg-sage text-background font-medium"
                : "text-text-primary hover:bg-surface-hover"
            }`}
          >
            <span className="truncate">{option.label}</span>
          </button>
        );
      })}
    </motion.div>
  )}
</AnimatePresence>
    </div>
  );
}
