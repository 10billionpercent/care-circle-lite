
import { useEffect, useRef, useState } from "react";
import {
  CalendarBlankIcon,
  CaretDownIcon,
  CaretLeftIcon,
  CaretRightIcon,
  ClockIcon,
} from "@phosphor-icons/react";
import { createPortal } from "react-dom";

type DateTimePickerProps = {
  value: string;
  onChange: (value: string) => void;
};

function getDaysInMonth(year: number, month: number) {
  const startWeekday = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const days: (number | null)[] = [];

  for (let i = 0; i < startWeekday; i++) days.push(null);
  for (let i = 1; i <= daysInMonth; i++) days.push(i);

  return days;
}

function getDateParts(value: string) {
  if (!value) {
    const now = new Date();

    return {
      year: now.getFullYear(),
      month: now.getMonth(),
      day: now.getDate(),
      hour: String(now.getHours()).padStart(2, "0"),
      minute: String(now.getMinutes()).padStart(2, "0"),
    };
  }

  const [datePart, timePart = "00:00"] = value.split("T");
  const [year, month, day] = datePart.split("-").map(Number);
  const [hour = "00", minute = "00"] = timePart.split(":");

  return {
    year,
    month: month - 1,
    day,
    hour,
    minute,
  };
}

function formatDisplay(value: string) {
  const { year, month, day, hour, minute } = getDateParts(value);
  const date = new Date(year, month, day);

  return `${date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  })} · ${hour}:${minute}`;
}

