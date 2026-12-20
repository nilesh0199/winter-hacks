"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  ExternalLink,
  Gift,
  GitBranch,
  KeyRound,
  Lock,
  LogOut,
  Mail,
  Plus,
  RotateCcw,
  Search,
  Share2,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  UserMinus,
  UserPlus,
  Users,
} from "lucide-react";
import {
  DEFAULT_TIMEZONE,
  formatBudget,
  formatDateShort,
  formatLocalTimeForZone,
  getTimezoneOption,
  TIMEZONE_OPTIONS,
  validateExchangeDates,
} from "@/lib/currencies";
import { saveRecentExchange } from "@/lib/recentExchanges";
import { buildWhatsAppShareUrl } from "@/lib/festive";
import type { OrganizerGateInfo } from "@/lib/auth/organizerGuard";
import type { OrganizerExchangeView } from "@/lib/sanitize";
import { AuthModal } from "./AuthModal";
import { RecoveryActionsBar } from "./HeaderSignInButton";
import { BrandLogo } from "./ui/BrandLogo";
import { ConfettiBurst } from "./ui/ConfettiBurst";
import { CopyButton, copyToClipboard } from "./ui/CopyButton";
import { DrawCeremonyModal } from "./ui/DrawCeremonyModal";
import {
  HolidayAirmailStripe,
  HolidayStringLights,
} from "./ui/HolidayMotifs";
import { HoldToConfirmButton } from "./ui/HoldToConfirmButton";
import { Modal } from "./ui/Modal";
import { OrganizerMissionStrip } from "./ui/OrganizerMissionStrip";
import { OriginMenu } from "./ui/OriginMenu";
import { PasswordInput } from "./ui/PasswordInput";
import { OrganizerSkeleton } from "./ui/SkeletonCard";
import { SleepingCatIllustration } from "./ui/SleepingCatIllustration";
import {
  formatTime12Short,
  SmoothDatePicker,
  SmoothDateTimePicker,
} from "./ui/SmoothDateTimePicker";
import { SquashToggle } from "./ui/SquashToggle";
import {
  FloatingBottomPill,
  SegmentedPillTabs,
  type NavTabItem,
} from "./ui/TapPillNav";
import { ThemeToggle } from "./ui/ThemeToggle";
import { WinterVillageFooter } from "./ui/WinterVillageFooter";

type TabId = "participants" | "rules" | "privacy";
const TAB_ORDER: TabId[] = ["participants", "rules", "privacy"];

