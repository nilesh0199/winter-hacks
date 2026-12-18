"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  ChevronDown,
  Globe2,
  Plus,
  RefreshCw,
  Repeat,
  Sparkles,
  X,
} from "lucide-react";
import {
  DEFAULT_CURRENCY,
  DEFAULT_TIMEZONE,
  formatBudget,
  formatDateShort,
  getTimezoneOption,
  SUPPORTED_CURRENCIES,
  TIMEZONE_OPTIONS,
  validateExchangeDates,
} from "@/lib/currencies";
import { saveRecentExchange } from "@/lib/recentExchanges";
import { HoldToConfirmButton } from "./ui/HoldToConfirmButton";
import {
  formatTime12Short,
  SmoothDatePicker,
  SmoothDateTimePicker,
} from "./ui/SmoothDateTimePicker";
import { SegmentedPillTabs } from "./ui/TapPillNav";

interface DraftPerson {
  name: string;
  city: string;
  timezone: string;
}

const TEMPLATES: Array<{
  id: string;
  label: string;
  title: string;
  budget: string;
  currency: string;
  people: DraftPerson[];
}> = [
  {
    id: "remote-6",
    label: "Remote Team (6)",
    title: "Remote Winter Gift Exchange",
    budget: "1000",
    currency: "INR",
    people: [
      { name: "Aarav", city: "Bengaluru", timezone: "Asia/Kolkata" },
      { name: "Diya", city: "Mumbai", timezone: "Asia/Kolkata" },
      { name: "Rohan", city: "Delhi NCR", timezone: "Asia/Kolkata" },
      { name: "Maya", city: "Dubai", timezone: "Asia/Dubai" },
      { name: "Liam", city: "London", timezone: "Europe/London" },
      { name: "Ananya", city: "Toronto", timezone: "America/Toronto" },
    ],
  },
  {
    id: "friends-5",
    label: "Friends (5)",
    title: "College Friends Secret Santa",
    budget: "750",
    currency: "INR",
    people: [
      { name: "Kabir", city: "Pune", timezone: "Asia/Kolkata" },
      { name: "Meera", city: "Bengaluru", timezone: "Asia/Kolkata" },
      { name: "Zoya", city: "Hyderabad", timezone: "Asia/Kolkata" },
      { name: "Dev", city: "Mumbai", timezone: "Asia/Kolkata" },
      { name: "Ishaan", city: "Singapore", timezone: "Asia/Singapore" },
    ],
  },
  {
    id: "family-4",
    label: "Family (4)",
    title: "Year-End Family Exchange",
    budget: "1500",
    currency: "INR",
    people: [
      { name: "Nisha", city: "Jaipur", timezone: "Asia/Kolkata" },
      { name: "Arjun", city: "Bengaluru", timezone: "Asia/Kolkata" },
      { name: "Priya", city: "London", timezone: "Europe/London" },
      { name: "Vikram", city: "New York", timezone: "America/New_York" },
    ],
  },
];

