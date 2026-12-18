"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  addDays,
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  isToday,
  isValid,
  parseISO,
  setMonth,
  setYear,
  startOfMonth,
  startOfWeek,
  subMonths,
} from "date-fns";
import { AnimatePresence, motion } from "framer-motion";
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Clock } from "lucide-react";
import { useBodyScrollLock } from "@/lib/scrollLock";

const WEEKDAYS = ["M", "T", "W", "T", "F", "S", "S"] as const;
const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

const EVENING_SLOTS = [
  { label: "3:00 PM", value: "15:00" },
  { label: "3:30 PM", value: "15:30" },
  { label: "4:00 PM", value: "16:00" },
  { label: "4:30 PM", value: "16:30" },
  { label: "5:00 PM", value: "17:00" },
  { label: "5:30 PM", value: "17:30" },
  { label: "6:00 PM", value: "18:00" },
  { label: "6:30 PM", value: "18:30" },
  { label: "7:00 PM", value: "19:00" },
  { label: "7:30 PM", value: "19:30" },
  { label: "8:00 PM", value: "20:00" },
  { label: "8:30 PM", value: "20:30" },
  { label: "9:00 PM", value: "21:00" },
  { label: "9:30 PM", value: "21:30" },
  { label: "10:00 PM", value: "22:00" },
  { label: "10:30 PM", value: "22:30" },
  { label: "11:00 PM", value: "23:00" },
  { label: "11:30 PM", value: "23:30" },
];

const DAY_SLOTS = [
  { label: "9:00 AM", value: "09:00" },
  { label: "9:30 AM", value: "09:30" },
  { label: "10:00 AM", value: "10:00" },
  { label: "10:30 AM", value: "10:30" },
  { label: "11:00 AM", value: "11:00" },
  { label: "11:30 AM", value: "11:30" },
  { label: "12:00 PM", value: "12:00" },
  { label: "12:30 PM", value: "12:30" },
  { label: "1:00 PM", value: "13:00" },
  { label: "1:30 PM", value: "13:30" },
  { label: "2:00 PM", value: "14:00" },
  { label: "2:30 PM", value: "14:30" },
  { label: "3:00 PM", value: "15:00" },
  { label: "3:30 PM", value: "15:30" },
  { label: "4:00 PM", value: "16:00" },
  { label: "4:30 PM", value: "16:30" },
  { label: "5:00 PM", value: "17:00" },
  { label: "5:30 PM", value: "17:30" },
];

function parseIsoSafe(iso: string): Date {
  if (iso) {
    const d = parseISO(iso);
    if (isValid(d)) return d;
  }
  return new Date(2026, 11, 25);
}

