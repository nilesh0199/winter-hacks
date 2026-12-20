"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, ChevronDown, Globe2, Lock, Mail, Sparkles } from "lucide-react";
import {
  convertHostMomentToViewerZone,
  DEFAULT_TIMEZONE,
  formatBudget,
  formatDateShort,
  getTimezoneOption,
  TIMEZONE_OPTIONS,
} from "@/lib/currencies";
import { saveRecentExchange } from "@/lib/recentExchanges";
import { AuthModal } from "./AuthModal";
import { HeaderSignInButton, RecoveryActionsBar } from "./HeaderSignInButton";
import { BrandLogo } from "./ui/BrandLogo";
import {
  FestiveLottieSticker,
  HangingBellWrap,
} from "./ui/HolidayDecorations";
import {
  HolidayAirmailStripe,
  HolidayPostmark,
  HolidayStringLights,
  SantaMark,
} from "./ui/HolidayMotifs";
import { MagneticWrap } from "./ui/MagneticButton";
import { PasswordInput } from "./ui/PasswordInput";
import { GroupInviteSkeleton } from "./ui/SkeletonCard";
import { SleepingCatIllustration } from "./ui/SleepingCatIllustration";
import { VibeQuizPicker } from "./ui/VibeQuizPicker";
import { WinterVillageFooter } from "./ui/WinterVillageFooter";

export interface InviteSummary {
  id: string;
  title: string;
  description?: string;
  joinCode: string;
  budgetAmount: number;
  currency: string;
  shippingDeadline: string;
  exchangeDate: string;
  exchangeTime: string;
  hostTimezone: string;
  status: "draft" | "drawn";
  minCycleLength: 2 | 3;
  activeCount: number;
}