export default function DateTimePicker({
  value,
  onChange,
}: DateTimePickerProps) {
  const pickerRef = useRef<HTMLDivElement>(null);
const popupRef = useRef<HTMLDivElement>(null);

  const [showPicker, setShowPicker] = useState(false);
  const [activeTab, setActiveTab] = useState<"date" | "time">("date");

  const parts = getDateParts(value);
  const [hourInput, setHourInput] = useState(parts.hour);
  const [minuteInput, setMinuteInput] = useState(parts.minute);
  const now = new Date();
now.setSeconds(0, 0);

const isPastDateTime = Boolean(value && new Date(value) < now);
  const isHourValid =
  hourInput.length === 2 &&
  Number(hourInput) >= 0 &&
  Number(hourInput) <= 23;

const isMinuteValid =
  minuteInput.length === 2 &&
  Number(minuteInput) >= 0 &&
  Number(minuteInput) <= 59;

const isTimeInvalid =
  hourInput.length > 0 &&
  minuteInput.length > 0 &&
  (!isHourValid || !isMinuteValid);

  const [calendarMonth, setCalendarMonth] = useState(
    () => new Date(parts.year, parts.month, 1)
  );

  const days = getDaysInMonth(
    calendarMonth.getFullYear(),
    calendarMonth.getMonth()
  );

  useEffect(() => {
    if (!showPicker) return;

    function handleClickOutside(event: MouseEvent) {
  const target = event.target as Node;

  const clickedInsidePicker = pickerRef.current?.contains(target);
  const clickedInsidePopup = popupRef.current?.contains(target);

  if (!clickedInsidePicker && !clickedInsidePopup) {
    setShowPicker(false);
  }
}

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setShowPicker(false);
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [showPicker]);

  useEffect(() => {
    if (showPicker) {
      setCalendarMonth(new Date(parts.year, parts.month, 1));
    }
  }, [showPicker]);

  useEffect(() => {
  setHourInput(parts.hour);
  setMinuteInput(parts.minute);
}, [parts.hour, parts.minute]);

  function updateDate(year: number, month: number, day: number) {
    const datePart = `${year}-${String(month + 1).padStart(2, "0")}-${String(
      day
    ).padStart(2, "0")}`;

    onChange(`${datePart}T${parts.hour}:${parts.minute}`);
  }

  function updateTime(hour: string, minute: string) {
    const datePart = `${String(parts.year).padStart(4, "0")}-${String(
      parts.month + 1
    ).padStart(2, "0")}-${String(parts.day).padStart(2, "0")}`;

    onChange(`${datePart}T${hour}:${minute}`);
  }

  function changeMonth(direction: number) {
    setCalendarMonth(
      (current) =>
        new Date(current.getFullYear(), current.getMonth() + direction, 1)
    );
  }

  const isToday = (day: number) => {
    const today = new Date();

    return (
      today.getFullYear() === calendarMonth.getFullYear() &&
      today.getMonth() === calendarMonth.getMonth() &&
      today.getDate() === day
    );
  };

  const isSelected = (day: number) =>
    parts.year === calendarMonth.getFullYear() &&
    parts.month === calendarMonth.getMonth() &&
    parts.day === day;

  return (
    <div ref={pickerRef}>
      {/* Trigger */}
      <button
        type="button"
        onClick={() => setShowPicker((open) => !open)}
        className={`flex min-h-11 w-full items-center justify-between gap-3 rounded-lg border border-border bg-background px-3 text-left text-text-primary outline-none transition hover:border-sage focus:border-sage ${
          showPicker ? "border-sage" : ""
        }`}
      >
        <span className="flex min-w-0 items-center gap-2 truncate">
          <span className="truncate">{formatDisplay(value)}</span>
        </span>

        <CalendarBlankIcon
          size={16}
          className={`shrink-0 text-text-secondary transition-transform ${
            showPicker ? "rotate-180" : ""
          }`}
        />
      </button>

{isPastDateTime && !showPicker && (
  <p className="mt-2 text-sm text-red-400">
    This date and time has already passed.
  </p>
)}

      {/* Centered popup */}
      {showPicker &&
  createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black/50"
            onClick={() => setShowPicker(false)}
          />

          {/* Picker */}
<div
  ref={popupRef}
  className="relative z-10 w-[min(360px,100%)] max-h-[calc(100dvh-2rem)] overflow-hidden rounded-2xl border border-border bg-surface p-3 shadow-2xl"
>            {/* Tabs */}
            <div className="mb-3 grid grid-cols-2 rounded-xl border border-border bg-background p-1">
              <button
                type="button"
                onClick={() => setActiveTab("date")}
                className={`flex items-center justify-center gap-2 rounded-lg py-2 text-sm font-medium transition ${
                  activeTab === "date"
                    ? "bg-surface-hover text-text-primary"
                    : "text-text-muted hover:text-text-primary"
                }`}
              >
                <CalendarBlankIcon size={16} />
                Date
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("time")}
                className={`flex items-center justify-center gap-2 rounded-lg py-2 text-sm font-medium transition ${
                  activeTab === "time"
                    ? "bg-surface-hover text-text-primary"
                    : "text-text-muted hover:text-text-primary"
                }`}
              >
                <ClockIcon size={16} />
                Time
              </button>
            </div>

            {/* DATE TAB */}
            {activeTab === "date" && (
              <div className="overflow-y-auto">
                <div className="mb-3 flex items-center justify-between">
                  <span className="font-medium text-text-primary">
                    {calendarMonth.toLocaleDateString("en-US", {
                      month: "long",
                      year: "numeric",
                    })}
                  </span>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => changeMonth(-1)}
                      aria-label="Previous month"
                      className="rounded-lg p-1.5 text-text-secondary transition hover:bg-surface-hover hover:text-text-primary"
                    >
                      <CaretLeftIcon size={18} />
                    </button>

                    <button
                      type="button"
                      onClick={() => changeMonth(1)}
                      aria-label="Next month"
                      className="rounded-lg p-1.5 text-text-secondary transition hover:bg-surface-hover hover:text-text-primary"
                    >
                      <CaretRightIcon size={18} />
                    </button>
                  </div>
                </div>

                {/* Weekdays */}
                <div className="mb-1 grid grid-cols-7 text-center text-[11px] text-text-muted">
                  {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((day) => (
                    <span key={day} className="py-1">
                      {day}
                    </span>
                  ))}
                </div>

                {/* Calendar */}
                <div className="grid grid-cols-7 gap-1">
                  {days.map((day, index) => {
                    if (day === null) {
                      return <div key={`empty-${index}`} />;
                    }

                    return (
                      <button
                        key={index}
                        type="button"
                        onClick={() =>
                          updateDate(
                            calendarMonth.getFullYear(),
                            calendarMonth.getMonth(),
                            day
                          )
                        }
                        className={`flex aspect-square items-center justify-center rounded-lg text-sm transition ${
                          isSelected(day)
                            ? "bg-sage font-medium text-background"
                            : isToday(day)
                              ? "border border-sage text-sage"
                              : "text-text-primary hover:bg-surface-hover"
                        }`}
                      >
                        {day}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

           {/* TIME TAB */}
{activeTab === "time" && (
  <div className="py-2">
    <p className="mb-3 text-sm text-text-secondary">
      Choose a time for this task
    </p>

    <div className="grid grid-cols-2 gap-3">
      {/* Hours */}
      <div>
        <label className="mb-1.5 block text-xs font-medium text-text-muted">
          Hour
        </label>

        <input
          type="text"
          inputMode="numeric"
          maxLength={2}
          value={hourInput}
          placeholder="HH"
          onChange={(e) => {
  const digits = e.target.value.replace(/\D/g, "").slice(0, 2);
  setHourInput(digits);

  if (
    digits.length === 2 &&
    Number(digits) >= 0 &&
    Number(digits) <= 23 &&
    isMinuteValid
  ) {
    updateTime(digits, minuteInput);
  }
}}
          onBlur={() => {
            if (hourInput === "") {
              setHourInput(parts.hour);
              return;
            }

            const hour = Number(hourInput);

            if (hour >= 0 && hour <= 23) {
              const normalized = hourInput.padStart(2, "0");
              setHourInput(normalized);
              updateTime(normalized, parts.minute);
            } else {
              setHourInput(parts.hour);
            }
          }}
          className="min-h-12 w-full rounded-xl border border-border bg-background px-3 text-center text-2xl font-medium tracking-widest text-text-primary outline-none transition focus:border-sage"
        />
      </div>

      {/* Minutes */}
      <div>
        <label className="mb-1.5 block text-xs font-medium text-text-muted">
          Minute
        </label>

        <input
          type="text"
          inputMode="numeric"
          maxLength={2}
          value={minuteInput}
          placeholder="MM"
         onChange={(e) => {
  const digits = e.target.value.replace(/\D/g, "").slice(0, 2);
  setMinuteInput(digits);

  if (
    digits.length === 2 &&
    Number(digits) >= 0 &&
    Number(digits) <= 59 &&
    isHourValid
  ) {
    updateTime(hourInput, digits);
  }
}}
          onBlur={() => {
            if (minuteInput === "") {
              setMinuteInput(parts.minute);
              return;
            }

            const minute = Number(minuteInput);

            if (minute >= 0 && minute <= 59) {
              const normalized = minuteInput.padStart(2, "0");
              setMinuteInput(normalized);
              updateTime(parts.hour, normalized);
            } else {
              setMinuteInput(parts.minute);
            }
          }}
          className="min-h-12 w-full rounded-xl border border-border bg-background px-3 text-center text-2xl font-medium tracking-widest text-text-primary outline-none transition focus:border-sage"
        />
      </div>
    </div>
          {isTimeInvalid && (
  <p className="mt-2 text-xs text-red-400">
    Time must be between 00:00 and 23:59.
  </p>
)}

    {/* Quick picks */}
    <div className="mt-4">
      <p className="mb-2 text-xs font-medium text-text-muted">
        QUICK PICKS
      </p>

      <div className="grid grid-cols-4 gap-1.5">
        {["08:00", "12:00", "18:00", "21:00"].map((time) => {
          const [hour, minute] = time.split(":");

          const selected =
            parts.hour === hour && parts.minute === minute;

          return (
            <button
              key={time}
              type="button"
              onClick={() => {
                updateTime(hour, minute);
                setHourInput(hour);
                setMinuteInput(minute);
              }}
              className={`rounded-lg border py-2 text-xs transition ${
                selected
                  ? "border-sage bg-sage/15 text-sage"
                  : "border-border text-text-secondary hover:bg-surface-hover hover:text-text-primary"
              }`}
            >
              {time}
            </button>
          );
        })}
      </div>
    </div>
  </div>
)}

{isPastDateTime && (
  <p className="mb-3 text-s text-red-400">
    This date and time has already passed.
  </p>
)}

            {/* Footer */}
            <div className="mt-3 border-t border-border pt-3">
              <div className="mb-3 flex items-center justify-between gap-2 text-xs text-text-muted">
                <span>Selected</span>
                <span className="truncate font-medium text-text-primary">
                  {formatDisplay(value)}
                </span>
              </div>

             <button
  type="button"
  disabled={isTimeInvalid}
  onClick={() => setShowPicker(false)}
  className="w-full rounded-lg bg-sage py-2.5 text-sm font-medium text-background transition hover:bg-sage-hover disabled:cursor-not-allowed disabled:opacity-40"
>
  Done
</button>
            </div>
          </div>
        </div>
          </div>,
    document.body
  )}
    </div>
  );
}
