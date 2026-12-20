"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  Link2,
  Lock,
  LogIn,
  Plus,
  RefreshCw,
  Repeat,
  Sparkles,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { AuthModal } from "./AuthModal";
import {
  DEFAULT_CURRENCY,
  DEFAULT_TIMEZONE,
  formatBudget,
  formatDateShort,
  getDefaultExchangeDates,
  getTimezoneOption,
  SUPPORTED_CURRENCIES,
  TIMEZONE_OPTIONS,
  validateExchangeDates,
} from "@/lib/currencies";
import { saveRecentExchange } from "@/lib/recentExchanges";
import {
  FestiveLottieSticker,
  HangingBellWrap,
} from "./ui/HolidayDecorations";
import {
  HolidayAirmailStripe,
  HolidayPostmark,
} from "./ui/HolidayMotifs";
import {
  formatTime12Short,
  SmoothDatePicker,
  SmoothDateTimePicker,
} from "./ui/SmoothDateTimePicker";
import { PasswordInput } from "./ui/PasswordInput";
import { SegmentedPillTabs } from "./ui/TapPillNav";

interface DraftPerson {
  name: string;
  city: string;
  timezone: string;
}

const ROOM_PRESETS = [
  {
    id: "friends",
    label: "College Friends",
    title: "College Friends Secret Santa",
    budget: "750",
    description: "Drop your wishlist & Vibe Quiz before we seal the draw!",
  },
  {
    id: "office",
    label: "Remote Team",
    title: "Winter Team Gift Exchange",
    budget: "1000",
    description: "Across cities — share your shipping details privately.",
  },
  {
    id: "family",
    label: "Family Circle",
    title: "Year-End Family Secret Santa",
    budget: "1500",
    description: "No direct swaps, zero gift waste, everyone joins via link.",
  },
];

type WizardStep = 1 | 2 | 3;