export function formatTime12Short(value: string): string {
  const [rawH, rawM] = (value || "20:00").split(":").map(Number);
  const h24 = Number.isFinite(rawH) ? Math.min(23, Math.max(0, rawH)) : 20;
  const mins = Number.isFinite(rawM) ? Math.min(59, Math.max(0, rawM)) : 0;
  const period = h24 >= 12 ? "PM" : "AM";
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(mins).padStart(2, "0")} ${period}`;
}

type ActivePanel = null | "date" | "time";
type DateSubView = "days" | "months";

interface BasePickerProps {
  dateValue: string;
  onDateChange: (isoDate: string) => void;
  timeValue?: string;
  onTimeChange?: (hhmm: string) => void;
  includeTime?: boolean;
  ariaLabel?: string;
  className?: string;
}

/**
 * Smooth Dark Date and Time Picker inspired by @kshvbgde (`Smooth Dark Date and Time Picker`).
 * - Joined dark capsule pill smoothly splits into twin pills bridged by a connector dot when opened
 * - Interactive calendar with Monday-first grid, smooth month switcher (`Jan..Dec`), and auto-advance to time slots
 * - 3x6 interactive time slot bento grid with day-stepping chevrons and Daytime/Evening window switch
 */
export function SmoothDateTimePicker({
  dateValue,
  onDateChange,
  timeValue = "20:00",
  onTimeChange,
  includeTime = true,
  ariaLabel = "Choose date and time",
  className = "",
}: BasePickerProps) {
  const [activePanel, setActivePanel] = useState<ActivePanel>(null);
  const [dateSubView, setDateSubView] = useState<DateSubView>("days");
  const [mounted, setMounted] = useState(false);

  const selectedDate = useMemo(() => parseIsoSafe(dateValue), [dateValue]);
  const [viewMonth, setViewMonth] = useState<Date>(() =>
    startOfMonth(selectedDate)
  );

  const [slotWindow, setSlotWindow] = useState<"evening" | "day">(() => {
    const [h] = (timeValue || "20:00").split(":").map(Number);
    return Number.isFinite(h) && h < 15 ? "day" : "evening";
  });

  const triggerWrapRef = useRef<HTMLDivElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const [coords, setCoords] = useState<{
    top: number;
    left: number;
    width: number;
  }>({ top: 0, left: 0, width: 316 });

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    setViewMonth(startOfMonth(selectedDate));
  }, [selectedDate]);

  useEffect(() => {
    const [h] = (timeValue || "20:00").split(":").map(Number);
    if (Number.isFinite(h)) {
      setSlotWindow(h < 15 ? "day" : "evening");
    }
  }, [timeValue]);

  useEffect(() => {
    if (!activePanel) return;

    const updatePosition = () => {
      const wrap = triggerWrapRef.current;
      if (!wrap) return;
      const rect = wrap.getBoundingClientRect();
      const popWidth = Math.min(320, window.innerWidth - 20);
      const popHeight = activePanel === "date" ? 316 : 306;
      const spaceBelow = window.innerHeight - rect.bottom;
      const top =
        spaceBelow < popHeight && rect.top > popHeight
          ? Math.max(12, rect.top - popHeight - 10)
          : Math.min(window.innerHeight - popHeight - 12, rect.bottom + 10);

      // Slide card alignment subtly toward whichever segment pill is active
      const preferredLeft =
        activePanel === "time" && includeTime
          ? rect.right - popWidth + 18
          : rect.left;
      const left = Math.min(
        Math.max(10, preferredLeft),
        Math.max(10, window.innerWidth - popWidth - 10)
      );
      setCoords({ top, left, width: popWidth });
    };

    updatePosition();

    const onMouseDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (triggerWrapRef.current?.contains(t) || popoverRef.current?.contains(t)) {
        return;
      }
      setActivePanel(null);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActivePanel(null);
    };

    document.addEventListener("mousedown", onMouseDown);
    document.addEventListener("keydown", onKeyDown);
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    return () => {
      document.removeEventListener("mousedown", onMouseDown);
      document.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [activePanel, includeTime]);

  const calendarDays = useMemo(() => {
    const start = startOfWeek(startOfMonth(viewMonth), { weekStartsOn: 1 });
    const end = endOfWeek(endOfMonth(viewMonth), { weekStartsOn: 1 });
    const list = eachDayOfInterval({ start, end });
    // Keep crisp 6-row (42-cell) height consistency while flipping months
    while (list.length < 42) {
      list.push(addDays(list[list.length - 1], 1));
    }
    return list;
  }, [viewMonth]);

  const isOpen = activePanel !== null;
  useBodyScrollLock(isOpen);
  const activeSlots = slotWindow === "evening" ? EVENING_SLOTS : DAY_SLOTS;

  function toggleDatePanel() {
    setDateSubView("days");
    setActivePanel((prev) => (prev === "date" ? null : "date"));
  }

  function toggleTimePanel() {
    setActivePanel((prev) => (prev === "time" ? null : "time"));
  }

  return (
    <>
      <div
        ref={triggerWrapRef}
        aria-label={ariaLabel}
        className={`inline-flex max-w-full items-center ${className}`}
      >
        <motion.div
          layout
          transition={{ type: "spring", stiffness: 460, damping: 34 }}
          className={`inline-flex max-w-full items-center ${
            isOpen && includeTime ? "gap-1.5" : "gap-0"
          }`}
        >
          {/* Date Button */}
          <motion.button
            layout
            type="button"
            aria-expanded={activePanel === "date"}
            onClick={toggleDatePanel}
            className={`inline-flex h-[40px] items-center gap-2 border px-3.5 text-xs font-medium tracking-tight transition-colors ${
              includeTime
                ? isOpen
                  ? "rounded-xl"
                  : "rounded-l-xl border-r-black/10 dark:border-r-white/15"
                : "rounded-xl"
            } ${
              activePanel === "date"
                ? "border-accent/60 bg-accent-soft/55 text-accent shadow-sm dark:border-[#6EE7B7]/45 dark:bg-[#1A3327] dark:text-[#6EE7B7]"
                : "border-black/15 bg-surface-card text-ink hover:border-black/25 hover:bg-surface-subtle/60 dark:border-white/15 dark:bg-[#13221B] dark:text-[#F4F1EA] dark:hover:border-white/25 dark:hover:bg-[#1A2D24]"
            }`}
          >
            <CalendarIcon
              className={`h-3.5 w-3.5 shrink-0 ${
                activePanel === "date"
                  ? "text-accent dark:text-[#6EE7B7]"
                  : "text-accent dark:text-[#6EE7B7]"
              }`}
            />
            <span className="whitespace-nowrap">
              {format(selectedDate, "EEE, d MMM")}
            </span>
          </motion.button>

          {/* Animated connector dot when joined control splits */}
          <AnimatePresence>
            {isOpen && includeTime && (
              <motion.span
                aria-hidden="true"
                initial={{ scale: 0, opacity: 0, width: 0 }}
                animate={{ scale: 1, opacity: 1, width: 6 }}
                exit={{ scale: 0, opacity: 0, width: 0 }}
                transition={{ duration: 0.16 }}
                className="inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-accent/45 dark:bg-[#6EE7B7]/45"
              />
            )}
          </AnimatePresence>

          {/* Time Button */}
          {includeTime && (
            <motion.button
              layout
              type="button"
              aria-expanded={activePanel === "time"}
              onClick={toggleTimePanel}
              className={`inline-flex h-[40px] items-center gap-2 border px-3.5 text-xs font-medium tracking-tight transition-colors ${
                isOpen ? "rounded-xl" : "rounded-r-xl border-l-0"
              } ${
                activePanel === "time"
                  ? "border-accent/60 bg-accent-soft/55 text-accent shadow-sm dark:border-[#6EE7B7]/45 dark:bg-[#1A3327] dark:text-[#6EE7B7]"
                  : "border-black/15 bg-surface-card text-ink hover:border-black/25 hover:bg-surface-subtle/60 dark:border-white/15 dark:bg-[#13221B] dark:text-[#F4F1EA] dark:hover:border-white/25 dark:hover:bg-[#1A2D24]"
              }`}
            >
              <Clock
                className={`h-3.5 w-3.5 shrink-0 ${
                  activePanel === "time"
                    ? "text-accent dark:text-[#6EE7B7]"
                    : "text-ink-muted dark:text-[#B8C1BB]"
                }`}
              />
              <span className="whitespace-nowrap font-mono">
                {formatTime12Short(timeValue)}
              </span>
            </motion.button>
          )}
        </motion.div>
      </div>

      {mounted &&
        createPortal(
          <AnimatePresence>
            {activePanel && (
              <motion.div
                ref={popoverRef}
                role="dialog"
                aria-label={ariaLabel}
                initial={{ opacity: 0, y: 6, scale: 0.96, filter: "blur(4px)" }}
                animate={{ opacity: 1, y: 0, scale: 1, left: coords.left, filter: "blur(0px)" }}
                exit={{ opacity: 0, y: 6, scale: 0.96, filter: "blur(4px)" }}
                transition={{
                  type: "spring",
                  stiffness: 420,
                  damping: 32,
                  opacity: { duration: 0.18 },
                  filter: { duration: 0.18 },
                }}
                style={{
                  position: "fixed",
                  top: coords.top,
                  width: coords.width,
                  zIndex: 70,
                }}
                className="overflow-hidden rounded-2xl border border-black/15 bg-surface-card p-4 text-ink shadow-pill select-none dark:border-white/15 dark:bg-[#13221B] dark:text-[#F4F1EA] dark:shadow-2xl"
              >
                <AnimatePresence mode="wait" initial={false}>
                  {activePanel === "date" ? (
                    <motion.div
                      key={`date-${dateSubView}`}
                      initial={{ opacity: 0, scale: 0.97, filter: "blur(3px)" }}
                      animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
                      exit={{ opacity: 0, scale: 0.97, filter: "blur(3px)" }}
                      transition={{ duration: 0.16 }}
                    >
                      {/* Calendar Top Bar */}
                      <div className="mb-3 flex items-center justify-between">
                        <button
                          type="button"
                          onClick={() =>
                            setDateSubView((prev) =>
                              prev === "days" ? "months" : "days"
                            )
                          }
                          className="rounded-lg px-1.5 py-1 text-left text-sm font-semibold tracking-tight text-ink transition-colors hover:bg-surface-subtle dark:text-white dark:hover:bg-white/10"
                        >
                          {dateSubView === "days" ? (
                            <>
                              {format(viewMonth, "MMMM")}{" "}
                              <span className="font-normal text-ink-muted dark:text-white/55">
                                {format(viewMonth, "yyyy")}
                              </span>
                            </>
                          ) : (
                            <span>{format(viewMonth, "yyyy")}</span>
                          )}
                        </button>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            aria-label={
                              dateSubView === "days"
                                ? "Previous month"
                                : "Previous year"
                            }
                            onClick={() =>
                              setViewMonth((m) =>
                                dateSubView === "days"
                                  ? subMonths(m, 1)
                                  : setYear(m, m.getFullYear() - 1)
                              )
                            }
                            className="flex h-7 w-7 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-surface-subtle hover:text-ink dark:text-white/60 dark:hover:bg-white/10 dark:hover:text-white"
                          >
                            <ChevronLeft className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            aria-label={
                              dateSubView === "days"
                                ? "Next month"
                                : "Next year"
                            }
                            onClick={() =>
                              setViewMonth((m) =>
                                dateSubView === "days"
                                  ? addMonths(m, 1)
                                  : setYear(m, m.getFullYear() + 1)
                              )
                            }
                            className="flex h-7 w-7 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-surface-subtle hover:text-ink dark:text-white/60 dark:hover:bg-white/10 dark:hover:text-white"
                          >
                            <ChevronRight className="h-4 w-4" />
                          </button>
                        </div>
                      </div>

                      {dateSubView === "days" ? (
                        <div>
                          <div className="mb-1.5 grid grid-cols-7 text-center font-mono text-[10px] font-medium text-ink-subtle dark:text-white/40">
                            {WEEKDAYS.map((d, i) => (
                              <span key={`${d}-${i}`}>{d}</span>
                            ))}
                          </div>
                          <div className="grid grid-cols-7 gap-y-1 text-center">
                            {calendarDays.map((day) => {
                              const outside = !isSameMonth(day, viewMonth);
                              const active = isSameDay(day, selectedDate);
                              const today = isToday(day);
                              return (
                                <button
                                  key={day.toISOString()}
                                  type="button"
                                  onClick={() => {
                                    onDateChange(format(day, "yyyy-MM-dd"));
                                    if (includeTime) {
                                      setActivePanel("time");
                                    } else {
                                      setActivePanel(null);
                                    }
                                  }}
                                  className={`relative mx-auto flex h-8 w-8 items-center justify-center rounded-lg text-xs font-medium transition-all active:scale-95 ${
                                    active
                                      ? "bg-accent font-semibold text-white ring-1 ring-accent dark:bg-[#1F4A35] dark:text-[#F4F1EA] dark:ring-[#6EE7B7]/40"
                                      : outside
                                        ? "text-ink-subtle/45 hover:bg-surface-subtle hover:text-ink dark:text-white/25 dark:hover:bg-white/5 dark:hover:text-white/55"
                                        : "text-ink hover:bg-surface-subtle dark:text-white/85 dark:hover:bg-white/10 dark:hover:text-white"
                                  }`}
                                >
                                  {format(day, "d")}
                                  {today && (
                                    <span
                                      aria-hidden="true"
                                      className={`absolute bottom-1 h-1 w-1 rounded-full ${
                                        active
                                          ? "bg-white dark:bg-[#6EE7B7]"
                                          : "bg-accent dark:bg-[#6EE7B7]"
                                      }`}
                                    />
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      ) : (
                        <div className="grid grid-cols-3 gap-2 py-2">
                          {MONTHS.map((mLabel, idx) => {
                            const active = viewMonth.getMonth() === idx;
                            return (
                              <button
                                key={mLabel}
                                type="button"
                                onClick={() => {
                                  setViewMonth((curr) => setMonth(curr, idx));
                                  setDateSubView("days");
                                }}
                                className={`h-11 rounded-xl text-xs font-medium transition-all active:scale-95 ${
                                  active
                                    ? "bg-accent font-semibold text-white ring-1 ring-accent dark:bg-[#1F4A35] dark:text-[#F4F1EA] dark:ring-[#6EE7B7]/40"
                                    : "text-ink hover:bg-surface-subtle dark:text-white/75 dark:hover:bg-white/10 dark:hover:text-white"
                                }`}
                              >
                                {mLabel}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </motion.div>
                  ) : (
                    <motion.div
                      key="time-grid"
                      initial={{ opacity: 0, scale: 0.97, filter: "blur(3px)" }}
                      animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
                      exit={{ opacity: 0, scale: 0.97, filter: "blur(3px)" }}
                      transition={{ duration: 0.16 }}
                    >
                      {/* Time View Top Bar with Day Stepper */}
                      <div className="mb-3 flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setDateSubView("days");
                            setActivePanel("date");
                          }}
                          className="truncate rounded-lg px-1.5 py-1 text-left text-sm font-semibold tracking-tight text-ink transition-colors hover:bg-surface-subtle dark:text-white dark:hover:bg-white/10"
                        >
                          {format(selectedDate, "EEEE")}{" "}
                          <span className="font-normal text-ink-muted dark:text-white/55">
                            {format(selectedDate, "d MMMM")}
                          </span>
                        </button>

                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            aria-label="Previous day"
                            onClick={() =>
                              onDateChange(
                                format(addDays(selectedDate, -1), "yyyy-MM-dd")
                              )
                            }
                            className="flex h-7 w-7 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-surface-subtle hover:text-ink dark:text-white/60 dark:hover:bg-white/10 dark:hover:text-white"
                          >
                            <ChevronLeft className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            aria-label="Next day"
                            onClick={() =>
                              onDateChange(
                                format(addDays(selectedDate, 1), "yyyy-MM-dd")
                              )
                            }
                            className="flex h-7 w-7 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-surface-subtle hover:text-ink dark:text-white/60 dark:hover:bg-white/10 dark:hover:text-white"
                          >
                            <ChevronRight className="h-4 w-4" />
                          </button>
                        </div>
                      </div>

                      {/* 3x6 Bento Time Grid */}
                      <div className="grid grid-cols-3 gap-1.5">
                        {activeSlots.map((slot) => {
                          const active = timeValue === slot.value;
                          return (
                            <button
                              key={slot.value}
                              type="button"
                              onClick={() => {
                                onTimeChange?.(slot.value);
                                setActivePanel(null);
                              }}
                              className={`h-8 rounded-lg font-mono text-[11px] font-medium transition-all active:scale-95 ${
                                active
                                  ? "bg-accent font-semibold text-white ring-1 ring-accent dark:bg-[#1F4A35] dark:text-[#F4F1EA] dark:ring-[#6EE7B7]/40"
                                  : "text-ink hover:bg-surface-subtle dark:text-white/75 dark:hover:bg-white/10 dark:hover:text-white"
                              }`}
                            >
                              {slot.label}
                            </button>
                          );
                        })}
                      </div>

                      {/* Morning / Evening Window Switch */}
                      <div className="mt-3 flex items-center justify-between border-t border-black/10 pt-2.5 dark:border-white/10">
                        <div className="inline-flex rounded-lg bg-surface-subtle p-0.5 font-mono text-[10px] dark:bg-[#1A2D24]">
                          <button
                            type="button"
                            onClick={() => setSlotWindow("day")}
                            className={`rounded-md px-2 py-1 transition-colors ${
                              slotWindow === "day"
                                ? "bg-surface-card font-semibold text-ink shadow-sm dark:bg-[#244435] dark:text-white dark:shadow-none"
                                : "text-ink-muted hover:text-ink dark:text-white/55 dark:hover:text-white"
                            }`}
                          >
                            Day (9–5:30)
                          </button>
                          <button
                            type="button"
                            onClick={() => setSlotWindow("evening")}
                            className={`rounded-md px-2 py-1 transition-colors ${
                              slotWindow === "evening"
                                ? "bg-surface-card font-semibold text-ink shadow-sm dark:bg-[#244435] dark:text-white dark:shadow-none"
                                : "text-ink-muted hover:text-ink dark:text-white/55 dark:hover:text-white"
                            }`}
                          >
                            Evening (3–11:30)
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => setActivePanel(null)}
                          className="font-mono text-[11px] text-ink-muted hover:text-ink dark:text-white/60 dark:hover:text-white"
                        >
                          Close
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </>
  );
}

/**
 * Date-only variant of Smooth Dark Date Picker (e.g. Shipping Deadline).
 */
export function SmoothDatePicker({
  value,
  onChange,
  ariaLabel = "Choose date",
  className = "",
}: {
  value: string;
  onChange: (isoDate: string) => void;
  ariaLabel?: string;
  className?: string;
}) {
  return (
    <SmoothDateTimePicker
      dateValue={value}
      onDateChange={onChange}
      includeTime={false}
      ariaLabel={ariaLabel}
      className={className}
    />
  );
}