export function GroupInviteClient({
  joinCode,
  initialInvite,
  initialNotFoundMsg = null,
}: {
  joinCode: string;
  initialInvite?: InviteSummary | null;
  initialNotFoundMsg?: string | null;
}) {
  const router = useRouter();
  const [invite, setInvite] = useState<InviteSummary | null>(initialInvite ?? null);
  const [loading, setLoading] = useState(initialInvite === undefined);
  const [notFoundMsg, setNotFoundMsg] = useState<string | null>(initialNotFoundMsg);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [city, setCity] = useState("");
  const [timezone, setTimezone] = useState(DEFAULT_TIMEZONE);
  const [wishlistTitle, setWishlistTitle] = useState("");
  const [vibeQuiz, setVibeQuiz] = useState<Record<string, string>>({});
  const [showQuiz, setShowQuiz] = useState(false);
  const [pin, setPin] = useState("");
  const [mounted, setMounted] = useState(false);
  const [needsPin, setNeedsPin] = useState(false);
  const [settingNewPin, setSettingNewPin] = useState(false);
  const [needsAccount, setNeedsAccount] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
    try {
      const browserTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (browserTz && TIMEZONE_OPTIONS.some((z) => z.id === browserTz)) {
        setTimezone(browserTz);
      }
    } catch {
      // Keep default IST timezone
    }
  }, []);

  useEffect(() => {
    if (initialInvite !== undefined) {
      setLoading(false);
      return;
    }
    let active = true;
    const ctrl = new AbortController();
    const timeoutId = setTimeout(() => ctrl.abort(), 5000);

    fetch(`/api/join/${encodeURIComponent(joinCode)}`, {
      cache: "no-store",
      signal: ctrl.signal,
    })
      .then(async (res) => {
        const json = await res.json();
        if (!active) return;
        if (!res.ok) {
          setNotFoundMsg(
            json.error || "Invite link not found or Group Code is invalid."
          );
          setLoading(false);
          return;
        }
        setInvite(json);
        setLoading(false);
      })
      .catch(() => {
        if (active) {
          setNotFoundMsg("Could not load invite details right now.");
          setLoading(false);
        }
      })
      .finally(() => clearTimeout(timeoutId));

    return () => {
      active = false;
      clearTimeout(timeoutId);
      ctrl.abort();
    };
  }, [joinCode, initialInvite]);

  async function submitJoin(e?: React.FormEvent) {
    e?.preventDefault();
    setError(null);
    if (!name.trim()) {
      setError("Please enter your name.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`/api/join/${encodeURIComponent(joinCode)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim() || undefined,
          city: city.trim() || undefined,
          timezone,
          pin: pin.trim() || undefined,
          wishlistTitle: wishlistTitle.trim() || undefined,
          vibeQuiz:
            Object.keys(vibeQuiz).length > 0 ? vibeQuiz : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.pinRequired) {
          setNeedsPin(true);
          setSettingNewPin(false);
        }
        if (data.setPinRequired) {
          setNeedsPin(true);
          setSettingNewPin(true);
        }
        if (data.accountRequired || data.wrongAccount) setNeedsAccount(true);
        setError(data.error || "Could not open your portal.");
        setSubmitting(false);
        return;
      }

      saveRecentExchange({
        id: invite?.id || joinCode,
        title: `${data.title} (${data.participantName || name.trim()})`,
        joinCode: data.joinCode,
        role: "participant",
        path: data.redirectTo,
        updatedAt: new Date().toISOString(),
      });
      if (pin.trim().length >= 4 && typeof data.redirectTo === "string") {
        const revealSlug = data.redirectTo.replace(/^\/r\//, "");
        try {
          sessionStorage.setItem(`sss_pin_${revealSlug}`, pin.trim());
        } catch {
          // Ignore sessionStorage restrictions
        }
      }
      router.push(data.redirectTo);
    } catch {
      setError("Network error joining exchange.");
      setSubmitting(false);
    }
  }

  const viewerTz = timezone || DEFAULT_TIMEZONE;

  if (loading) {
    return <GroupInviteSkeleton />;
  }

  return (
    <div className="animate-handoff-in flex min-h-screen flex-col justify-between bg-surface bg-editorial-grid">
      <header className="festive-header sticky top-0 z-30 shadow-md">
        <HolidayAirmailStripe heightClass="h-[4px]" />
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-2 px-4 py-3 sm:px-6 sm:py-3.5 lg:px-8">
          <Link
            href="/"
            className="flex min-w-0 items-center gap-2 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F6D686] sm:gap-2.5"
          >
            <BrandLogo size="md" href={null} />
            <span className="hidden truncate whitespace-nowrap font-serif text-base font-medium tracking-tight text-[#FFF8EC] min-[410px]:inline">
              Secret Santa<span className="hidden sm:inline">, Sorted</span>
            </span>
          </Link>
          <nav className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <HeaderSignInButton />
          </nav>
        </div>
      </header>
      <HolidayStringLights className="-mb-3" />

      <main className="mx-auto flex w-full max-w-3xl flex-1 items-center justify-center px-4 py-10 sm:px-6 lg:px-8">
        {!invite || notFoundMsg ? (
          <div className="w-full rounded-xl border border-black/15 bg-white p-8 text-center">
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-accent">
              Invite Not Found
            </p>
            <div className="my-4">
              <SleepingCatIllustration />
            </div>
            <h1 className="font-serif text-2xl font-medium text-ink">
              Only a sleeping cat lives here
            </h1>
            <p className="mt-2 text-xs leading-relaxed text-ink-muted">
              {notFoundMsg ||
                "That Group Code or invite link doesn't match an exchange."}
            </p>
            <RecoveryActionsBar />
          </div>
        ) : (
          <div className="card-cream relative w-full overflow-hidden rounded-2xl border-2 shadow-[0_18px_42px_-20px_rgba(122,20,26,0.28)]">
            <HolidayAirmailStripe heightClass="h-[5px]" />
            <HolidayPostmark
              topText="GROUP INVITE"
              centerText="DEC 26"
              bottomText={invite.joinCode}
              className="pointer-events-none absolute -right-3 top-6 hidden h-24 w-24 rotate-12 text-danger/15 sm:block"
            />
            <div className="relative p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/35 bg-gold-soft/70 px-2.5 py-0.5 font-mono text-xs font-semibold uppercase tracking-[0.14em] text-gold">
                <SantaMark className="h-6 w-6" />
                {invite.joinCode}
              </span>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-mono text-xs font-semibold ${
                  invite.status === "drawn"
                    ? "bg-accent-soft text-accent"
                    : "bg-danger-soft/70 text-danger"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    invite.status === "drawn" ? "bg-accent" : "bg-danger"
                  }`}
                />
                {invite.status === "drawn"
                  ? "DRAW SEALED"
                  : "OPEN TO JOIN"}
              </span>
            </div>

            <h1 className="mt-3 font-serif text-3xl font-medium tracking-[-0.02em] text-ink">
              {invite.title}
            </h1>
            {invite.description && (
              <p className="mt-1.5 text-sm text-ink-muted">
                {invite.description}
              </p>
            )}

            <div className="mt-5 grid grid-cols-1 divide-y divide-black/10 border-y border-black/10 py-2 text-center sm:grid-cols-3 sm:divide-x sm:divide-y-0">
              <div className="py-2">
                <p className="font-mono text-xs uppercase tracking-wider text-ink-subtle">
                  Budget
                </p>
                <p className="mt-0.5 font-mono text-sm font-semibold text-ink">
                  {formatBudget(invite.budgetAmount, invite.currency)}
                </p>
              </div>
              <div className="py-2">
                <p className="font-mono text-xs uppercase tracking-wider text-ink-subtle">
                  Ship By
                </p>
                <p className="mt-0.5 font-mono text-sm font-semibold text-ink">
                  {invite.shippingDeadline
                    ? formatDateShort(invite.shippingDeadline)
                    : "TBD"}
                </p>
              </div>
              <div className="py-2">
                <p className="font-mono text-xs uppercase tracking-wider text-ink-subtle">
                  Gift Open
                </p>
                <p className="mt-0.5 font-mono text-sm font-semibold text-ink">
                  {(mounted &&
                    convertHostMomentToViewerZone(
                      invite.exchangeDate,
                      invite.exchangeTime,
                      invite.hostTimezone,
                      viewerTz
                    )) ||
                    formatDateShort(invite.exchangeDate)}
                </p>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
              <span className="inline-flex items-center gap-2">
                <img
                  src="/festive/hero-elf.jpg"
                  alt=""
                  aria-hidden="true"
                  className="h-7 w-7 rounded-full object-cover ring-2 ring-gold/55 shadow-sm"
                />
                <span>
                  {invite.activeCount}{" "}
                  {invite.activeCount === 1 ? "person" : "people"} in this
                  exchange
                </span>
              </span>
              <span className="inline-flex items-center gap-1.5 font-mono text-xs text-accent">
                <FestiveLottieSticker name="gift" className="h-5 w-5" />
                <span>1. Name → 2. Quick PIN → 3. Match</span>
              </span>
            </div>

            <form onSubmit={submitJoin} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-ink-muted">
                  Your Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    setError(null);
                  }}
                  placeholder={
                    invite.status === "draft"
                      ? "Enter your listed name — or add yourself to join"
                      : "Enter your exact name as listed in this exchange"
                  }
                  className="mt-1.5 w-full rounded-xl border border-black/10 bg-surface px-3.5 py-2.5 text-sm text-ink outline-none focus:border-accent focus:bg-white"
                />
                <p className="mt-1.5 text-xs text-ink-muted">
                  {invite.status === "draft"
                    ? "Use a name you’ll remember (add your surname if someone shares your name). Forgot later? Check with your host or sign in."
                    : "Enter the exact spelling you joined with. Forgot your name or PIN? Ask your host to check the roster or clear your PIN."}
                </p>
              </div>

              {invite.status === "draft" && (
                <div className="space-y-3 rounded-xl border border-black/10 bg-surface p-3.5">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-ink-muted">
                        <Sparkles className="h-3 w-3 text-accent" />
                        City
                      </label>
                      <input
                        type="text"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        placeholder="e.g. Pune"
                        className="mt-1 w-full rounded-lg border border-black/10 bg-white px-3 py-2 text-xs text-ink outline-none focus:border-accent"
                      />
                    </div>
                    <div>
                      <label className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-ink-muted">
                        <Globe2 className="h-3 w-3 text-accent" />
                        Your Timezone
                      </label>
                      <select
                        value={timezone}
                        onChange={(e) => setTimezone(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-black/10 bg-white px-2.5 py-2 text-xs text-ink outline-none focus:border-accent"
                      >
                        {TIMEZONE_OPTIONS.map((tz) => (
                          <option key={tz.id} value={tz.id}>
                            {tz.shortLabel} — {tz.id}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-ink-muted">
                        <Mail className="h-3 w-3 text-accent" />
                        Email for chat alerts (optional)
                      </label>
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="Private — never shown to others"
                        className="mt-1 w-full rounded-lg border border-black/10 bg-white px-3 py-2 text-xs text-ink outline-none focus:border-accent"
                      />
                    </div>
                    <div>
                      <label className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-ink-muted">
                        First wishlist hint (optional)
                      </label>
                      <input
                        type="text"
                        value={wishlistTitle}
                        onChange={(e) => setWishlistTitle(e.target.value)}
                        placeholder="e.g. Specialty coffee beans"
                        className="mt-1 w-full rounded-lg border border-black/10 bg-white px-3 py-2 text-xs text-ink outline-none focus:border-accent"
                      />
                    </div>
                  </div>

                  <div className="border-t border-black/10 pt-2">
                    <button
                      type="button"
                      onClick={() => setShowQuiz((v) => !v)}
                      aria-expanded={showQuiz}
                      className="flex w-full items-center justify-between text-left text-xs font-medium text-accent hover:underline"
                    >
                      <span>
                        Holiday Gift Vibe Card Deck (collect your stamp!)
                        {Object.keys(vibeQuiz).filter((k) => !k.startsWith("_")).length > 0
                          ? ` · ${Object.keys(vibeQuiz).filter((k) => !k.startsWith("_")).length} picked`
                          : ""}
                      </span>
                      <ChevronDown
                        className={`h-3.5 w-3.5 transition-transform ${
                          showQuiz ? "rotate-180" : ""
                        }`}
                      />
                    </button>
                    {showQuiz && (
                      <div className="mt-2.5">
                        <VibeQuizPicker
                          value={vibeQuiz}
                          onChange={setVibeQuiz}
                          compact
                        />
                      </div>
                    )}
                  </div>
                </div>
              )}

              <div>
                <label className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-ink-muted">
                  <Lock className="h-3.5 w-3.5 text-accent" />
                  {settingNewPin
                    ? "Set a 4-digit PIN to protect your link"
                    : invite.status === "drawn"
                      ? "Your 4-digit PIN (or choose one if first time)"
                      : "Your 4-digit PIN (required unless signed in)"}
                </label>
                <PasswordInput
                  inputMode="numeric"
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                  placeholder="4+ digits so nobody else can open your link"
                  toggleLabel="PIN"
                  wrapperClassName="mt-1.5"
                  className="w-full rounded-xl border border-black/10 bg-surface px-3.5 py-2.5 text-sm text-ink outline-none focus:border-accent focus:bg-white dark:border-white/15 dark:focus:bg-[#151a40]"
                />
              </div>

              {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-danger">
                  <p>{error}</p>
                  {needsAccount && (
                    <button
                      type="button"
                      onClick={() => setAuthOpen(true)}
                      className="mt-2 inline-flex rounded-lg bg-accent px-3 py-1.5 text-xs font-medium text-white hover:bg-accent-hover"
                    >
                      Sign in to open portal
                    </button>
                  )}
                </div>
              )}

              <MagneticWrap strength={0.16} className="w-full">
                <HangingBellWrap className="w-full">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="btn-tactile inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-accent-hover disabled:opacity-50"
                  >
                    <span>
                      {submitting
                        ? "Opening portal…"
                        : invite.status === "draft"
                          ? "Open or join my portal"
                          : "Open my private portal"}
                    </span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </HangingBellWrap>
              </MagneticWrap>
            </form>

            <p className="mt-4 text-center text-xs text-ink-subtle">
              Or check your {getTimezoneOption(hostTzOrDefault(invite.hostTimezone)).shortLabel} schedule · Only you can see your assigned Secret Santa once drawn.
            </p>
            </div>
          </div>
        )}
      </main>

      <AuthModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        onSuccess={() => {
          setAuthOpen(false);
          setNeedsAccount(false);
          void submitJoin();
        }}
      />

      <WinterVillageFooter />
    </div>
  );
}

function hostTzOrDefault(tz?: string): string {
  return tz || DEFAULT_TIMEZONE;
}
