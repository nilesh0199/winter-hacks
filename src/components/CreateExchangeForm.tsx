"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Globe2, Plus, RefreshCw, Repeat, Sparkles, Trash2 } from "lucide-react";
import {
  DEFAULT_CURRENCY,
  DEFAULT_TIMEZONE,
  SUPPORTED_CURRENCIES,
  TIMEZONE_OPTIONS,
} from "@/lib/currencies";
import { saveRecentExchange } from "@/lib/recentExchanges";
import { MagneticWrap } from "./ui/MagneticButton";
import { SegmentedPillTabs } from "./ui/TapPillNav";

interface DraftPerson {
  name: string;
  city: string;
  timezone: string;
}

const SAMPLE_GROUP: DraftPerson[] = [
  { name: "Aarav", city: "Bengaluru", timezone: "Asia/Kolkata" },
  { name: "Diya", city: "Mumbai", timezone: "Asia/Kolkata" },
  { name: "Rohan", city: "Delhi NCR", timezone: "Asia/Kolkata" },
  { name: "Maya", city: "Dubai", timezone: "Asia/Dubai" },
  { name: "Liam", city: "London", timezone: "Europe/London" },
  { name: "Ananya", city: "Toronto", timezone: "America/Toronto" },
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
  const [participants, setParticipants] = useState<DraftPerson[]>([
    { name: "", city: "Bengaluru", timezone: DEFAULT_TIMEZONE },
    { name: "", city: "Mumbai", timezone: DEFAULT_TIMEZONE },
    { name: "", city: "", timezone: "Europe/London" },
  ]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function addRow() {
    setParticipants((prev) => [
      ...prev,
      { name: "", city: "", timezone: DEFAULT_TIMEZONE },
    ]);
  }

  function removeRow(index: number) {
    setParticipants((prev) => prev.filter((_, i) => i !== index));
  }

  function updateRow(index: number, patch: Partial<DraftPerson>) {
    setParticipants((prev) =>
      prev.map((row, i) => (i === index ? { ...row, ...patch } : row))
    );
  }

  function loadSample() {
    setTitle("Remote Winter Gift Exchange");
    setBudgetAmount("1000");
    setCurrency("INR");
    setHostTimezone("Asia/Kolkata");
    setExchangeTime("20:00");
    setMinCycleLength(3);
    setParticipants(SAMPLE_GROUP);
    setError(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const cleaned = participants.filter((p) => p.name.trim().length > 0);
    if (!title.trim()) {
      setError("Please give your exchange a title.");
      return;
    }
    if (cleaned.length < 3 && minCycleLength === 3) {
      setError(
        "Add at least 3 participants (or allow mutual pairs for 2-person groups)."
      );
      return;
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
        return;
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
    } catch {
      setError("Network error creating exchange.");
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-xl border border-black/15 bg-white p-6 sm:p-8"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/10 pb-5">
        <div>
          <h2 className="font-serif text-2xl font-medium tracking-tight text-ink">
            Start a private exchange
          </h2>
          <p className="mt-0.5 text-xs text-ink-muted">
            No accounts or email harvesting. Private links &amp; Group Code
            generated automatically.
          </p>
        </div>
        <button
          type="button"
          onClick={loadSample}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-black/10 bg-surface-subtle px-3.5 py-1.5 text-xs font-medium text-ink transition-colors hover:bg-black/5"
        >
          <Sparkles className="h-3.5 w-3.5 text-accent" />
          Load 6-city sample
        </button>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="block text-xs font-medium uppercase tracking-wider text-ink-muted">
            Exchange Title
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. College Crew Secret Santa 2026"
            className="mt-1.5 w-full rounded-xl border border-black/10 bg-surface px-3.5 py-2.5 text-sm text-ink outline-none transition-colors focus:border-accent focus:bg-white"
          />
        </div>

        <div>
          <label className="block text-xs font-medium uppercase tracking-wider text-ink-muted">
            Budget & Currency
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
              className="min-w-[116px] shrink-0 whitespace-nowrap rounded-xl border border-black/10 bg-surface px-3 py-2.5 text-sm font-medium text-ink outline-none focus:border-accent focus:bg-white"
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
              className="w-full rounded-xl border border-black/10 bg-surface px-3.5 py-2.5 text-sm text-ink outline-none focus:border-accent focus:bg-white"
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

        <div>
          <label className="block text-xs font-medium uppercase tracking-wider text-ink-muted">
            Shipping Deadline
          </label>
          <input
            type="date"
            value={shippingDeadline}
            onChange={(e) => setShippingDeadline(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-black/10 bg-surface px-3.5 py-2.5 text-sm text-ink outline-none focus:border-accent focus:bg-white"
          />
        </div>

        <div>
          <label className="block text-xs font-medium uppercase tracking-wider text-ink-muted">
            Gift Open / Call Date &amp; Time
          </label>
          <div className="mt-1.5 flex gap-2">
            <input
              type="date"
              value={exchangeDate}
              onChange={(e) => setExchangeDate(e.target.value)}
              className="w-full rounded-xl border border-black/10 bg-surface px-3 py-2.5 text-sm text-ink outline-none focus:border-accent focus:bg-white"
            />
            <input
              type="time"
              value={exchangeTime}
              onChange={(e) => setExchangeTime(e.target.value)}
              aria-label="Gift open call time"
              className="shrink-0 rounded-xl border border-black/10 bg-surface px-2.5 py-2.5 text-sm text-ink outline-none focus:border-accent focus:bg-white"
            />
          </div>
        </div>

        <div className="sm:col-span-2">
          <label className="block text-xs font-medium uppercase tracking-wider text-ink-muted">
            Host Timezone (auto-converted for international friends)
          </label>
          <select
            value={hostTimezone}
            onChange={(e) => setHostTimezone(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-black/10 bg-surface px-3.5 py-2.5 text-sm text-ink outline-none focus:border-accent focus:bg-white"
          >
            {TIMEZONE_OPTIONS.map((tz) => (
              <option key={tz.id} value={tz.id}>
                {tz.label}
              </option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-2">
          <label className="block text-xs font-medium uppercase tracking-wider text-ink-muted">
            Optional Organizer Recovery Passcode
          </label>
          <input
            type="password"
            value={organizerPin}
            onChange={(e) => setOrganizerPin(e.target.value)}
            placeholder="4+ chars — lets you sign back in with your Group Code if you lose the link"
            className="mt-1.5 w-full rounded-xl border border-black/10 bg-surface px-3.5 py-2.5 text-sm text-ink outline-none focus:border-accent focus:bg-white"
          />
        </div>
      </div>

      <div className="mt-6 border-t border-black/5 pt-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Globe2 className="h-4 w-4 text-ink-muted" />
            <span className="text-xs font-medium uppercase tracking-wider text-ink-muted">
              Participants ({participants.filter((p) => p.name.trim()).length})
            </span>
          </div>
          <button
            type="button"
            onClick={addRow}
            className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline"
          >
            <Plus className="h-3.5 w-3.5" />
            Add person
          </button>
        </div>

        <div className="mt-3 space-y-2">
          {participants.map((p, idx) => (
            <div
              key={idx}
              className="grid grid-cols-1 gap-2 rounded-xl border border-black/5 bg-surface p-2 sm:grid-cols-[1.2fr_1fr_1.1fr_auto]"
            >
              <input
                type="text"
                placeholder={`Person ${idx + 1} name`}
                value={p.name}
                onChange={(e) => updateRow(idx, { name: e.target.value })}
                className="rounded-lg border border-black/10 bg-white px-3 py-2 text-sm text-ink outline-none focus:border-accent"
              />
              <input
                type="text"
                placeholder="City (optional)"
                value={p.city}
                onChange={(e) => updateRow(idx, { city: e.target.value })}
                className="rounded-lg border border-black/10 bg-white px-3 py-2 text-sm text-ink outline-none focus:border-accent"
              />
              <select
                value={p.timezone}
                onChange={(e) => updateRow(idx, { timezone: e.target.value })}
                className="rounded-lg border border-black/10 bg-white px-2.5 py-2 text-xs text-ink outline-none focus:border-accent"
              >
                {TIMEZONE_OPTIONS.map((tz) => (
                  <option key={tz.id} value={tz.id}>
                    {tz.shortLabel} — {tz.id}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => removeRow(idx)}
                disabled={participants.length <= 2}
                aria-label="Remove participant row"
                className="flex h-9 w-9 items-center justify-center rounded-lg text-ink-subtle transition-colors hover:bg-red-50 hover:text-danger disabled:opacity-30"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {error && (
        <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-danger">
          {error}
        </div>
      )}

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-ink-muted">
          You&apos;ll configure exclusions and run the blind draw on the next step.
        </p>
        <MagneticWrap strength={0.18}>
          <button
            type="submit"
            disabled={submitting}
            className="btn-tactile inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-accent-hover disabled:opacity-50"
          >
            {submitting ? "Creating…" : "Create organizer workspace"}
            <ArrowRight className="h-4 w-4" />
          </button>
        </MagneticWrap>
      </div>
    </form>
  );
}