export function OrganizerDashboard({
  organizerCode,
  initialExchange,
  initialNotFound = false,
  initialGate = null,
}: {
  organizerCode: string;
  initialExchange?: OrganizerExchangeView | null;
  initialNotFound?: boolean;
  initialGate?: OrganizerGateInfo | null;
}) {
  const router = useRouter();
  const [exchange, setExchange] = useState<OrganizerExchangeView | null>(
    initialExchange ?? null
  );
  const [gate, setGate] = useState<OrganizerGateInfo | null>(initialGate);
  const [gatePin, setGatePin] = useState("");
  const [gateBusy, setGateBusy] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [loading, setLoading] = useState(
    initialExchange === undefined && !initialNotFound && !initialGate
  );
  const [error, setError] = useState<string | null>(
    initialNotFound ? "Exchange not found." : null
  );
  const [activeTab, setActiveTab] = useState<TabId>("participants");
  const [scrolled, setScrolled] = useState(false);

  // Scroll memory per tab (Navigation PDF #12) + horizontal swipe (Navigation PDF #4)
  const scrollPositionsRef = useRef<Record<TabId, number>>({
    participants: 0,
    rules: 0,
    privacy: 0,
  });
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  // Search expand state (UI Motion PDF #8)
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Toast feedback for OriginMenu actions
  const [toast, setToast] = useState<string | null>(null);

  // Add participant form
  const [newName, setNewName] = useState("");
  const [newCity, setNewCity] = useState("");
  const [newTz, setNewTz] = useState(DEFAULT_TIMEZONE);
  const [hostSelfBusy, setHostSelfBusy] = useState(false);

  // Add exclusion form
  const [exclGiver, setExclGiver] = useState("");
  const [exclReceiver, setExclReceiver] = useState("");
  const [exclBidirectional, setExclBidirectional] = useState(true);
  const [exclReason, setExclReason] = useState("");

  // Dropout repair modal state & celebratory draw ceremony
  const [dropoutTargetId, setDropoutTargetId] = useState<string | null>(null);
  const [confirmResetPinId, setConfirmResetPinId] = useState<string | null>(null);
  const [confirmRemoveId, setConfirmRemoveId] = useState<string | null>(null);
  const [confettiTick, setConfettiTick] = useState(0);
  const [showDrawCeremony, setShowDrawCeremony] = useState(false);
  const [fallbackPinInput, setFallbackPinInput] = useState("");
  const [editingSchedule, setEditingSchedule] = useState(false);
  const [draftShipDate, setDraftShipDate] = useState("");
  const [draftCallDate, setDraftCallDate] = useState("");
  const [draftCallTime, setDraftCallTime] = useState("20:00");
  const [repairBanner, setRepairBanner] = useState<{
    changedCount: number;
    unchangedCount: number;
    strategy: string;
    explanation: string;
  } | null>(null);

  const [origin, setOrigin] = useState("");

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  const switchTab = useCallback(
    (nextTab: TabId) => {
      scrollPositionsRef.current[activeTab] = window.scrollY;
      setActiveTab(nextTab);
      requestAnimationFrame(() => {
        window.scrollTo({
          top: scrollPositionsRef.current[nextTab] ?? 0,
          behavior: "auto",
        });
      });
    },
    [activeTab]
  );

  const loadExchange = useCallback(async () => {
    const ctrl = new AbortController();
    const timeoutId = setTimeout(() => ctrl.abort(), 5000);
    try {
      const res = await fetch(`/api/exchanges/${organizerCode}`, {
        cache: "no-store",
        signal: ctrl.signal,
      });
      const data = await res.json();
      if (
        res.status === 401 &&
        (data.accountRequired || data.pinRequired || data.setupLockRequired)
      ) {
        setGate({
          kind: data.accountRequired
            ? "accountRequired"
            : data.setupLockRequired
              ? "setupLockRequired"
              : "pinRequired",
          ownerUsername: data.ownerUsername,
          exchangeTitle: data.exchangeTitle || "Host Workspace",
          joinCode: data.joinCode,
        });
        setExchange(null);
      } else if (res.status === 403 && data.wrongAccount) {
        setGate({
          kind: "wrongAccount",
          ownerUsername: data.ownerUsername,
          exchangeTitle: data.exchangeTitle || "Host Workspace",
          joinCode: data.joinCode,
        });
        setExchange(null);
      } else if (!res.ok) {
        setError(data.error || "Could not load exchange.");
      } else {
        setGate(null);
        setExchange(data);
        setError(null);
        saveRecentExchange({
          id: data.id,
          title: data.title,
          joinCode: data.joinCode,
          role: "organizer",
          path: `/e/${data.organizerCode}`,
          updatedAt: new Date().toISOString(),
        });
      }
    } catch {
      setError("Network error loading exchange.");
    } finally {
      clearTimeout(timeoutId);
      setLoading(false);
    }
  }, [organizerCode]);

  async function handleUnlockOrganizer(e?: React.FormEvent, claimAccount = false) {
    e?.preventDefault();
    setGateBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/exchanges/${organizerCode}/unlock`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          claimAccount ? { claimAccount: true } : { pin: gatePin.trim() }
        ),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not unlock host dashboard.");
        return;
      }
      setGatePin("");
      setLoading(true);
      await loadExchange();
    } catch {
      setError("Network error unlocking host dashboard.");
    } finally {
      setGateBusy(false);
    }
  }

  useEffect(() => {
    if (initialExchange !== undefined || initialNotFound || initialGate) {
      if (initialExchange) {
        saveRecentExchange({
          id: initialExchange.id,
          title: initialExchange.title,
          joinCode: initialExchange.joinCode,
          role: "organizer",
          path: `/e/${initialExchange.organizerCode}`,
          updatedAt: new Date().toISOString(),
        });
      }
      setLoading(false);
      return;
    }
    void loadExchange();
  }, [initialExchange, initialNotFound, initialGate, loadExchange]);

  // Auto-sync newly joined friends, reveals, and cheers every 15s + on tab focus
  useEffect(() => {
    if (!exchange || gate) return;
    const onFocusOrVisible = () => {
      if (document.visibilityState === "visible") {
        void loadExchange();
      }
    };
    const intervalId = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void loadExchange();
      }
    }, 15000);
    window.addEventListener("focus", onFocusOrVisible);
    document.addEventListener("visibilitychange", onFocusOrVisible);
    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener("focus", onFocusOrVisible);
      document.removeEventListener("visibilitychange", onFocusOrVisible);
    };
  }, [loadExchange, exchange, gate]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 44);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // '/' keyboard shortcut for Search Expand (UI Motion PDF #8)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.key === "/") {
        e.preventDefault();
        setActiveTab("participants");
        setSearchOpen(true);
        setTimeout(() => searchInputRef.current?.focus(), 60);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const activeParticipants = useMemo(
    () => exchange?.participants.filter((p) => p.status === "active") ?? [],
    [exchange]
  );

  const filteredParticipants = useMemo(() => {
    if (!exchange) return [];
    const q = searchQuery.trim().toLowerCase();
    if (!q) return exchange.participants;
    return exchange.participants.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        (p.city ?? "").toLowerCase().includes(q) ||
        p.timezone.toLowerCase().includes(q)
    );
  }, [exchange, searchQuery]);

  async function handleCopyAllLinks() {
    if (!exchange) return;
    // Share ONLY the safe Room Join Link in group chats — never expose individual /r/ tokens!
    const text = `Join our Secret Santa room "${exchange.title}"!\n${origin}/join/${exchange.joinCode}\nRoom Code: ${exchange.joinCode}`;
    if (await copyToClipboard(text)) {
      setToast("Copied safe room invite link for your group chat");
      setTimeout(() => setToast(null), 2400);
    }
  }

  async function handleSendCheer(message: string) {
    if (!exchange) return;
    const res = await fetch(`/api/exchanges/${organizerCode}/cheer`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message }),
    });
    const data = await res.json();
    if (res.ok && data.exchange) {
      setExchange(data.exchange);
      setConfettiTick((t) => t + 1);
      setToast(
        data.emailedCount > 0
          ? `Cheer posted! Alerted ${data.emailedCount} friend(s).`
          : "Cheer posted to everyone's portal!"
      );
      setTimeout(() => setToast(null), 2600);
    } else {
      setError(data.error || "Could not send cheer.");
    }
  }

  async function handleToggleRevealNight() {
    if (!exchange) return;
    const next = !exchange.revealNightOpen;
    const res = await fetch(`/api/exchanges/${organizerCode}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ revealNightOpen: next }),
    });
    const data = await res.json();
    if (res.ok) {
      setExchange(data);
      if (next) setConfettiTick((t) => t + 1);
      setToast(
        next
          ? "Reveal Night unlocked! Friends can now check their Santa guesses."
          : "Reveal Night hidden again."
      );
      setTimeout(() => setToast(null), 2800);
    }
  }

  async function handleAddParticipant(e: React.FormEvent) {
    e.preventDefault();
    if (!newName.trim()) return;
    const res = await fetch(`/api/exchanges/${organizerCode}/participants`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: newName.trim(),
        city: newCity.trim(),
        timezone: newTz,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Could not add participant.");
      return;
    }
    setExchange(data);
    setNewName("");
    setNewCity("");
  }

  async function handleDeleteParticipant(participantId: string) {
    const res = await fetch(
      `/api/exchanges/${organizerCode}/participants?participantId=${encodeURIComponent(
        participantId
      )}`,
      { method: "DELETE" }
    );
    const data = await res.json();
    if (res.ok) setExchange(data);
    else setError(data.error || "Could not remove participant.");
  }

  async function handleHostJoin() {
    setError(null);
    setHostSelfBusy(true);
    try {
      const res = await fetch(`/api/exchanges/${organizerCode}/participants`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ joinAsHost: true }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not join exchange.");
        return;
      }
      setExchange(data);
      setToast("You joined this exchange!");
      setTimeout(() => setToast(null), 2200);
    } finally {
      setHostSelfBusy(false);
    }
  }

  async function handleHostLeave(participantId: string) {
    setError(null);
    setHostSelfBusy(true);
    try {
      const res = await fetch(
        `/api/exchanges/${organizerCode}/participants?participantId=${encodeURIComponent(
          participantId
        )}`,
        { method: "DELETE" }
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not leave exchange.");
        return;
      }
      setExchange(data);
      setToast("You left this exchange.");
      setTimeout(() => setToast(null), 2200);
    } finally {
      setHostSelfBusy(false);
    }
  }

  async function handleAddExclusion(e: React.FormEvent) {
    e.preventDefault();
    if (!exclGiver || !exclReceiver || exclGiver === exclReceiver) return;
    const res = await fetch(`/api/exchanges/${organizerCode}/exclusions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        giverId: exclGiver,
        receiverId: exclReceiver,
        bidirectional: exclBidirectional,
        reason: exclReason.trim(),
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setExchange(data);
      setExclReason("");
    } else {
      setError(data.error || "Could not add exclusion.");
    }
  }

  async function handleDeleteExclusion(exclusionId: string) {
    const res = await fetch(
      `/api/exchanges/${organizerCode}/exclusions?exclusionId=${encodeURIComponent(
        exclusionId
      )}`,
      { method: "DELETE" }
    );
    const data = await res.json();
    if (res.ok) setExchange(data);
  }

  async function handleToggleCycleMode(avoidMutual: boolean) {
    const minCycleLength = avoidMutual ? 3 : 2;
    const res = await fetch(`/api/exchanges/${organizerCode}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ minCycleLength }),
    });
    const data = await res.json();
    if (res.ok) setExchange(data);
  }

  async function handleSaveSchedule(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const dateError = validateExchangeDates(draftShipDate, draftCallDate);
    if (dateError) {
      setError(dateError);
      return;
    }
    const res = await fetch(`/api/exchanges/${organizerCode}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        shippingDeadline: draftShipDate,
        exchangeDate: draftCallDate,
        exchangeTime: draftCallTime,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setExchange(data);
      setEditingSchedule(false);
      setToast("Updated shipping & call schedule");
      setTimeout(() => setToast(null), 2200);
    } else {
      setError(data.error || "Could not update schedule.");
    }
  }

  async function handleRunDraw() {
    setError(null);
    const res = await fetch(`/api/exchanges/${organizerCode}/draw`, {
      method: "POST",
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Failed to run draw.");
      return;
    }
    setExchange(data);
    setConfettiTick((t) => t + 1);
    setShowDrawCeremony(true);
  }

  async function handleResetParticipantPin(participantId: string, name: string) {
    const res = await fetch(`/api/exchanges/${organizerCode}/reset-pin`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ participantId }),
    });
    const data = await res.json();
    if (res.ok) {
      setExchange(data);
      setToast(`Reset personal PIN lock for ${name}`);
      setTimeout(() => setToast(null), 2200);
    }
  }

  async function handleSaveOrganizerPin(e: React.FormEvent) {
    e.preventDefault();
    if (fallbackPinInput.trim().length < 4) return;
    const res = await fetch(`/api/exchanges/${organizerCode}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ organizerPin: fallbackPinInput.trim() }),
    });
    const data = await res.json();
    if (res.ok) {
      setExchange(data);
      setFallbackPinInput("");
      setToast("Saved organizer recovery passcode");
      setTimeout(() => setToast(null), 2200);
    }
  }

  async function handleConfirmDropout() {
    if (!dropoutTargetId) return;
    setError(null);
    const res = await fetch(`/api/exchanges/${organizerCode}/dropout`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ participantId: dropoutTargetId }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Could not repair draw.");
      setDropoutTargetId(null);
      return;
    }
    setExchange(data.exchange);
    setRepairBanner(data.repair);
    setDropoutTargetId(null);
  }

  if (loading) {
    return <OrganizerSkeleton />;
  }

  if (gate) {
    const isAccountGate =
      gate.kind === "accountRequired" || gate.kind === "wrongAccount";
    return (
      <div className="flex min-h-screen flex-col justify-between bg-surface bg-editorial-grid">
        <div className="mx-auto flex w-full max-w-md flex-1 items-center justify-center px-4 py-12">
          <div className="w-full overflow-hidden rounded-2xl border border-gold/35 bg-white shadow-[0_18px_46px_-22px_rgba(26,22,19,0.28)]">
            <HolidayAirmailStripe heightClass="h-[5px]" />
            <div className="p-7">
              <div className="flex items-center gap-3">
                <BrandLogo size="md" href={null} />
                <div>
                  <p className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-danger">
                    Protected Host Workspace
                  </p>
                  <h1 className="font-serif text-xl font-medium text-ink">
                    {gate.exchangeTitle}
                  </h1>
                </div>
              </div>

              {isAccountGate ? (
                <div className="mt-4 space-y-3">
                  <p className="text-xs leading-relaxed text-ink-muted">
                    {gate.kind === "wrongAccount"
                      ? `This workspace belongs to @${gate.ownerUsername}. Switch accounts to manage it.`
                      : `Locked to @${gate.ownerUsername} so nobody can open this dashboard just from the URL.`}
                  </p>
                  <button
                    type="button"
                    onClick={() => setAuthModalOpen(true)}
                    className="btn-tactile inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-sm font-medium text-white hover:bg-accent-hover"
                  >
                    <Lock className="h-4 w-4" />
                    Sign in as @{gate.ownerUsername}
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={(e) => void handleUnlockOrganizer(e)}
                  className="mt-4 space-y-3"
                >
                  <p className="text-xs leading-relaxed text-ink-muted">
                    {gate.kind === "setupLockRequired"
                      ? "Protect this room with a host passcode (4+ chars) or link it to your account before opening the dashboard."
                      : "Enter your host passcode to unlock participant links, rules, and draw controls."}
                  </p>
                  <PasswordInput
                    value={gatePin}
                    onChange={(e) => {
                      setGatePin(e.target.value);
                      setError(null);
                    }}
                    placeholder={
                      gate.kind === "setupLockRequired"
                        ? "Create host passcode (4+ chars)"
                        : "Enter host passcode"
                    }
                    toggleLabel="host passcode"
                    className="w-full rounded-xl border border-black/15 bg-surface px-3.5 py-2.5 text-sm text-ink outline-none focus:border-accent focus:bg-white dark:border-white/15 dark:focus:bg-[#151a40]"
                  />
                  {error && (
                    <p className="rounded-lg border border-danger/30 bg-danger-soft/50 px-3 py-2 text-xs text-danger">
                      {error}
                    </p>
                  )}
                  <button
                    type="submit"
                    disabled={gateBusy || gatePin.trim().length < 4}
                    className="btn-tactile inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-sm font-medium text-white hover:bg-accent-hover disabled:opacity-55"
                  >
                    <Lock className="h-4 w-4" />
                    {gateBusy
                      ? "Unlocking…"
                      : gate.kind === "setupLockRequired"
                        ? "Lock & open dashboard"
                        : "Unlock dashboard"}
                  </button>
                  {gate.kind === "setupLockRequired" && (
                    <button
                      type="button"
                      disabled={gateBusy}
                      onClick={() => void handleUnlockOrganizer(undefined, true)}
                      className="min-h-[40px] w-full rounded-xl border border-black/15 bg-surface px-4 py-2 text-xs font-medium text-ink hover:border-accent/40 hover:text-accent"
                    >
                      Or lock to my signed-in account
                    </button>
                  )}
                </form>
              )}
            </div>
          </div>
        </div>
        <AuthModal
          open={authModalOpen}
          onClose={() => setAuthModalOpen(false)}
          onSuccess={() => {
            setAuthModalOpen(false);
            setLoading(true);
            void loadExchange();
          }}
        />
        <WinterVillageFooter />
      </div>
    );
  }

  if (!exchange) {
    return (
      <div className="flex min-h-screen flex-col justify-between bg-surface bg-editorial-grid">
        <div className="mx-auto flex w-full max-w-lg flex-1 items-center justify-center px-4 py-12">
          <div className="w-full rounded-xl border border-black/15 bg-white p-8 text-center">
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-accent">
              Workspace Not Found
            </p>
            <div className="my-4">
              <SleepingCatIllustration />
            </div>
            <h1 className="font-serif text-2xl font-medium text-ink">
              This organizer link is taking a nap
            </h1>
            <p className="mt-2 text-xs leading-relaxed text-ink-muted">
              {error ||
                "The organizer link may be incomplete. Use your Group Code + recovery passcode or pick from your recent exchanges."}
            </p>
            <RecoveryActionsBar />
          </div>
        </div>
        <WinterVillageFooter />
      </div>
    );
  }

  const navItems: NavTabItem<TabId>[] = [
    {
      id: "participants",
      label: "People",
      icon: <Users className="h-4 w-4" />,
      badgeCount: activeParticipants.length,
      shortcuts: [
        { label: "Copy all invite links", onSelect: handleCopyAllLinks },
        {
          label: "Search participants",
          onSelect: () => {
            switchTab("participants");
            setSearchOpen(true);
            setTimeout(() => searchInputRef.current?.focus(), 60);
          },
        },
      ],
    },
    {
      id: "rules",
      label: "Rules & Draw",
      icon: <SlidersHorizontal className="h-4 w-4" />,
      badgeDot: !exchange.feasibility.feasible,
      shortcuts: [
        {
          label: "Check constraint feasibility",
          onSelect: () => switchTab("rules"),
        },
      ],
    },
    {
      id: "privacy",
      label: "Audit & Info",
      icon: <ShieldCheck className="h-4 w-4" />,
      badgeCount: exchange.repairHistory.length,
    },
  ];

  const participantById = new Map(exchange.participants.map((p) => [p.id, p]));
  const dropoutTarget = dropoutTargetId
    ? participantById.get(dropoutTargetId)
    : null;

  return (
    <div
      className="animate-handoff-in min-h-screen bg-surface bg-editorial-grid pb-28 md:pb-14"
      onTouchStart={(e) => {
        const t = e.touches[0];
        touchStartRef.current = { x: t.clientX, y: t.clientY };
      }}
      onTouchEnd={(e) => {
        if (!touchStartRef.current || dropoutTarget) return;
        const t = e.changedTouches[0];
        const dx = t.clientX - touchStartRef.current.x;
        const dy = t.clientY - touchStartRef.current.y;
        touchStartRef.current = null;
        if (Math.abs(dx) < 64 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
        const idx = TAB_ORDER.indexOf(activeTab);
        if (dx < 0 && idx < TAB_ORDER.length - 1) {
          switchTab(TAB_ORDER[idx + 1]);
        } else if (dx > 0 && idx > 0) {
          switchTab(TAB_ORDER[idx - 1]);
        }
      }}
    >
      {/* Sticky Navigation Bar + Collapsing Title (Navigation PDF #9) */}
      <header className="festive-header sticky top-0 z-30 shadow-md">
        <HolidayAirmailStripe heightClass="h-[4px]" />
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              href="/"
              aria-label="Home"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#F6D686]/45 bg-black/20 text-[#FFF8EC] transition-colors hover:bg-black/35"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <BrandLogo size="md" className="hidden sm:block" />
            <div className="min-w-0">
              {scrolled ? (
                <div className="flex items-center gap-2">
                  <span className="truncate font-serif text-base font-medium text-[#FFF8EC]">
                    {exchange.title}
                  </span>
                  <span className="shrink-0 font-mono text-xs text-[#F6DF9B]">
                    {exchange.joinCode}
                  </span>
                </div>
              ) : (
                <span className="font-mono text-xs uppercase tracking-[0.14em] text-[#F6DF9B]">
                  Organizer Workspace · {exchange.joinCode}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <ThemeToggle compact />
            <div className="hidden md:block">
              <SegmentedPillTabs
                items={navItems}
                activeId={activeTab}
                onChange={switchTab}
              />
            </div>
            <OriginMenu
              actions={[
                {
                  label: "Copy all invite links",
                  description: "Formatted list for group chat",
                  icon: <ClipboardList className="h-4 w-4" />,
                  onSelect: handleCopyAllLinks,
                },
                {
                  label: "Jump to Rules & Draw",
                  description: "Check constraints or exclusions",
                  icon: <SlidersHorizontal className="h-4 w-4" />,
                  onSelect: () => switchTab("rules"),
                },
                {
                  label: "Open Algorithm Sandbox",
                  description: "Visualize dropout repair math",
                  icon: <Sparkles className="h-4 w-4" />,
                  onSelect: () => router.push("/demo"),
                },
              ]}
            />
          </div>
        </div>
      </header>
      <HolidayStringLights className="-mb-2" />

      <main className="mx-auto max-w-[1440px] space-y-6 px-4 pt-6 sm:px-6 lg:px-8">
        {/* Editorial Masthead + Operational Readiness Ledger (no puffy card nesting) */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h1 className="font-serif text-3xl font-medium tracking-[-0.02em] text-ink sm:text-4xl">
              {exchange.title}
            </h1>
            <span
              className={`inline-flex items-center gap-1.5 font-mono text-xs font-medium ${
                exchange.status === "drawn" ? "text-accent" : "text-ink-muted"
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  exchange.status === "drawn" ? "bg-accent" : "bg-amber-500"
                }`}
              />
              {exchange.status === "drawn" ? "DRAW SEALED" : "DRAFT"}
            </span>
          </div>

          <div className="grid grid-cols-1 divide-y divide-black/10 border-y border-black/10 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            <div className="flex flex-wrap items-center justify-between gap-2 py-3 sm:pr-4">
              <div>
                <p className="font-mono text-xs uppercase tracking-wider text-ink-subtle">
                  Group Code &amp; Invite
                </p>
                <p className="mt-0.5 font-mono text-sm font-semibold text-ink">
                  {exchange.joinCode}
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <CopyButton
                  text={exchange.joinCode}
                  label="Code"
                  copiedLabel="Copied"
                />
                <CopyButton
                  text={`${origin}/join/${exchange.joinCode}`}
                  label="Invite link"
                  copiedLabel="Link copied"
                />
              </div>
            </div>

            <div className="py-3 sm:px-4">
              <div className="flex items-center justify-between gap-2">
                <p className="font-mono text-xs uppercase tracking-wider text-ink-subtle">
                  Budget &amp; Call Time
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setDraftShipDate(exchange.shippingDeadline || "2026-12-15");
                    setDraftCallDate(exchange.exchangeDate || "2026-12-25");
                    setDraftCallTime(exchange.exchangeTime || "20:00");
                    setEditingSchedule((v) => !v);
                  }}
                  aria-expanded={editingSchedule}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                    editingSchedule
                      ? "border-accent/50 bg-accent-soft text-accent dark:border-[#6EE7B7]/45 dark:bg-[#1D3529] dark:text-[#6EE7B7]"
                      : "border-black/15 bg-surface-subtle text-ink hover:border-accent/45 hover:bg-accent-soft/50 hover:text-accent dark:border-white/15 dark:bg-[#1A2D24] dark:text-[#F4F1EA] dark:hover:border-[#6EE7B7]/45 dark:hover:text-[#6EE7B7]"
                  }`}
                >
                  <CalendarClock className="h-3.5 w-3.5 shrink-0 text-accent dark:text-[#6EE7B7]" />
                  <span>{editingSchedule ? "Close" : "Edit dates"}</span>
                </button>
              </div>
              <p className="mt-0.5 font-mono text-sm font-medium text-ink">
                {formatBudget(exchange.budgetAmount, exchange.currency)} ·{" "}
                {formatDateShort(exchange.exchangeDate)}{" "}
                <span className="text-xs text-ink-muted">
                  ({formatTime12Short(exchange.exchangeTime || "20:00")}{" "}
                  {getTimezoneOption(exchange.hostTimezone).shortLabel.split(" ")[0]})
                </span>
              </p>
            </div>

            <div className="py-3 sm:pl-4">
              <p className="font-mono text-xs uppercase tracking-wider text-ink-subtle">
                Readiness
              </p>
              <p className="mt-0.5 text-sm text-ink">
                <span className="font-mono font-medium">
                  {activeParticipants.filter((p) => p.wishlistCount > 0).length}/
                  {activeParticipants.length}
                </span>{" "}
                wishlists ·{" "}
                <span className="font-mono font-medium">
                  {activeParticipants.filter((p) => p.hasDeliveryInfo).length}/
                  {activeParticipants.length}
                </span>{" "}
                addresses
              </p>
            </div>
          </div>

          {editingSchedule && (
            <form
              onSubmit={handleSaveSchedule}
              className="mt-3 flex flex-wrap items-end justify-between gap-4 rounded-xl border border-black/15 bg-white p-4"
            >
              <div className="flex flex-wrap items-end gap-4">
                <div>
                  <label className="mb-1.5 block font-mono text-xs uppercase tracking-wider text-ink-muted">
                    Ship By Date
                  </label>
                  <SmoothDatePicker
                    value={draftShipDate}
                    onChange={setDraftShipDate}
                    ariaLabel="Update shipping deadline"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block font-mono text-xs uppercase tracking-wider text-ink-muted">
                    Gift Open Date &amp; Time
                  </label>
                  <SmoothDateTimePicker
                    dateValue={draftCallDate}
                    timeValue={draftCallTime}
                    onDateChange={setDraftCallDate}
                    onTimeChange={setDraftCallTime}
                    ariaLabel="Update gift open date and time"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="min-h-[40px] rounded-xl bg-accent px-5 py-2 text-xs font-medium text-white transition-colors hover:bg-accent-hover"
              >
                Save dates
              </button>
            </form>
          )}
        </section>
        {toast && (
          <div className="animate-mask-wipe rounded-xl border border-accent/25 bg-accent-soft/80 px-4 py-2.5 text-xs font-medium text-accent">
            {toast}
          </div>
        )}

        {error && (
          <div className="flex items-start justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-danger">
            <span>{error}</span>
            <button
              type="button"
              onClick={() => setError(null)}
              className="text-xs font-medium underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {repairBanner && (
          <div className="animate-mask-wipe rounded-2xl border border-accent/25 bg-white p-5 shadow-card">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-accent">
                  <GitBranch className="h-3.5 w-3.5" />
                  Minimal-Change Dropout Repair Complete
                </div>
                <p className="mt-1.5 text-sm font-medium text-ink">
                  {repairBanner.explanation}
                </p>
                <p className="mt-1 text-xs text-ink-muted">
                  To preserve privacy, the organizer view does not reveal whose
                  recipient changed. Copy this group message so only affected
                  people need to check their link:
                </p>
              </div>
              <CopyButton
                text={`Quick Secret Santa update for ${exchange.title}: Someone had to drop out, so we repaired the draw with minimal changes (${repairBanner.changedCount} updated, ${repairBanner.unchangedCount} unchanged). Please open your private link to see if your match updated!`}
                label="Copy group notice"
                copiedLabel="Notice copied"
              />
            </div>
          </div>
        )}

        {/* TAB 1: PARTICIPANTS */}
        {activeTab === "participants" && (
          <section className="space-y-4">
            <OrganizerMissionStrip
              title={exchange.title}
              joinCode={exchange.joinCode}
              status={exchange.status}
              feasible={exchange.feasibility.feasible}
              participants={activeParticipants}
              exchangeDate={exchange.exchangeDate}
              exchangeTime={exchange.exchangeTime || "20:00"}
              origin={origin}
              giftStats={exchange.giftStats}
              guessStats={exchange.guessStats}
              revealNightOpen={exchange.revealNightOpen}
              latestCheer={exchange.cheers[0]}
              onJumpToDraw={() => switchTab("rules")}
              onSendCheer={handleSendCheer}
              onToggleRevealNight={handleToggleRevealNight}
            />

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div>
                <h2 className="text-base font-semibold text-ink">
                  Participants &amp; Private Links
                </h2>
                <p className="text-xs text-ink-muted">
                  Share each person&apos;s private link with them.{" "}
                  {exchange.status === "draft"
                    ? "They can fill out wishlists & shipping addresses before the draw."
                    : "Matches are sealed — you cannot see who anyone drew."}
                </p>
              </div>

              {/* Search expand (UI Motion PDF #8): smooth width expansion + '/' hint */}
              <div
                className="flex h-10 items-center overflow-hidden rounded-full border border-black/10 bg-white shadow-sm transition-all duration-200"
                style={{
                  width: searchOpen ? 236 : 40,
                  transitionTimingFunction: "cubic-bezier(0.3, 1.25, 0.5, 1)",
                }}
              >
                <button
                  type="button"
                  onClick={() => {
                    if (searchOpen && !searchQuery) {
                      setSearchOpen(false);
                    } else {
                      setSearchOpen(true);
                      setTimeout(() => searchInputRef.current?.focus(), 80);
                    }
                  }}
                  aria-label="Search participants"
                  className="flex h-10 w-10 shrink-0 items-center justify-center text-ink-muted transition-colors hover:text-ink"
                >
                  <Search className="h-4 w-4" />
                </button>
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onBlur={() => {
                    if (!searchQuery.trim()) setSearchOpen(false);
                  }}
                  placeholder="Filter name or city…"
                  className={`w-full bg-transparent pr-2 text-xs text-ink outline-none transition-opacity duration-150 ${
                    searchOpen ? "opacity-100" : "pointer-events-none opacity-0"
                  }`}
                />
                {searchOpen && (
                  <kbd className="mr-2.5 shrink-0 rounded border border-black/10 bg-surface px-1.5 py-0.5 font-mono text-xs text-ink-subtle">
                    /
                  </kbd>
                )}
              </div>
            </div>

            {(() => {
              const hostParticipant = exchange.ownerUsername
                ? exchange.participants.find(
                    (p) =>
                      p.status === "active" &&
                      p.claimedUsername &&
                      p.claimedUsername === exchange.ownerUsername
                  )
                : undefined;
              if (!exchange.ownerUsername && !hostParticipant) return null;
              if (!hostParticipant && exchange.status !== "draft") return null;

              return (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-accent/25 bg-accent-soft/35 px-4 py-3 dark:border-indigo-400/30 dark:bg-indigo-950/35">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-ink">
                      {hostParticipant
                        ? `You’re participating as ${hostParticipant.name}`
                        : "Want to join the gift draw too?"}
                    </p>
                    <p className="text-xs text-ink-muted">
                      {hostParticipant
                        ? "Linked to your account — no extra PIN needed."
                        : `Join directly as @${exchange.ownerUsername} without using the invite link.`}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    {hostParticipant ? (
                      <>
                        <Link
                          href={`/r/${hostParticipant.revealToken}`}
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-accent px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-accent-hover"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          Open my portal
                        </Link>
                        {exchange.status === "draft" && (
                          <button
                            type="button"
                            disabled={hostSelfBusy}
                            onClick={() => void handleHostLeave(hostParticipant.id)}
                            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-danger/35 bg-white px-3.5 py-2 text-xs font-medium text-danger transition-colors hover:bg-danger-soft/50 disabled:opacity-50 dark:bg-transparent"
                          >
                            <LogOut className="h-3.5 w-3.5" />
                            Leave
                          </button>
                        )}
                      </>
                    ) : (
                      <button
                        type="button"
                        disabled={hostSelfBusy}
                        onClick={() => void handleHostJoin()}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-accent px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-accent-hover disabled:opacity-50"
                      >
                        <UserPlus className="h-3.5 w-3.5" />
                        {hostSelfBusy ? "Joining…" : "Join exchange"}
                      </button>
                    )}
                  </div>
                </div>
              );
            })()}

            {exchange.status === "draft" && (
              <form
                onSubmit={handleAddParticipant}
                className="grid grid-cols-1 gap-2 rounded-2xl border border-black/10 bg-white p-3 shadow-card sm:grid-cols-[1.2fr_1fr_1fr_auto]"
              >
                <input
                  type="text"
                  placeholder="Add participant name"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="rounded-xl border border-black/10 bg-surface px-3 py-2 text-sm outline-none focus:border-accent focus:bg-white"
                />
                <input
                  type="text"
                  placeholder="City (optional)"
                  value={newCity}
                  onChange={(e) => setNewCity(e.target.value)}
                  className="rounded-xl border border-black/10 bg-surface px-3 py-2 text-sm outline-none focus:border-accent focus:bg-white"
                />
                <select
                  value={newTz}
                  onChange={(e) => setNewTz(e.target.value)}
                  className="rounded-xl border border-black/10 bg-surface px-2.5 py-2 text-xs outline-none focus:border-accent focus:bg-white"
                >
                  {TIMEZONE_OPTIONS.map((tz) => (
                    <option key={tz.id} value={tz.id}>
                      {tz.shortLabel} — {tz.id}
                    </option>
                  ))}
                </select>
                <button
                  type="submit"
                  className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl bg-accent px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-accent-hover"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add
                </button>
              </form>
            )}

            {filteredParticipants.length === 0 && (
              <div className="rounded-xl border border-dashed border-black/20 bg-white p-8 text-center">
                <p className="font-serif text-lg font-medium text-ink">
                  Your gift room is open — waiting for friends to join!
                </p>
                <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-ink-muted">
                  Share your room link or Room Code{" "}
                  <strong className="font-mono text-ink">{exchange.joinCode}</strong>{" "}
                  above. Friends enter their own name, city, wishlist, and Vibe
                  Quiz — or add someone manually using the form right above.
                </p>
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
              {filteredParticipants.map((p) => {
                const revealUrl = `${origin}/r/${p.revealToken}`;
                return (
                  <div
                    key={p.id}
                    className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border border-black/15 bg-white p-4 transition-colors sm:px-5 ${
                      p.status === "dropped"
                        ? "bg-surface-subtle/60 opacity-65"
                        : "hover:border-black/25 hover:bg-surface/40"
                    }`}
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <span
                        aria-hidden="true"
                        className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${
                          p.status === "dropped"
                            ? "border-black/10 bg-surface text-ink-subtle"
                            : exchange.status === "drawn"
                              ? p.hasRevealed
                                ? "border-accent/35 bg-accent-soft text-accent"
                                : "border-danger/25 bg-red-50/70 text-danger dark:border-red-500/30 dark:bg-red-950/35"
                              : "border-black/10 bg-surface text-accent"
                        }`}
                      >
                        {exchange.status === "drawn" && p.hasRevealed ? (
                          <Gift className="h-4 w-4" />
                        ) : (
                          <Mail className="h-4 w-4" />
                        )}
                      </span>
                      <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                        <span className="text-base font-medium text-ink">
                          {p.name}
                        </span>
                        {p.status === "dropped" ? (
                          <span className="inline-flex items-center gap-1.5 font-mono text-xs text-danger">
                            <span className="h-1.5 w-1.5 rounded-full bg-danger" />
                            Dropped
                          </span>
                        ) : exchange.status === "drawn" ? (
                          <span
                            className={`inline-flex items-center gap-1.5 font-mono text-xs ${
                              p.hasRevealed ? "text-accent" : "text-ink-muted"
                            }`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                p.hasRevealed ? "bg-accent" : "bg-black/25"
                              }`}
                            />
                            {p.hasRevealed ? "Opened link" : "Ready to reveal"}
                          </span>
                        ) : null}
                        {p.claimedUsername && (
                          <span className="font-mono text-xs text-accent">
                            @{p.claimedUsername}
                          </span>
                        )}
                        {p.hasPin && (
                          confirmResetPinId === p.id ? (
                            <span className="inline-flex items-center gap-1 rounded-full border border-gold/50 bg-gold-soft/80 px-2 py-0.5 font-mono text-xs font-semibold text-ink">
                              <span>Clear PIN?</span>
                              <button
                                type="button"
                                onClick={() => {
                                  setConfirmResetPinId(null);
                                  void handleResetParticipantPin(p.id, p.name);
                                }}
                                className="rounded bg-danger px-1.5 py-0.5 text-xs font-semibold text-white hover:opacity-90"
                              >
                                Yes
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmResetPinId(null)}
                                className="rounded px-1 py-0.5 text-ink-muted hover:text-ink"
                              >
                                No
                              </button>
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmResetPinId(p.id)}
                              title={`Clear ${p.name}'s forgotten 4-digit PIN so they can set a new one`}
                              className="inline-flex items-center gap-1 rounded-full border border-gold/40 bg-gold-soft/60 px-2 py-0.5 font-mono text-xs font-semibold text-gold transition-colors hover:border-danger/45 hover:bg-danger-soft/60 hover:text-danger"
                            >
                              <KeyRound className="h-3 w-3" />
                              <span>PIN locked</span>
                              <span className="opacity-70">·</span>
                              <RotateCcw className="h-2.5 w-2.5" />
                              <span>Clear</span>
                            </button>
                          )
                        )}
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-muted">
                        <span>
                          {p.city ? `${p.city} · ` : ""}
                          {getTimezoneOption(p.timezone).shortLabel}
                          {origin && (
                            <>
                              {" "}
                              ·{" "}
                              <span className="font-mono text-ink">
                                {formatLocalTimeForZone(p.timezone)}
                              </span>
                            </>
                          )}
                        </span>
                        <span className="font-mono text-xs">
                          {p.wishlistCount} wishlist
                        </span>
                        {p.hasVibeQuiz && (
                          <span className="font-mono text-xs text-accent">
                            Vibe Quiz
                          </span>
                        )}
                        {p.hasEmail && (
                          <span className="font-mono text-xs">
                            Alerts on
                          </span>
                        )}
                        {p.hasDeliveryInfo && (
                          <span className="font-mono text-xs">
                            Address saved
                          </span>
                        )}
                      </div>
                      </div>
                    </div>

                    {p.status === "active" && (
                      <div className="flex flex-wrap items-center gap-2">
                        <CopyButton
                          text={revealUrl}
                          label="Copy DM link"
                          copiedLabel="DM copied"
                        />
                        <a
                          href={buildWhatsAppShareUrl(
                            `Hey ${p.name}! Here is your private Secret Santa link for "${exchange.title}" — keep it secret:\n${revealUrl}`
                          )}
                          target="_blank"
                          rel="noreferrer"
                          title={`Send private link to ${p.name} via WhatsApp DM`}
                          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-accent/30 bg-accent-soft/50 px-3 py-1.5 text-xs font-medium text-accent transition-colors hover:bg-accent-soft"
                        >
                          <Share2 className="h-3.5 w-3.5" />
                          <span>DM</span>
                        </a>
                        {exchange.status === "draft" ? (
                          <>
                            <Link
                              href={`/r/${p.revealToken}`}
                              target="_blank"
                              className="inline-flex min-h-[40px] items-center rounded-lg border border-black/10 px-3 py-1.5 text-xs font-medium text-ink-muted transition-colors hover:bg-surface-subtle hover:text-ink"
                            >
                              Preview
                            </Link>
                            {confirmRemoveId === p.id ? (
                              <span className="inline-flex items-center gap-1 rounded-lg border border-danger/35 bg-danger-soft/60 px-2 py-1 text-xs font-medium text-danger">
                                <span>Remove?</span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setConfirmRemoveId(null);
                                    void handleDeleteParticipant(p.id);
                                  }}
                                  className="rounded bg-danger px-2 py-0.5 text-xs font-semibold text-white hover:opacity-90"
                                >
                                  Yes
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmRemoveId(null)}
                                  className="rounded px-1.5 py-0.5 text-ink-muted hover:text-ink"
                                >
                                  No
                                </button>
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmRemoveId(p.id)}
                                title={`Remove ${p.name} before the draw is sealed`}
                                aria-label={`Remove ${p.name}`}
                                className="inline-flex min-h-[40px] items-center gap-1 rounded-lg border border-black/10 px-2.5 py-1.5 text-xs font-medium text-ink-subtle transition-colors hover:border-danger/35 hover:bg-danger-soft/50 hover:text-danger"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                <span className="hidden sm:inline">Remove</span>
                              </button>
                            )}
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setDropoutTargetId(p.id)}
                            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-red-200 bg-red-50/50 px-3 py-1.5 text-xs font-medium text-danger transition-colors hover:bg-red-50"
                          >
                            <UserMinus className="h-3.5 w-3.5" />
                            Dropout
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* TAB 2: RULES & DRAW */}
        {activeTab === "rules" && (
          <section className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[1fr_1.15fr]">
            <div className="space-y-5">
            {/* Feasibility Status Card */}
            <div
              className={`rounded-lg border p-5 ${
                exchange.feasibility.feasible
                  ? "border-black/15 bg-white"
                  : "border-amber-300 bg-amber-50/70"
              }`}
            >
              <div className="flex items-start gap-3">
                {exchange.feasibility.feasible ? (
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
                ) : (
                  <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
                )}
                <div className="space-y-1">
                  <h3 className="text-sm font-semibold text-ink">
                    {exchange.feasibility.feasible
                      ? "Constraint check passed — valid draw guaranteed"
                      : "Impossible constraints detected"}
                  </h3>
                  <p className="text-xs text-ink-muted">
                    {exchange.feasibility.activeCount} active participants ·{" "}
                    {exchange.feasibility.allowedEdgeCount} allowed pairings ·
                    Max matching {exchange.feasibility.maxMatchingSize}/
                    {exchange.feasibility.activeCount}
                  </p>
                  {exchange.feasibility.issues.map((issue, idx) => (
                    <div
                      key={idx}
                      className="mt-2 rounded-xl border border-amber-200 bg-white p-3 text-xs text-ink"
                    >
                      <p className="font-semibold text-amber-900">
                        {issue.title}
                      </p>
                      <p className="mt-0.5 text-ink-muted">
                        {issue.explanation}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Matching Cycle Rule & Draw Trigger */}
            <div className="rounded-lg border border-black/15 bg-white p-5">
              <SquashToggle
                checked={exchange.minCycleLength === 3}
                disabled={exchange.status !== "draft"}
                onChange={handleToggleCycleMode}
                label="Avoid 2-person mutual swaps (A ↔ B)"
                description="Ensures every gift loop involves at least 3 participants."
              />

              {exchange.status === "draft" ? (
                <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-black/5 pt-4">
                  <p className="max-w-md text-xs text-ink-muted">
                    Every match is sealed privately — even you as the host
                    cannot peek. Press and hold to lock rules and pair everyone.
                  </p>
                  <HoldToConfirmButton
                    label="Hold to lock & run blind draw"
                    holdingLabel="Sealing…"
                    completedLabel="Draw Sealed"
                    variant="accent"
                    disabled={!exchange.feasibility.feasible}
                    onConfirm={handleRunDraw}
                  />
                </div>
              ) : (
                <div className="mt-4 flex items-center gap-2 rounded-xl bg-accent-soft/60 px-3.5 py-2.5 text-xs font-medium text-accent">
                  <Lock className="h-4 w-4" />
                  Draw completed on {formatDateShort(exchange.drawnAt || "")}. Use
                  People → Dropout if someone leaves.
                </div>
              )}
            </div>
            </div>

            {/* Exclusions Manager */}
            <div className="rounded-xl border border-black/15 bg-white p-5">
              <h3 className="text-sm font-semibold text-ink">
                Exclusion rules ({exchange.exclusions.length})
              </h3>
              <p className="mt-0.5 text-xs text-ink-muted">
                Prevent partners, households, or last year&apos;s pairs from
                drawing each other.
              </p>

              {exchange.status === "draft" && (
                <form
                  onSubmit={handleAddExclusion}
                  className="mt-4 grid grid-cols-1 gap-3 rounded-xl border border-black/5 bg-surface p-3 sm:grid-cols-[1fr_1fr_auto_auto]"
                >
                  <select
                    value={exclGiver}
                    onChange={(e) => setExclGiver(e.target.value)}
                    className="rounded-lg border border-black/10 bg-white px-3 py-2 text-sm outline-none"
                  >
                    <option value="">Person A…</option>
                    {activeParticipants.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                  <select
                    value={exclReceiver}
                    onChange={(e) => setExclReceiver(e.target.value)}
                    className="rounded-lg border border-black/10 bg-white px-3 py-2 text-sm outline-none"
                  >
                    <option value="">Cannot gift to…</option>
                    {activeParticipants
                      .filter((p) => p.id !== exclGiver)
                      .map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                  </select>
                  <div className="flex items-center px-1">
                    <SquashToggle
                      checked={exclBidirectional}
                      onChange={setExclBidirectional}
                      label="Mutual"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={!exclGiver || !exclReceiver}
                    className="min-h-[38px] rounded-lg bg-ink px-4 py-2 text-xs font-medium text-white disabled:opacity-40"
                  >
                    Add rule
                  </button>
                </form>
              )}

              <div className="mt-4 space-y-2">
                {exchange.exclusions.length === 0 ? (
                  <p className="text-xs text-ink-subtle">
                    No exclusions added yet.
                  </p>
                ) : (
                  exchange.exclusions.map((rule) => {
                    const g = participantById.get(rule.giverId);
                    const r = participantById.get(rule.receiverId);
                    return (
                      <div
                        key={rule.id}
                        className="flex items-center justify-between rounded-xl border border-black/5 bg-surface px-3.5 py-2.5 text-sm"
                      >
                        <div>
                          <span className="font-medium text-ink">
                            {g?.name ?? "?"}
                          </span>{" "}
                          <span className="text-ink-muted">
                            {rule.bidirectional ? "↔" : "→"}
                          </span>{" "}
                          <span className="font-medium text-ink">
                            {r?.name ?? "?"}
                          </span>
                          {rule.reason && (
                            <span className="ml-2 text-xs text-ink-subtle">
                              ({rule.reason})
                            </span>
                          )}
                        </div>
                        {exchange.status === "draft" && (
                          <button
                            type="button"
                            onClick={() => handleDeleteExclusion(rule.id)}
                            aria-label="Delete exclusion"
                            className="rounded-lg p-1.5 text-ink-subtle hover:bg-red-50 hover:text-danger"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </section>
        )}

        {/* TAB 3: AUDIT & PRIVACY */}
        {activeTab === "privacy" && (
          <section className="space-y-4">
            <div className="rounded-2xl border border-black/10 bg-white p-5 shadow-card">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-semibold text-ink">
                    Group Invite Link &amp; Recovery Code
                  </h3>
                  <p className="mt-1 text-xs text-ink-muted">
                    Share the Group Invite Link{" "}
                    <Link
                      href={`/join/${exchange.joinCode}`}
                      target="_blank"
                      className="break-all rounded bg-surface-subtle px-1.5 py-0.5 font-mono font-semibold text-accent underline-offset-2 hover:underline"
                    >
                      {`${origin}/join/${exchange.joinCode}`}
                    </Link>{" "}
                    or Group Code{" "}
                    <code className="rounded bg-surface-subtle px-1.5 py-0.5 font-mono font-semibold text-ink">
                      {exchange.joinCode}
                    </code>{" "}
                    so friends can join in draft mode or recover their private link
                    with their name.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <CopyButton
                    text={`${origin}/join/${exchange.joinCode}`}
                    label="Copy invite link"
                    copiedLabel="Link copied"
                  />
                  <CopyButton
                    text={exchange.joinCode}
                    label="Copy Group Code"
                    copiedLabel="Code copied"
                  />
                </div>
              </div>

              <form
                onSubmit={handleSaveOrganizerPin}
                className="mt-4 flex flex-wrap items-center gap-2 border-t border-black/5 pt-4"
              >
                <PasswordInput
                  value={fallbackPinInput}
                  onChange={(e) => setFallbackPinInput(e.target.value)}
                  placeholder={
                    exchange.hasOrganizerPin
                      ? "Update organizer recovery passcode (4+ chars)"
                      : "Set optional organizer recovery passcode (4+ chars)"
                  }
                  toggleLabel="organizer passcode"
                  wrapperClassName="min-w-[240px] flex-1"
                  className="w-full rounded-xl border border-black/10 bg-surface px-3.5 py-2 text-xs text-ink outline-none focus:border-accent focus:bg-white dark:border-white/15 dark:focus:bg-[#151a40]"
                />
                <button
                  type="submit"
                  disabled={fallbackPinInput.trim().length < 4}
                  className="min-h-[38px] rounded-xl bg-ink px-4 py-2 text-xs font-medium text-white disabled:opacity-40"
                >
                  {exchange.hasOrganizerPin ? "Update passcode" : "Save passcode"}
                </button>
              </form>
            </div>

            <div className="rounded-lg border border-black/15 bg-white p-5">
              <div className="flex items-start gap-3">
                <Lock className="mt-0.5 h-5 w-5 text-accent" />
                <div>
                  <h3 className="text-sm font-semibold text-ink">
                    Host-Blind Privacy Guarantee
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                    Every match is encrypted privately on the server. The host
                    dashboard never displays matches, shipping addresses,
                    emails, wishlists, or chat messages — and friends can add a
                    4-digit PIN or sign in to lock their link.
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-lg border border-black/15 bg-white p-5">
              <h3 className="text-sm font-semibold text-ink">
                Dropout Repair Audit Log ({exchange.repairHistory.length})
              </h3>
              <p className="mt-0.5 text-xs text-ink-muted">
                Aggregate repair metrics only — unaffected matches remain
                unexposed.
              </p>

              {exchange.repairHistory.length === 0 ? (
                <p className="mt-4 text-xs text-ink-subtle">
                  No dropouts recorded.
                </p>
              ) : (
                <div className="mt-4 divide-y divide-black/10 border-t border-black/10">
                  {exchange.repairHistory.map((ev) => (
                    <div key={ev.id} className="py-3 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold text-ink">
                          {ev.droppedParticipantName} dropped out
                        </span>
                        <span className="font-mono text-xs text-accent">
                          {ev.strategy}
                        </span>
                      </div>
                      <p className="mt-1 text-ink-muted">{ev.summary}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        )}
      </main>

      {/* Mobile Floating Pill Navigation (hides when modal is open = Focus mode) */}
      <FloatingBottomPill
        items={navItems}
        activeId={activeTab}
        onChange={switchTab}
        hidden={Boolean(dropoutTarget) || showDrawCeremony}
      />

      <ConfettiBurst triggerKey={confettiTick} />
      <DrawCeremonyModal
        open={showDrawCeremony}
        participantCount={activeParticipants.length}
        onCopyAll={handleCopyAllLinks}
        onClose={() => {
          setShowDrawCeremony(false);
          switchTab("participants");
        }}
      />

      {/* Stage-the-Focus Modal for Dropout Repair */}
      <Modal
        open={Boolean(dropoutTarget)}
        onClose={() => setDropoutTargetId(null)}
        title={`Remove ${dropoutTarget?.name ?? "participant"} & repair draw`}
        subtitle="Minimal-change dropout repair preserves as many existing matches as possible without exposing them."
      >
        <div className="space-y-4">
          <div className="rounded-xl border border-black/5 bg-surface p-3.5 text-xs leading-relaxed text-ink-muted">
            <p>
              1. If a direct bypass (<code className="font-mono">W → Y</code>) is
              allowed, only <strong>1 person</strong> gets a new match.
            </p>
            <p className="mt-1">
              2. If an exclusion blocks the bypass, our minimum-cost Hungarian
              solver finds the smallest possible change set.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setDropoutTargetId(null)}
              className="min-h-[44px] rounded-xl border border-black/10 px-4 py-2 text-sm font-medium text-ink-muted hover:text-ink"
            >
              Cancel
            </button>
            <HoldToConfirmButton
              label="Hold to remove & repair"
              holdingLabel="Repairing…"
              completedLabel="Repaired"
              variant="danger"
              onConfirm={handleConfirmDropout}
            />
          </div>
        </div>
      </Modal>

      <WinterVillageFooter />
    </div>
  );
}