export function CreateExchangeForm() {
  const router = useRouter();
  const initialDates = useMemo(() => getDefaultExchangeDates(), []);

  const [step, setStep] = useState<WizardStep>(1);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [budgetAmount, setBudgetAmount] = useState("1000");
  const [currency, setCurrency] = useState(DEFAULT_CURRENCY);
  const [shippingDeadline, setShippingDeadline] = useState(
    initialDates.shippingDeadline
  );
  const [exchangeDate, setExchangeDate] = useState(initialDates.exchangeDate);
  const [exchangeTime, setExchangeTime] = useState("20:00");
  const [hostTimezone, setHostTimezone] = useState(DEFAULT_TIMEZONE);
  const [minCycleLength, setMinCycleLength] = useState<2 | 3>(3);
  const [organizerPin, setOrganizerPin] = useState("");
  const [includeHost, setIncludeHost] = useState(true);
  const [signedInUser, setSignedInUser] = useState<string | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<"register" | "login">("register");

  useEffect(() => {
    fetch("/api/auth/me", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.user?.username) setSignedInUser(d.user.username);
      })
      .catch(() => undefined)
      .finally(() => setAuthChecked(true));
  }, []);

  // Room-first: starts empty so friends self-join via the shared link!
  const [showManualAdd, setShowManualAdd] = useState(false);
  const [participants, setParticipants] = useState<DraftPerson[]>([]);
  const [nameDraft, setNameDraft] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function applyPreset(preset: (typeof ROOM_PRESETS)[number]) {
    setTitle(preset.title);
    setDescription(preset.description);
    setBudgetAmount(preset.budget);
    setCurrency("INR");
    setError(null);
  }

  function addManualPerson() {
    const trimmed = nameDraft.trim();
    if (!trimmed) return;
    if (
      participants.some((p) => p.name.toLowerCase() === trimmed.toLowerCase())
    ) {
      setNameDraft("");
      return;
    }
    setParticipants((prev) => [
      ...prev,
      { name: trimmed, city: "", timezone: hostTimezone },
    ]);
    setNameDraft("");
    setError(null);
  }

  function removePerson(index: number) {
    setParticipants((prev) => prev.filter((_, i) => i !== index));
  }

  const scheduleDateError = validateExchangeDates(
    shippingDeadline,
    exchangeDate
  );

  function goNext() {
    setError(null);
    if (step === 1) {
      if (!title.trim()) {
        setError("Give your room a friendly name first.");
        return;
      }
      setStep(2);
      return;
    }
    if (step === 2) {
      if (scheduleDateError) {
        setError(scheduleDateError);
        return;
      }
      if (!signedInUser && organizerPin.trim().length < 4) {
        setError(
          "Set a host passcode (4+ chars) so nobody can open your dashboard just from the link."
        );
        return;
      }
      setStep(3);
    }
  }

  async function handleCreateRoom(e: React.FormEvent) {
    e.preventDefault();
    if (step < 3) {
      goNext();
      return;
    }
    setError(null);
    if (!title.trim()) {
      setStep(1);
      setError("Give your room a friendly name first.");
      return;
    }
    if (scheduleDateError) {
      setStep(2);
      setError(scheduleDateError);
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/exchanges", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim() || undefined,
          budgetAmount: Number(budgetAmount) || 1000,
          currency,
          shippingDeadline,
          exchangeDate,
          exchangeTime,
          hostTimezone,
          minCycleLength,
          organizerPin: organizerPin.trim() || undefined,
          includeHost,
          participants,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (res.status === 401) {
          setSignedInUser(null);
          setAuthMode("login");
          setAuthOpen(true);
        }
        setError(data.error || "Could not create room.");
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
      setError("Network error creating room.");
      setSubmitting(false);
    }
  }

  const hostTzShort = getTimezoneOption(hostTimezone).shortLabel.split(" ")[0];

  if (!authChecked) {
    return (
      <div className="card-cream relative min-h-[260px] min-w-0 overflow-hidden rounded-2xl border-2 shadow-[0_18px_42px_-20px_rgba(122,20,26,0.28)]">
        <HolidayAirmailStripe heightClass="h-[5px]" />
        <div className="space-y-4 p-6 sm:p-7">
          <div className="skeleton-shimmer h-7 w-52 rounded-lg" />
          <div className="skeleton-shimmer h-4 w-72 rounded-md" />
          <div className="skeleton-shimmer mt-4 h-12 w-full rounded-xl" />
          <div className="skeleton-shimmer h-12 w-full rounded-xl" />
        </div>
      </div>
    );
  }

  if (!signedInUser) {
    return (
      <div className="card-cream relative min-w-0 overflow-hidden rounded-2xl border-2 shadow-[0_18px_42px_-20px_rgba(122,20,26,0.28)]">
        <HolidayAirmailStripe heightClass="h-[5px]" />
        <HolidayPostmark
          topText="WINTER ROOM"
          centerText="2026"
          bottomText="HOST ACCESS"
          className="pointer-events-none absolute -right-3 top-6 hidden h-24 w-24 rotate-12 text-danger/15 sm:block"
        />
        <div className="relative p-6 sm:p-8">
          <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-accent/20 bg-accent-soft/60 text-accent">
            <Lock className="h-5 w-5" />
          </div>
          <h2 className="mt-4 font-serif text-2xl font-medium tracking-tight text-ink sm:text-[1.75rem]">
            Sign in before creating a room
          </h2>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-ink-muted">
            Your exchange stays permanently linked to your account, so you can
            always come back to lock exclusions, run the draw, and handle
            dropouts without ever losing your host dashboard.
          </p>

          <ul className="mt-4 space-y-2 text-xs text-ink-muted">
            <li className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" />
              Takes 10 seconds — just pick a username &amp; password (no email required).
            </li>
            <li className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" />
              All rooms you host appear anytime under <strong>My Account</strong>.
            </li>
          </ul>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setAuthMode("register");
                setAuthOpen(true);
              }}
              className="btn-tactile inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-accent-hover"
            >
              <UserPlus className="h-4 w-4" />
              Create free account
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMode("login");
                setAuthOpen(true);
              }}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-black/15 bg-surface px-5 py-2.5 text-sm font-medium text-ink transition-colors hover:bg-surface-subtle"
            >
              <LogIn className="h-4 w-4" />
              Sign in
            </button>
          </div>
        </div>

        <AuthModal
          open={authOpen}
          onClose={() => setAuthOpen(false)}
          initialMode={authMode}
          subtitle="Create a quick account or sign in so your exchange never gets lost."
          onSuccess={(u) => {
            setSignedInUser(u.username);
            setError(null);
          }}
        />
      </div>
    );
  }

  return (
    <form
      onSubmit={handleCreateRoom}
      className="card-cream relative min-w-0 overflow-hidden rounded-2xl border-2 shadow-[0_18px_42px_-20px_rgba(122,20,26,0.28)]"
    >
      <HolidayAirmailStripe heightClass="h-[5px]" />
      <HolidayPostmark
        topText="WINTER ROOM"
        centerText="2026"
        bottomText="NORTH POLE"
        className="pointer-events-none absolute -right-3 top-6 hidden h-24 w-24 rotate-12 text-danger/15 sm:block"
      />
      <div className="relative p-5 sm:p-7">
      {/* Header + 3-Step Indicator */}
      <div className="border-b border-gold/20 pb-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="inline-flex items-center gap-2 font-serif text-2xl font-medium tracking-tight text-ink">
            <FestiveLottieSticker name="gift" className="h-8 w-8" />
            <span>Create a gift room</span>
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-accent/25 bg-accent-soft/50 px-2.5 py-0.5 font-mono text-xs font-medium text-accent">
              @{signedInUser}
            </span>
            <span className="rounded-full border border-gold/35 bg-gold-soft/70 px-2.5 py-0.5 font-mono text-xs font-semibold uppercase tracking-wider text-gold">
              Step {step} of 3
            </span>
          </div>
        </div>

        <div className="mt-3 grid grid-cols-3 gap-2">
          {(
            [
              { id: 1, label: "1. Basics", activeCls: "border-danger bg-danger-soft/55 text-danger" },
              { id: 2, label: "2. Dates & Rules", activeCls: "border-gold bg-gold-soft/70 text-gold" },
              { id: 3, label: "3. Share Link", activeCls: "border-accent bg-accent-soft/65 text-accent" },
            ] as const
          ).map((item) => {
            const active = step === item.id;
            const done = step > item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (item.id === 1 || (item.id === 2 && title.trim())) {
                    setError(null);
                    setStep(item.id);
                  } else if (item.id === 3 && title.trim() && !scheduleDateError) {
                    setError(null);
                    setStep(3);
                  }
                }}
                className={`rounded-lg border px-2.5 py-1.5 text-left font-mono text-xs transition-colors ${
                  active
                    ? `${item.activeCls} font-semibold`
                    : done
                      ? "border-accent/30 bg-surface text-accent"
                      : "border-black/10 bg-surface text-ink-muted"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      <AnimatePresence mode="wait" initial={false}>
        {step === 1 && (
          <motion.div
            key="step-1"
            initial={{ opacity: 0, x: 8 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -8 }}
            transition={{ duration: 0.16 }}
            className="mt-5 space-y-4"
          >
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 inline-flex items-center gap-1 font-mono text-xs uppercase tracking-wider text-ink-muted">
                <Sparkles className="h-3 w-3 text-accent" />
                Quick vibe:
              </span>
              {ROOM_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className="rounded-full border border-black/10 bg-surface px-2.5 py-1 text-xs font-medium text-ink-muted transition-colors hover:border-accent/40 hover:text-ink"
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-ink-muted">
                Room Name
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  setError(null);
                }}
                placeholder="e.g. Hostel Block B Secret Santa"
                className="mt-1.5 w-full rounded-xl border border-black/10 bg-surface px-3.5 py-2.5 text-sm text-ink outline-none transition-colors focus:border-accent focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-ink-muted">
                Welcome Note (Optional)
              </label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="e.g. Add your wishlist & Vibe Quiz before Friday!"
                className="mt-1.5 w-full rounded-xl border border-black/10 bg-surface px-3.5 py-2.5 text-sm text-ink outline-none transition-colors focus:border-accent focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-ink-muted">
                Gift Budget
              </label>
              <div className="mt-1.5 flex gap-2">
                <select
                  value={currency}
                  onChange={(e) => {
                    const nextCode = e.target.value;
                    setCurrency(nextCode);
                    const opt = SUPPORTED_CURRENCIES.find(
                      (c) => c.code === nextCode
                    );
                    if (opt) setBudgetAmount(String(opt.defaultBudget));
                  }}
                  className="min-w-[116px] shrink-0 whitespace-nowrap rounded-xl border border-black/10 bg-surface px-3 py-2.5 text-sm font-medium text-ink outline-none focus:border-accent"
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
                  className="min-w-0 w-full rounded-xl border border-black/10 bg-surface px-3.5 py-2.5 text-sm text-ink outline-none focus:border-accent focus:bg-white"
                />
              </div>
            </div>
          </motion.div>
        )}

        {step === 2 && (
          <motion.div
            key="step-2"
            initial={{ opacity: 0, x: 8 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -8 }}
            transition={{ duration: 0.16 }}
            className="mt-5 space-y-4"
          >
            <div className="grid gap-3.5 sm:grid-cols-[auto_1fr]">
              <div>
                <label className="mb-1.5 block font-mono text-xs font-medium uppercase tracking-wider text-ink-muted">
                  Ship Gifts By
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
                <label className="mb-1.5 block font-mono text-xs font-medium uppercase tracking-wider text-ink-muted">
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
            </div>

            {scheduleDateError && (
              <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-danger dark:border-red-500/30 dark:bg-red-950/40">
                {scheduleDateError}
              </p>
            )}

            <div>
              <label className="mb-1.5 block font-mono text-xs font-medium uppercase tracking-wider text-ink-muted">
                Host Timezone
              </label>
              <select
                value={hostTimezone}
                onChange={(e) => setHostTimezone(e.target.value)}
                className="w-full rounded-xl border border-black/10 bg-surface px-3 py-2.5 text-xs text-ink outline-none focus:border-accent focus:bg-white"
              >
                {TIMEZONE_OPTIONS.map((tz) => (
                  <option key={tz.id} value={tz.id}>
                    {tz.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block font-mono text-xs font-medium uppercase tracking-wider text-ink-muted">
                Swap Rule
              </label>
              <SegmentedPillTabs<"3" | "2">
                items={[
                  {
                    id: "3",
                    label: "No direct swaps",
                    icon: <RefreshCw className="h-3.5 w-3.5" />,
                  },
                  {
                    id: "2",
                    label: "Allow any pair",
                    icon: <Repeat className="h-3.5 w-3.5" />,
                  },
                ]}
                activeId={String(minCycleLength) as "3" | "2"}
                onChange={(val) => setMinCycleLength(val === "3" ? 3 : 2)}
                className="w-full justify-between"
              />
              <p className="mt-1.5 text-xs text-ink-muted">
                &ldquo;No direct swaps&rdquo; makes sure two friends don&apos;t
                just buy gifts for each other.
              </p>
            </div>

            <div>
              <label className="mb-1.5 block font-mono text-xs font-medium uppercase tracking-wider text-ink-muted">
                {signedInUser
                  ? `Host Passcode (optional — locked to @${signedInUser})`
                  : "Host Passcode (required to protect your dashboard)"}
              </label>
              <PasswordInput
                value={organizerPin}
                onChange={(e) => {
                  setOrganizerPin(e.target.value);
                  setError(null);
                }}
                placeholder="4+ chars so nobody can open your link without permission"
                toggleLabel="host passcode"
                className="w-full rounded-xl border border-black/10 bg-surface px-3.5 py-2.5 text-xs text-ink outline-none focus:border-accent focus:bg-white dark:border-white/15 dark:focus:bg-[#151a40]"
              />
            </div>
          </motion.div>
        )}

        {step === 3 && (
          <motion.div
            key="step-3"
            initial={{ opacity: 0, x: 8 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -8 }}
            transition={{ duration: 0.16 }}
            className="mt-5 space-y-4"
          >
            {/* Room-first invitation explanation */}
            <div className="rounded-xl border border-accent/25 bg-accent-soft/45 p-4">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent text-white">
                  <Link2 className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-ink">
                    Friends join themselves via your room link
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                    No need to type everyone&apos;s address or wishlist. Share
                    the link on WhatsApp — each friend adds their own name,
                    city, email alerts, wishlist, and quick Vibe Quiz. You
                    manage exclusions and seal the draw on your dashboard.
                  </p>
                </div>
              </div>
            </div>

            {/* Host self-participation toggle */}
            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-black/10 bg-white/80 p-3.5 transition-colors hover:border-accent/35 dark:border-white/15 dark:bg-white/5">
              <input
                type="checkbox"
                checked={includeHost}
                onChange={(e) => setIncludeHost(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-black/25 accent-accent"
              />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-ink">
                  Include me (@{signedInUser}) in this gift draw
                </p>
                <p className="mt-0.5 text-xs text-ink-muted">
                  You’ll get your own secret portal right inside the room and under{" "}
                  <strong>My Account</strong> — and you can leave or rejoin anytime before the draw.
                </p>
              </div>
            </label>

            {/* Live Room Card Preview */}
            <div className="rounded-xl border border-dashed border-black/15 bg-surface p-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-xs font-semibold uppercase tracking-wider text-accent">
                  Room Preview
                </span>
                <span className="font-mono text-ink-muted">
                  {formatBudget(Number(budgetAmount) || 1000, currency)} ·{" "}
                  {hostTzShort}
                </span>
              </div>
              <p className="mt-1 font-serif text-lg font-medium text-ink">
                {title.trim() || "Your Gift Room"}
              </p>
              <p className="mt-0.5 text-ink-muted">
                Ship by {formatDateShort(shippingDeadline)} · Open{" "}
                {formatDateShort(exchangeDate)},{" "}
                {formatTime12Short(exchangeTime)} {hostTzShort}
              </p>
            </div>

            {/* Optional Collapsed Pre-Add Roster */}
            <div className="rounded-xl border border-black/10 bg-surface">
              <button
                type="button"
                onClick={() => setShowManualAdd((v) => !v)}
                aria-expanded={showManualAdd}
                className="flex w-full items-center justify-between px-3.5 py-2.5 text-xs font-medium text-ink-muted hover:text-ink"
              >
                <span className="inline-flex items-center gap-1.5">
                  <Users className="h-3.5 w-3.5 text-accent" />
                  Pre-add names manually (optional
                  {participants.length > 0 ? ` · ${participants.length}` : ""})
                </span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform ${
                    showManualAdd ? "rotate-180" : ""
                  }`}
                />
              </button>

              {showManualAdd && (
                <div className="space-y-2.5 border-t border-black/10 p-3.5">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={nameDraft}
                      onChange={(e) => setNameDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          addManualPerson();
                        }
                      }}
                      placeholder="Type a friend's name & press Enter…"
                      className="min-w-0 flex-1 rounded-xl border border-black/10 bg-white px-3 py-2 text-xs text-ink outline-none focus:border-accent"
                    />
                    <button
                      type="button"
                      onClick={addManualPerson}
                      className="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-xl border border-black/15 bg-white px-3 py-1.5 text-xs font-medium text-ink hover:border-accent/40 hover:text-accent"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add
                    </button>
                  </div>

                  {participants.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {participants.map((p, idx) => (
                        <span
                          key={`${p.name}-${idx}`}
                          className="inline-flex items-center gap-1 rounded-full border border-black/10 bg-white py-1 pl-3 pr-1.5 text-xs text-ink"
                        >
                          <span>{p.name}</span>
                          <button
                            type="button"
                            onClick={() => removePerson(idx)}
                            aria-label={`Remove ${p.name}`}
                            className="flex h-4 w-4 items-center justify-center rounded-full text-ink-muted hover:bg-red-50 hover:text-danger"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {error && (
        <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-danger dark:border-red-500/30 dark:bg-red-950/40">
          {error}
        </div>
      )}

      {/* Footer Nav Controls */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-black/10 pt-4">
        {step > 1 ? (
          <button
            type="button"
            onClick={() => {
              setError(null);
              setStep((step - 1) as WizardStep);
            }}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-black/15 bg-surface px-4 py-2 text-xs font-medium text-ink transition-colors hover:bg-surface-subtle"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back
          </button>
        ) : (
          <p className="text-xs text-ink-muted">
            Ready in 3 quick steps — no email needed.
          </p>
        )}

        {step < 3 ? (
          <HangingBellWrap>
            <button
              type="button"
              onClick={goNext}
              className="btn-tactile inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-accent px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-accent-hover"
            >
              <span>Next step</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </HangingBellWrap>
        ) : (
          <HangingBellWrap>
            <button
              type="submit"
              disabled={submitting}
              className="btn-tactile inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-accent-hover disabled:opacity-55"
            >
              <span>
                {submitting ? "Creating room…" : "Create room & get invite link"}
              </span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </HangingBellWrap>
        )}
      </div>
      </div>
    </form>
  );
}