export function CreateExchangeForm() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [budgetAmount, setBudgetAmount] = useState("1000");
  const [currency, setCurrency] = useState(DEFAULT_CURRENCY);
  const [shippingDeadline, setShippingDeadline] = useState("2026-12-15");
  const [exchangeDate, setExchangeDate] = useState("2026-12-25");
  const [exchangeTime, setExchangeTime] = useState("20:00");
  const [hostTimezone, setHostTimezone] = useState(DEFAULT_TIMEZONE);
  const [minCycleLength, setMinCycleLength] = useState<2 | 3>(3);
  const [organizerPin, setOrganizerPin] = useState("");
  const [scheduleOpen, setScheduleOpen] = useState(false);

  const [participants, setParticipants] = useState<DraftPerson[]>([
    { name: "Aarav", city: "Bengaluru", timezone: DEFAULT_TIMEZONE },
    { name: "Diya", city: "Mumbai", timezone: DEFAULT_TIMEZONE },
    { name: "Liam", city: "London", timezone: "Europe/London" },
  ]);
  const [nameDraft, setNameDraft] = useState("");
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function applyTemplate(tpl: (typeof TEMPLATES)[number]) {
    setTitle(tpl.title);
    setBudgetAmount(tpl.budget);
    setCurrency(tpl.currency);
    setHostTimezone("Asia/Kolkata");
    setMinCycleLength(3);
    setParticipants(tpl.people);
    setEditingIndex(null);
    setError(null);
  }

  function addChipPerson() {
    const trimmed = nameDraft.trim();
    if (!trimmed) return;
    setParticipants((prev) => [
      ...prev,
      { name: trimmed, city: "", timezone: hostTimezone },
    ]);
    setNameDraft("");
    setError(null);
  }

  function removePerson(index: number) {
    setParticipants((prev) => prev.filter((_, i) => i !== index));
    if (editingIndex === index) setEditingIndex(null);
    else if (editingIndex !== null && editingIndex > index) {
      setEditingIndex(editingIndex - 1);
    }
  }

  function updatePerson(index: number, patch: Partial<DraftPerson>) {
    setParticipants((prev) =>
      prev.map((row, i) => (i === index ? { ...row, ...patch } : row))
    );
  }

  async function createExchange(): Promise<boolean> {
    setError(null);
    const cleaned = participants.filter((p) => p.name.trim().length > 0);
    if (!title.trim()) {
      setError("Please give your exchange a title.");
      return false;
    }
    const dateError = validateExchangeDates(shippingDeadline, exchangeDate);
    if (dateError) {
      setScheduleOpen(true);
      setError(dateError);
      return false;
    }
    if (cleaned.length < 3 && minCycleLength === 3) {
      setError(
        "Add at least 3 participants (or allow mutual swaps for 2-person groups)."
      );
      return false;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/exchanges", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          budgetAmount: Number(budgetAmount) || 1000,
          currency,
          shippingDeadline,
          exchangeDate,
          exchangeTime,
          hostTimezone,
          minCycleLength,
          organizerPin: organizerPin.trim() || undefined,
          participants: cleaned,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not create exchange.");
        setSubmitting(false);
        return false;
      }
      saveRecentExchange({
        id: data.id,
        title: data.title,
        joinCode: data.joinCode,
        role: "organizer",
        path: `/e/${data.organizerCode}`,
        updatedAt: new Date().toISOString(),
      });
      router.push(`/e/${data.organizerCode}`);
      return true;
    } catch {
      setError("Network error creating exchange.");
      setSubmitting(false);
      return false;
    }
  }

  const hostTzShort =
    getTimezoneOption(hostTimezone).shortLabel.split(" ")[0];
  const validParticipants = participants.filter((p) => p.name.trim().length > 0);
  const scheduleDateError = validateExchangeDates(shippingDeadline, exchangeDate);

  return (
    <form
      onSubmit={(e) => e.preventDefault()}
      className="min-w-0 rounded-xl border border-black/15 bg-white p-5 sm:p-7"
    >
      <div className="border-b border-black/10 pb-4">
        <h2 className="font-serif text-2xl font-medium tracking-tight text-ink">
          Start a private exchange
        </h2>
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <span className="mr-1 inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-ink-muted">
            <Sparkles className="h-3 w-3 text-accent" />
            Starter groups:
          </span>
          {TEMPLATES.map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              onClick={() => applyTemplate(tpl)}
              className="rounded-full border border-black/10 bg-surface px-2.5 py-1 text-xs font-medium text-ink-muted transition-colors hover:border-accent/40 hover:text-ink"
            >
              {tpl.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="block text-xs font-medium uppercase tracking-wider text-ink-muted">
            Exchange Title
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. College Crew Secret Santa 2026"
            className="mt-1.5 w-full rounded-xl border border-black/10 bg-surface px-3.5 py-2.5 text-sm text-ink outline-none transition-colors focus:border-accent"
          />
        </div>

        <div>
          <label className="block text-xs font-medium uppercase tracking-wider text-ink-muted">
            Budget &amp; Currency
          </label>
          <div className="mt-1.5 flex gap-2">
            <select
              value={currency}
              onChange={(e) => {
                const nextCode = e.target.value;
                setCurrency(nextCode);
                const opt = SUPPORTED_CURRENCIES.find((c) => c.code === nextCode);
                if (opt) setBudgetAmount(String(opt.defaultBudget));
              }}
              className="min-w-[112px] shrink-0 whitespace-nowrap rounded-xl border border-black/10 bg-surface px-3 py-2.5 text-sm font-medium text-ink outline-none focus:border-accent"
            >
              {SUPPORTED_CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code} ({c.symbol})
                </option>
              ))}
            </select>
            <input
              type="number"
              min={1}
              value={budgetAmount}
              onChange={(e) => setBudgetAmount(e.target.value)}
              className="min-w-0 w-full rounded-xl border border-black/10 bg-surface px-3.5 py-2.5 text-sm text-ink outline-none focus:border-accent"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium uppercase tracking-wider text-ink-muted">
            Matching Mode
          </label>
          <div className="mt-1.5">
            <SegmentedPillTabs<"3" | "2">
              items={[
                {
                  id: "3",
                  label: "No A ↔ B",
                  icon: <RefreshCw className="h-3.5 w-3.5" />,
                },
                {
                  id: "2",
                  label: "Any cycle",
                  icon: <Repeat className="h-3.5 w-3.5" />,
                },
              ]}
              activeId={String(minCycleLength) as "3" | "2"}
              onChange={(val) => setMinCycleLength(val === "3" ? 3 : 2)}
              className="w-full justify-between"
            />
          </div>
        </div>
      </div>

      {/* Collapsible Calendar, Wheel Time & Recovery Drawer */}
      <div className="mt-4 min-w-0 rounded-xl border border-black/10 bg-surface">
        <button
          type="button"
          onClick={() => setScheduleOpen((v) => !v)}
          aria-expanded={scheduleOpen}
          className="flex w-full min-w-0 items-center justify-between gap-2 px-3.5 py-2.5 text-left text-xs transition-colors hover:text-ink"
        >
          <span className="min-w-0 flex-1 truncate font-medium text-ink">
            Schedule &amp; timezone:{" "}
            <span className="font-mono font-normal text-ink-muted">
              Ship {formatDateShort(shippingDeadline)} · Open{" "}
              {formatDateShort(exchangeDate)}, {formatTime12Short(exchangeTime)}{" "}
              {hostTzShort}
            </span>
          </span>
          <span className="inline-flex shrink-0 items-center gap-1 font-mono text-[11px] text-accent">
            {scheduleOpen ? "Hide" : "Edit"}
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform duration-200 ${
                scheduleOpen ? "rotate-180" : ""
              }`}
            />
          </span>
        </button>

        <AnimatePresence initial={false}>
          {scheduleOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden border-t border-black/10"
            >
              <div className="grid gap-3.5 p-3.5 sm:grid-cols-[auto_1fr]">
                <div>
                  <label className="mb-1.5 block font-mono text-[10px] font-medium uppercase tracking-wider text-ink-muted">
                    Shipping Deadline
                  </label>
                  <SmoothDatePicker
                    value={shippingDeadline}
                    onChange={(val) => {
                      setShippingDeadline(val);
                      setError(null);
                    }}
                    ariaLabel="Shipping deadline"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block font-mono text-[10px] font-medium uppercase tracking-wider text-ink-muted">
                    Gift Open / Call
                  </label>
                  <SmoothDateTimePicker
                    dateValue={exchangeDate}
                    timeValue={exchangeTime}
                    onDateChange={(val) => {
                      setExchangeDate(val);
                      setError(null);
                    }}
                    onTimeChange={setExchangeTime}
                    ariaLabel="Gift open date and time"
                  />
                </div>

                {scheduleDateError && (
                  <p className="sm:col-span-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-danger dark:border-red-500/30 dark:bg-red-950/40">
                    {scheduleDateError}
                  </p>
                )}

                <div className="sm:col-span-2">
                  <label className="mb-1.5 block font-mono text-[10px] font-medium uppercase tracking-wider text-ink-muted">
                    Host Timezone
                  </label>
                  <select
                    value={hostTimezone}
                    onChange={(e) => setHostTimezone(e.target.value)}
                    className="w-full rounded-xl border border-black/10 bg-white px-3 py-2 text-xs text-ink outline-none focus:border-accent"
                  >
                    {TIMEZONE_OPTIONS.map((tz) => (
                      <option key={tz.id} value={tz.id}>
                        {tz.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1.5 block font-mono text-[10px] font-medium uppercase tracking-wider text-ink-muted">
                    Optional Organizer Passcode
                  </label>
                  <input
                    type="password"
                    value={organizerPin}
                    onChange={(e) => setOrganizerPin(e.target.value)}
                    placeholder="4+ chars — recover organizer link with Group Code"
                    className="w-full rounded-xl border border-black/10 bg-white px-3 py-2 text-xs text-ink outline-none focus:border-accent"
                  />
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Quick-Add Name Chips */}
      <div className="mt-5 border-t border-black/10 pt-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Globe2 className="h-4 w-4 text-ink-muted" />
            <span className="text-xs font-medium uppercase tracking-wider text-ink-muted">
              Participants ({validParticipants.length})
            </span>
          </div>
          <span className="font-mono text-[10px] text-ink-subtle">
            Tap a chip to edit city/timezone
          </span>
        </div>

        <div className="mt-2.5 flex gap-2">
          <input
            type="text"
            value={nameDraft}
            onChange={(e) => setNameDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addChipPerson();
              }
            }}
            placeholder="Type a friend's name & press Enter…"
            className="min-w-0 flex-1 rounded-xl border border-black/10 bg-surface px-3.5 py-2 text-sm text-ink outline-none focus:border-accent"
          />
          <button
            type="button"
            onClick={addChipPerson}
            className="inline-flex min-h-[40px] shrink-0 items-center gap-1 rounded-xl border border-black/15 bg-surface px-3.5 py-2 text-xs font-medium text-ink transition-colors hover:border-accent/40 hover:text-accent"
          >
            <Plus className="h-3.5 w-3.5" />
            Add
          </button>
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {participants.map((p, idx) => {
            const isEditing = editingIndex === idx;
            return (
              <div
                key={`${p.name}-${idx}`}
                className={`inline-flex items-center gap-1 rounded-full border pl-3 pr-1.5 py-1 text-xs transition-colors ${
                  isEditing
                    ? "border-accent bg-accent/10 text-accent"
                    : "border-black/10 bg-surface text-ink"
                }`}
              >
                <button
                  type="button"
                  onClick={() => setEditingIndex(isEditing ? null : idx)}
                  className="flex items-center gap-1.5 font-medium"
                >
                  <span>{p.name || `Person ${idx + 1}`}</span>
                  {(p.city || p.timezone) && (
                    <span className="font-mono text-[10px] opacity-70">
                      · {p.city || getTimezoneOption(p.timezone).shortLabel.split(" ")[0]}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => removePerson(idx)}
                  disabled={participants.length <= 2}
                  aria-label={`Remove ${p.name || "participant"}`}
                  className="flex h-5 w-5 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-red-50 hover:text-danger disabled:opacity-30"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            );
          })}
        </div>

        {editingIndex !== null && participants[editingIndex] && (
          <div className="mt-2.5 grid grid-cols-1 gap-2 rounded-xl border border-accent/25 bg-surface p-2.5 sm:grid-cols-3">
            <input
              type="text"
              value={participants[editingIndex].name}
              onChange={(e) =>
                updatePerson(editingIndex, { name: e.target.value })
              }
              placeholder="Name"
              className="rounded-lg border border-black/10 bg-white px-2.5 py-1.5 text-xs text-ink outline-none focus:border-accent"
            />
            <input
              type="text"
              value={participants[editingIndex].city}
              onChange={(e) =>
                updatePerson(editingIndex, { city: e.target.value })
              }
              placeholder="City (optional)"
              className="rounded-lg border border-black/10 bg-white px-2.5 py-1.5 text-xs text-ink outline-none focus:border-accent"
            />
            <select
              value={participants[editingIndex].timezone}
              onChange={(e) =>
                updatePerson(editingIndex, { timezone: e.target.value })
              }
              className="rounded-lg border border-black/10 bg-white px-2 py-1.5 text-xs text-ink outline-none focus:border-accent"
            >
              {TIMEZONE_OPTIONS.map((tz) => (
                <option key={tz.id} value={tz.id}>
                  {tz.shortLabel} — {tz.id}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Live Mini Invite Preview Strip */}
      <div className="mt-4 rounded-xl border border-dashed border-black/15 bg-surface px-3.5 py-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <span className="font-mono uppercase tracking-wider text-accent">
            Live Invite Preview
          </span>
          <span className="font-mono text-ink-muted">
            {formatBudget(Number(budgetAmount) || 1000, currency)} ·{" "}
            {validParticipants.length} friends
          </span>
        </div>
        <p className="mt-1 truncate text-xs font-medium text-ink">
          {title.trim() || "Your Secret Santa Exchange"} ·{" "}
          <span className="font-normal text-ink-muted">
            Ship {formatDateShort(shippingDeadline)} · Open{" "}
            {formatDateShort(exchangeDate)}, {formatTime12Short(exchangeTime)}
          </span>
        </p>
      </div>

      {error && (
        <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-danger">
          {error}
        </div>
      )}

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-ink-muted">
          Set exclusions &amp; seal the draw on the next step.
        </p>
        <HoldToConfirmButton
          label="Hold to launch exchange"
          holdingLabel="Launching exchange…"
          completedLabel="Exchange ready"
          variant="accent"
          durationMs={900}
          icon={<ArrowRight className="h-4 w-4 shrink-0" />}
          disabled={submitting}
          onConfirm={createExchange}
          className="w-full sm:w-auto sm:min-w-[238px]"
        />
      </div>
    </form>
  );
}
