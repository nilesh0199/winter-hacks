"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Clock,
  EyeOff,
  Gift,
  HeartHandshake,
  Lock,
  MessageSquare,
  Plus,
  Send,
  Trash2,
} from "lucide-react";
import {
  convertHostMomentToViewerZone,
  daysUntilDeadlineInZone,
  formatBudget,
  formatDateShort,
  formatLocalTimeForZone,
  formatOffsetDelta,
  getTimezoneOption,
  isQuietHoursInZone,
  TIMEZONE_OPTIONS,
} from "@/lib/currencies";
import type { GiftFitReport } from "@/lib/gift-fit/analyzer";
import { saveRecentExchange } from "@/lib/recentExchanges";
import type { WishlistItem } from "@/lib/types";
import { RecoveryActionsBar } from "./HeaderSignInButton";
import { AuthModal } from "./AuthModal";
import { BrandLogo } from "./ui/BrandLogo";
import { ConfettiBurst } from "./ui/ConfettiBurst";
import { GiftUnwrapBox } from "./ui/GiftUnwrapBox";
import { LiquidShortlistButton } from "./ui/LiquidShortlistButton";
import { MagneticWrap } from "./ui/MagneticButton";
import { ParticipantSkeleton } from "./ui/SkeletonCard";
import { SleepingCatIllustration } from "./ui/SleepingCatIllustration";
import {
  FloatingBottomPill,
  SegmentedPillTabs,
  type NavTabItem,
} from "./ui/TapPillNav";
import { ThemeToggle } from "./ui/ThemeToggle";
import { WaxSealStamp } from "./ui/WaxSealStamp";
import { WinterVillageFooter } from "./ui/WinterVillageFooter";

type PortalTab = "match" | "wishlist" | "chat";
const PORTAL_TAB_ORDER: PortalTab[] = ["match", "wishlist", "chat"];

interface RevealPayload {
  exchange: {
    id: string;
    title: string;
    description?: string;
    budgetAmount: number;
    currency: string;
    shippingDeadline: string;
    exchangeDate: string;
    exchangeTime?: string;
    hostTimezone?: string;
    status: "draft" | "drawn";
    organizerBlind: boolean;
    activeCount: number;
  };
  self: {
    id: string;
    name: string;
    city?: string;
    timezone: string;
    status: "active" | "dropped";
    hasPin: boolean;
    claimedUsername: string | null;
    signedInUsername: string | null;
    hasRevealed: boolean;
    assignmentVersion: number;
    preferences: string;
    wishlist: WishlistItem[];
    deliveryAddress: string;
    deliveryNotes: string;
  };
  match: {
    name: string;
    city?: string;
    timezone: string;
    preferences?: string;
    wishlist: WishlistItem[];
    deliveryAddress?: string;
    deliveryNotes?: string;
    assignmentVersion: number;
  } | null;
}

interface ChatMsg {
  id: string;
  fromMe: boolean;
  body: string;
  createdAt: string;
}

export function ParticipantPortal({ token }: { token: string }) {
  const [data, setData] = useState<RevealPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [pinRequired, setPinRequired] = useState(false);
  const [accountGate, setAccountGate] = useState<{
    kind: "required" | "wrong";
    claimedUsername: string;
    currentUsername?: string;
    exchangeTitle?: string;
    participantName?: string;
  } | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [claimBusy, setClaimBusy] = useState(false);
  const [pinMeta, setPinMeta] = useState<{
    exchangeTitle?: string;
    participantName?: string;
  }>({});
  const [pinInput, setPinInput] = useState("");
  const [activePin, setActivePin] = useState<string>("");
  const [error, setError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<PortalTab>("match");
  const [revealedLocally, setRevealedLocally] = useState(false);
  const [confettiTick, setConfettiTick] = useState(0);
  const [shortlistedIds, setShortlistedIds] = useState<string[]>([]);

  // Zero-waste Gift Fit Checker state
  const [giftIdeaInput, setGiftIdeaInput] = useState("");
  const [giftPriceInput, setGiftPriceInput] = useState("");
  const [checkingGift, setCheckingGift] = useState(false);
  const [giftFitReport, setGiftFitReport] = useState<GiftFitReport | null>(null);
  const scrollPositionsRef = useRef<Record<PortalTab, number>>({
    match: 0,
    wishlist: 0,
    chat: 0,
  });
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const switchTab = useCallback(
    (nextTab: PortalTab) => {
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

  // Wishlist & profile editor state
  const [wishlist, setWishlist] = useState<WishlistItem[]>([]);
  const [newWishTitle, setNewWishTitle] = useState("");
  const [newWishUrl, setNewWishUrl] = useState("");
  const [newWishNotes, setNewWishNotes] = useState("");
  const [city, setCity] = useState("");
  const [timezone, setTimezone] = useState("UTC");
  const [preferences, setPreferences] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [deliveryNotes, setDeliveryNotes] = useState("");
  const [newPin, setNewPin] = useState("");
  const [savingMsg, setSavingMsg] = useState<string | null>(null);

  // Anonymous chat state
  const [chatChannel, setChatChannel] = useState<"toRecipient" | "fromSanta">(
    "toRecipient"
  );
  const [toRecipientMsgs, setToRecipientMsgs] = useState<ChatMsg[]>([]);
  const [fromSantaMsgs, setFromSantaMsgs] = useState<ChatMsg[]>([]);
  const [chatInput, setChatInput] = useState("");

  const loadPortal = useCallback(
    async (pinToUse?: string) => {
      const ctrl = new AbortController();
      const timeoutId = setTimeout(() => ctrl.abort(), 5000);
      try {
        const headers: Record<string, string> = {};
        if (pinToUse) headers["x-participant-pin"] = pinToUse;

        const res = await fetch(`/api/reveal/${token}`, {
          headers,
          cache: "no-store",
          signal: ctrl.signal,
        });
        const json = await res.json();

        if (
          (res.status === 401 && json.accountRequired) ||
          (res.status === 403 && json.wrongAccount)
        ) {
          setAccountGate({
            kind: json.wrongAccount ? "wrong" : "required",
            claimedUsername: json.claimedUsername,
            currentUsername: json.currentUsername,
            exchangeTitle: json.exchangeTitle,
            participantName: json.participantName,
          });
          setLoading(false);
          return;
        }
        if (res.status === 401 && json.pinRequired) {
          setAccountGate(null);
          setPinRequired(true);
          if (pinToUse) {
            try {
              sessionStorage.removeItem(`sss_pin_${token}`);
            } catch {
              // Ignore
            }
            setError("Incorrect PIN — try again or ask your organizer to reset your PIN.");
          }
          setPinMeta({
            exchangeTitle: json.exchangeTitle,
            participantName: json.participantName,
          });
          setLoading(false);
          return;
        }
        if (!res.ok) {
          setError(json.error || "Invalid link.");
          setLoading(false);
          return;
        }

        setAccountGate(null);
        setPinRequired(false);
        setData(json);
        saveRecentExchange({
          id: json.exchange.id,
          title: `${json.exchange.title} (${json.self.name})`,
          role: "participant",
          path: `/r/${token}`,
          updatedAt: new Date().toISOString(),
        });
        setRevealedLocally(json.self.hasRevealed);
        setWishlist(json.self.wishlist);
        setCity(json.self.city ?? "");
        setTimezone(json.self.timezone ?? "UTC");
        setPreferences(json.self.preferences ?? "");
        setDeliveryAddress(json.self.deliveryAddress ?? "");
        setDeliveryNotes(json.self.deliveryNotes ?? "");
        setError(null);

        if (json.exchange.status === "drawn") {
          const chatRes = await fetch(`/api/reveal/${token}/chat`, {
            headers,
            cache: "no-store",
          });
          if (chatRes.ok) {
            const chatJson = await chatRes.json();
            setToRecipientMsgs(chatJson.toRecipient ?? []);
            setFromSantaMsgs(chatJson.fromSanta ?? []);
          }
        }
      } catch {
        setError("Network error loading portal.");
      } finally {
        clearTimeout(timeoutId);
        setLoading(false);
      }
    },
    [token]
  );

  useEffect(() => {
    let savedPin = "";
    try {
      savedPin = sessionStorage.getItem(`sss_pin_${token}`) || "";
    } catch {
      savedPin = "";
    }
    if (savedPin && !activePin) {
      setActivePin(savedPin);
      return;
    }
    void loadPortal(activePin || undefined);
  }, [loadPortal, activePin, token]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(`sss_shortlist_${token}`);
      if (saved) setShortlistedIds(JSON.parse(saved) as string[]);
    } catch {
      // Ignore storage failure
    }
  }, [token]);

  function toggleShortlist(itemId: string) {
    setShortlistedIds((prev) => {
      const next = prev.includes(itemId)
        ? prev.filter((id) => id !== itemId)
        : [...prev, itemId];
      try {
        localStorage.setItem(`sss_shortlist_${token}`, JSON.stringify(next));
      } catch {
        // Ignore
      }
      return next;
    });
  }

  async function handleClaimAccount() {
    setClaimBusy(true);
    try {
      const res = await fetch(`/api/reveal/${token}/claim`, {
        method: "POST",
        headers: activePin ? { "x-participant-pin": activePin } : {},
      });
      if (res.ok) {
        await loadPortal(activePin || undefined);
      }
    } finally {
      setClaimBusy(false);
    }
  }

  async function handleUnlockPin(e: React.FormEvent) {
    e.preventDefault();
    setActivePin(pinInput);
    setLoading(true);
  }

  async function handleRevealMatch() {
    setRevealedLocally(true);
    setConfettiTick((t) => t + 1);
    await fetch(`/api/reveal/${token}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        ...(activePin ? { "x-participant-pin": activePin } : {}),
      },
      body: JSON.stringify({ markRevealed: true }),
    });
  }

  async function saveProfile(overrideWishlist?: WishlistItem[]) {
    setSavingMsg("Saving…");
    const res = await fetch(`/api/reveal/${token}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        ...(activePin ? { "x-participant-pin": activePin } : {}),
      },
      body: JSON.stringify({
        city,
        timezone,
        preferences,
        deliveryAddress,
        deliveryNotes,
        wishlist: overrideWishlist ?? wishlist,
        ...(newPin.trim().length >= 4 ? { setPin: newPin.trim() } : {}),
      }),
    });
    if (res.ok) {
      if (newPin.trim().length >= 4) {
        setActivePin(newPin.trim());
        setNewPin("");
      }
      setSavingMsg("Saved");
      setTimeout(() => setSavingMsg(null), 1600);
    } else {
      setSavingMsg("Failed to save");
    }
  }

  function handleAddWishItem(e: React.FormEvent) {
    e.preventDefault();
    if (!newWishTitle.trim()) return;
    const next: WishlistItem[] = [
      ...wishlist,
      {
        id: `w_${Date.now()}`,
        title: newWishTitle.trim(),
        url: newWishUrl.trim() || undefined,
        notes: newWishNotes.trim() || undefined,
      },
    ];
    setWishlist(next);
    setNewWishTitle("");
    setNewWishUrl("");
    setNewWishNotes("");
    void saveProfile(next);
  }

  function handleRemoveWishItem(id: string) {
    const next = wishlist.filter((w) => w.id !== id);
    setWishlist(next);
    void saveProfile(next);
  }

  async function handleCheckGiftFit(
    e?: React.FormEvent,
    overrideIdea?: string
  ) {
    if (e) e.preventDefault();
    const idea = (overrideIdea ?? giftIdeaInput).trim();
    if (!idea) return;
    if (overrideIdea) setGiftIdeaInput(overrideIdea);

    setCheckingGift(true);
    try {
      const res = await fetch(`/api/reveal/${token}/gift-check`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(activePin ? { "x-participant-pin": activePin } : {}),
        },
        body: JSON.stringify({
          proposedGift: idea,
          proposedPrice: giftPriceInput ? Number(giftPriceInput) : undefined,
        }),
      });
      if (res.ok) {
        const json = (await res.json()) as GiftFitReport;
        setGiftFitReport(json);
      }
    } finally {
      setCheckingGift(false);
    }
  }

  async function handleSendChat(e: React.FormEvent) {
    e.preventDefault();
    const text = chatInput.trim();
    if (!text) return;

    // Optimistic UI (Doherty threshold)
    const tempId = `tmp_${Date.now()}`;
    const optimistic: ChatMsg = {
      id: tempId,
      fromMe: true,
      body: text,
      createdAt: new Date().toISOString(),
    };
    setChatInput("");
    if (chatChannel === "toRecipient") {
      setToRecipientMsgs((prev) => [...prev, optimistic]);
    } else {
      setFromSantaMsgs((prev) => [...prev, optimistic]);
    }

    const res = await fetch(`/api/reveal/${token}/chat`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(activePin ? { "x-participant-pin": activePin } : {}),
      },
      body: JSON.stringify({ channel: chatChannel, message: text }),
    });
    if (!res.ok) {
      // Roll back if failed
      if (chatChannel === "toRecipient") {
        setToRecipientMsgs((prev) => prev.filter((m) => m.id !== tempId));
      } else {
        setFromSantaMsgs((prev) => prev.filter((m) => m.id !== tempId));
      }
    }
  }

  if (loading) {
    return <ParticipantSkeleton />;
  }

  if (accountGate) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-surface bg-editorial-grid px-4">
        <div className="w-full max-w-md rounded-xl border border-black/15 bg-white p-7 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-accent-soft text-accent">
            <Lock className="h-5 w-5" />
          </div>
          <p className="mt-4 font-mono text-[10px] uppercase tracking-[0.16em] text-accent">
            Account-Protected Portal
          </p>
          <h1 className="mt-1.5 font-serif text-2xl font-medium text-ink">
            Locked to @{accountGate.claimedUsername}
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-ink-muted">
            {accountGate.kind === "wrong"
              ? `You are currently signed in as @${accountGate.currentUsername}. Even the organizer cannot view a portal claimed by @${accountGate.claimedUsername}.`
              : `${accountGate.participantName || "This participant"} locked this Secret Santa portal to @${accountGate.claimedUsername}. Sign in to open it.`}
          </p>
          <button
            type="button"
            onClick={() => setAuthModalOpen(true)}
            className="btn-tactile mt-5 min-h-[44px] w-full rounded-xl bg-accent px-5 py-2.5 text-sm font-medium text-white hover:bg-accent-hover"
          >
            Sign in as @{accountGate.claimedUsername}
          </button>
        </div>
        <AuthModal
          open={authModalOpen}
          onClose={() => setAuthModalOpen(false)}
          onSuccess={() => {
            setLoading(true);
            void loadPortal(activePin || undefined);
          }}
        />
      </div>
    );
  }

  if (pinRequired) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-surface px-4">
        <form
          onSubmit={handleUnlockPin}
          className="w-full max-w-sm rounded-2xl border border-black/10 bg-white p-6 shadow-card"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-soft text-accent">
            <Lock className="h-5 w-5" />
          </div>
          <h1 className="mt-4 text-lg font-semibold text-ink">
            {pinMeta.participantName}&apos;s Private Portal
          </h1>
          <p className="mt-1 text-xs text-ink-muted">
            {pinMeta.exchangeTitle} · Enter your personal PIN to unlock.
          </p>
          <input
            type="password"
            inputMode="numeric"
            value={pinInput}
            onChange={(e) => setPinInput(e.target.value)}
            placeholder="Enter PIN"
            className="mt-4 w-full rounded-xl border border-black/10 bg-surface px-3.5 py-2.5 text-sm outline-none focus:border-accent focus:bg-white"
          />
          {error && (
            <p className="mt-2 text-xs text-danger">{error}</p>
          )}
          <button
            type="submit"
            className="mt-3 min-h-[44px] w-full rounded-xl bg-accent py-2.5 text-sm font-medium text-white hover:bg-accent-hover"
          >
            Unlock link
          </button>
          <p className="mt-3 text-center text-[11px] text-ink-subtle">
            Forgot your PIN? Ask your organizer to tap{" "}
            <strong className="text-ink-muted">Reset</strong> next to your name.
          </p>
        </form>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex min-h-screen flex-col justify-between bg-surface bg-editorial-grid">
        <div className="mx-auto flex w-full max-w-md flex-1 items-center justify-center px-4 py-12">
          <div className="w-full rounded-xl border border-black/15 bg-white p-8 text-center">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-accent">
              Portal Unavailable
            </p>
            <div className="my-4">
              <SleepingCatIllustration />
            </div>
            <h1 className="font-serif text-2xl font-medium text-ink">
              Only a sleeping cat lives here
            </h1>
            <p className="mt-2 text-xs leading-relaxed text-ink-muted">
              {error ||
                "You can still recover your Secret Santa portal using your Group Code and Name."}
            </p>
            <RecoveryActionsBar />
          </div>
        </div>
        <WinterVillageFooter />
      </div>
    );
  }

  const totalIncomingMsgs = fromSantaMsgs.filter((m) => !m.fromMe).length;
  const navItems: NavTabItem<PortalTab>[] = [
    { id: "match", label: "My Match", icon: <Gift className="h-4 w-4" /> },
    {
      id: "wishlist",
      label: "My Wishlist",
      icon: <HeartHandshake className="h-4 w-4" />,
    },
    {
      id: "chat",
      label: "Gift Chat",
      icon: <MessageSquare className="h-4 w-4" />,
      badgeCount: totalIncomingMsgs,
    },
  ];

  // Focus mode hides bottom pill while match curtain is unopened
  const inRevealFocusMode =
    activeTab === "match" &&
    data.exchange.status === "drawn" &&
    data.self.status === "active" &&
    !revealedLocally;

  const currentMessages =
    chatChannel === "toRecipient" ? toRecipientMsgs : fromSantaMsgs;

  return (
    <div
      className="animate-handoff-in min-h-screen bg-surface bg-editorial-grid pb-28 md:pb-14"
      onTouchStart={(e) => {
        const t = e.touches[0];
        touchStartRef.current = { x: t.clientX, y: t.clientY };
      }}
      onTouchEnd={(e) => {
        if (!touchStartRef.current || inRevealFocusMode) return;
        const t = e.changedTouches[0];
        const dx = t.clientX - touchStartRef.current.x;
        const dy = t.clientY - touchStartRef.current.y;
        touchStartRef.current = null;
        if (Math.abs(dx) < 64 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
        const idx = PORTAL_TAB_ORDER.indexOf(activeTab);
        if (dx < 0 && idx < PORTAL_TAB_ORDER.length - 1) {
          switchTab(PORTAL_TAB_ORDER[idx + 1]);
        } else if (dx > 0 && idx > 0) {
          switchTab(PORTAL_TAB_ORDER[idx - 1]);
        }
      }}
    >
      <header className="sticky top-0 z-30 border-b border-black/10 bg-surface/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <BrandLogo size="md" />
            <div className="min-w-0">
              <p className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-accent">
                {data.exchange.title}
              </p>
              <h1 className="truncate font-serif text-xl font-medium text-ink">
                Hi, {data.self.name}
              </h1>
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
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1440px] space-y-6 px-4 pt-6 sm:px-6 lg:px-8">
        {/* Flat hairline metadata ledger with timezone-aware shipping & local call time */}
        {(() => {
          const viewerTz = timezone || data.self.timezone || "Asia/Kolkata";
          const hostTz = data.exchange.hostTimezone || "Asia/Kolkata";
          const callTimeLocal = convertHostMomentToViewerZone(
            data.exchange.exchangeDate,
            data.exchange.exchangeTime || "20:00",
            hostTz,
            viewerTz
          );
          const shipDays = daysUntilDeadlineInZone(
            data.exchange.shippingDeadline,
            viewerTz
          );
          return (
            <div className="grid grid-cols-1 divide-y divide-black/10 border-y border-black/10 py-2 text-center sm:grid-cols-3 sm:divide-x sm:divide-y-0">
              <div className="py-2">
                <p className="font-mono text-[10px] uppercase tracking-wider text-ink-subtle">
                  Budget
                </p>
                <p className="mt-0.5 font-mono text-sm font-semibold text-ink">
                  {formatBudget(
                    data.exchange.budgetAmount,
                    data.exchange.currency
                  )}
                </p>
              </div>
              <div className="py-2">
                <p className="font-mono text-[10px] uppercase tracking-wider text-ink-subtle">
                  Ship By ({getTimezoneOption(viewerTz).shortLabel.split(" ")[0]})
                </p>
                <p className="mt-0.5 font-mono text-sm font-semibold text-ink">
                  {formatDateShort(data.exchange.shippingDeadline)}
                </p>
                {shipDays !== null && (
                  <p className="font-mono text-[10px] text-ink-muted">
                    {shipDays > 0
                      ? `${shipDays}d left in your zone`
                      : shipDays === 0
                        ? "Due today in your zone"
                        : "Deadline passed"}
                  </p>
                )}
              </div>
              <div className="py-2">
                <p className="font-mono text-[10px] uppercase tracking-wider text-ink-subtle">
                  Gift Open (Your Time)
                </p>
                <p className="mt-0.5 font-mono text-sm font-semibold text-ink">
                  {callTimeLocal || formatDateShort(data.exchange.exchangeDate)}
                </p>
                {viewerTz !== hostTz && (
                  <p className="font-mono text-[10px] text-ink-muted">
                    Host: {data.exchange.exchangeTime || "20:00"}{" "}
                    {getTimezoneOption(hostTz).shortLabel.split(" ")[0]}
                  </p>
                )}
              </div>
            </div>
          );
        })()}

        {/* Flat hairline Account Lock row (no floating card-above-card box) */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black/10 pb-3 text-xs">
          {data.self.claimedUsername ? (
            <span className="inline-flex items-center gap-2 font-mono text-[11px] text-accent">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" />
              Locked to @{data.self.claimedUsername} — only your account can
              view this dispatch
            </span>
          ) : data.self.signedInUsername ? (
            <>
              <span className="text-ink-muted">
                Signed in as{" "}
                <span className="font-mono font-medium text-ink">
                  @{data.self.signedInUsername}
                </span>{" "}
                — lock this link to prevent peeking.
              </span>
              <button
                type="button"
                disabled={claimBusy}
                onClick={handleClaimAccount}
                className="rounded-md bg-accent px-3 py-1.5 text-xs font-medium text-white hover:bg-accent-hover disabled:opacity-50"
              >
                {claimBusy ? "Locking…" : "Lock to my account"}
              </button>
            </>
          ) : (
            <>
              <span className="text-ink-muted">
                Optional: bind this link to a username or Google account.
              </span>
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className="rounded-md border border-black/15 bg-white px-3 py-1 text-xs font-medium text-ink hover:bg-surface-subtle"
              >
                Sign in to lock
              </button>
            </>
          )}
        </div>

        {/* TAB 1: MY MATCH */}
        {activeTab === "match" && (
          <section className="space-y-4">
            {data.self.status === "dropped" ? (
              <div className="rounded-2xl border border-black/10 bg-white p-6 text-center shadow-card">
                <h2 className="text-base font-semibold text-ink">
                  You have stepped out of this exchange
                </h2>
                <p className="mt-1 text-xs text-ink-muted">
                  The draw was repaired for the remaining participants without
                  exposing anyone&apos;s match.
                </p>
              </div>
            ) : data.exchange.status === "draft" ? (
              <div className="rounded-2xl border border-black/10 bg-white p-6 shadow-card">
                <div className="inline-flex items-center gap-1.5 rounded-full bg-surface-subtle px-3 py-1 text-xs font-medium text-ink-muted">
                  <Clock className="h-3.5 w-3.5" />
                  Waiting for organizer to run the draw
                </div>
                <h2 className="mt-3 text-base font-semibold text-ink">
                  Add your wishlist &amp; shipping info now
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                  Your details stay completely private and are only shared with
                  your Secret Santa after the draw.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab("wishlist")}
                  className="mt-4 min-h-[44px] rounded-xl bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover"
                >
                  Fill out my wishlist
                </button>
              </div>
            ) : !revealedLocally ? (
              <GiftUnwrapBox
                participantName={data.self.name}
                onUnwrap={handleRevealMatch}
              />
            ) : data.match ? (
              <div className="animate-gift-emerge space-y-4">
                {data.self.assignmentVersion > 1 && (
                  <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-950">
                    <strong>Match updated:</strong> A participant dropped out of
                    the exchange, and minimal-change repair assigned you this
                    updated recipient.
                  </div>
                )}

                <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-[1.08fr_1fr]">
                <div className="flex h-full flex-col gap-5">
                <div className="rounded-xl border border-black/15 bg-white p-6 ring-1 ring-inset ring-black/[0.05] sm:p-7">
                  <div className="flex items-start justify-between gap-4 border-b border-black/10 pb-5">
                    <div>
                      <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">
                        Secret Santa Dispatch · No. 0{data.match.assignmentVersion}
                      </p>
                      <h2 className="mt-1.5 font-serif text-3xl font-medium tracking-tight text-ink sm:text-4xl">
                        {data.match.name}
                      </h2>
                      <p className="mt-1.5 font-serif text-base italic text-ink-muted">
                        {data.match.city || "Remote"} ·{" "}
                        {getTimezoneOption(data.match.timezone).shortLabel}
                      </p>
                      <p className="mt-1 font-mono text-xs text-ink-muted">
                        {formatLocalTimeForZone(data.match.timezone)} ·{" "}
                        {formatOffsetDelta(
                          timezone || data.self.timezone,
                          data.match.timezone
                        )}
                      </p>
                    </div>
                    <WaxSealStamp
                      onStamp={() => setConfettiTick((t) => t + 1)}
                    />
                  </div>

                  {data.match.preferences && (
                    <div className="border-b border-black/10 py-4">
                      <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">
                        Sizes, Hobbies &amp; Restrictions
                      </p>
                      <p className="mt-1.5 text-sm leading-relaxed text-ink">
                        {data.match.preferences}
                      </p>
                    </div>
                  )}

                  <div className="border-b border-black/10 py-4">
                    <h3 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">
                      Private Wishlist ({data.match.wishlist.length})
                    </h3>
                    {data.match.wishlist.length === 0 ? (
                      <p className="mt-2 text-sm text-ink-subtle">
                        No wishlist items yet — ask them anonymously in Gift
                        Chat.
                      </p>
                    ) : (
                      <ul className="mt-2.5 divide-y divide-black/5">
                        {data.match.wishlist.map((item) => (
                          <li key={item.id} className="py-2.5 text-sm">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="font-medium text-ink">
                                {item.title}
                              </span>
                              <div className="flex items-center gap-2">
                                {item.url && (
                                  <a
                                    href={item.url}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="shrink-0 text-xs font-medium text-accent hover:underline"
                                  >
                                    Link ↗
                                  </a>
                                )}
                                <LiquidShortlistButton
                                  active={shortlistedIds.includes(item.id)}
                                  onToggle={() => toggleShortlist(item.id)}
                                />
                              </div>
                            </div>
                            {item.notes && (
                              <p className="mt-1 text-xs text-ink-muted">
                                {item.notes}
                              </p>
                            )}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div className="pt-4">
                    <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">
                      Private Delivery Address
                    </p>
                    {data.match.deliveryAddress ? (
                      <p className="mt-1.5 whitespace-pre-line text-sm text-ink">
                        {data.match.deliveryAddress}
                      </p>
                    ) : (
                      <p className="mt-1.5 text-sm text-ink-subtle">
                        Not added yet. You can ask anonymously in Gift Chat.
                      </p>
                    )}
                    {data.match.deliveryNotes && (
                      <p className="mt-1.5 text-xs text-ink-muted">
                        Note: {data.match.deliveryNotes}
                      </p>
                    )}
                  </div>

                  {/* Quick Gifter Actions & Screen Privacy */}
                  <div className="mt-5 flex flex-wrap items-center justify-between gap-2.5 border-t border-black/10 pt-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setChatChannel("toRecipient");
                          switchTab("chat");
                        }}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-accent px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-accent-hover"
                      >
                        <MessageSquare className="h-3.5 w-3.5" />
                        <span>Message {data.match.name} anonymously</span>
                      </button>
                      {shortlistedIds.length > 0 && (
                        <span className="inline-flex items-center rounded-lg border border-accent/25 bg-accent-soft/50 px-2.5 py-1 font-mono text-[11px] font-medium text-accent">
                          {shortlistedIds.length} saved{" "}
                          {shortlistedIds.length === 1 ? "idea" : "ideas"}
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => setRevealedLocally(false)}
                      title="Hide dispatch back inside your sealed envelope"
                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-black/15 bg-surface px-3 py-1.5 text-xs font-medium text-ink-muted transition-colors hover:border-black/25 hover:text-ink"
                    >
                      <EyeOff className="h-3.5 w-3.5" />
                      <span>Hide dispatch</span>
                    </button>
                  </div>
                </div>

                {/* Gifter Checklist & Reminders (flex-1 aligns exact bottom edge with Fit Check card) */}
                <div className="flex flex-1 flex-col justify-between rounded-xl border border-black/15 bg-white p-5 sm:px-6">
                  <div>
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-accent">
                      Gifter Prep Checklist
                    </p>
                    <span className="font-mono text-xs text-ink-muted">
                      Budget{" "}
                      {formatBudget(
                        data.exchange.budgetAmount,
                        data.exchange.currency
                      )}
                    </span>
                  </div>
                  <ul className="mt-3 divide-y divide-black/10 text-xs sm:text-sm text-ink-muted">
                    <li className="flex items-center justify-between gap-3 py-2">
                      <span>
                        1. Check size, allergy, or city tips with{" "}
                        <strong className="font-medium text-ink">
                          {data.match.name}
                        </strong>
                      </span>
                      <span className="font-mono text-xs text-accent">
                        Anonymous chat
                      </span>
                    </li>
                    <li className="flex items-center justify-between gap-3 py-2">
                      <span>
                        2. Sanity-check your gift pick before purchasing
                      </span>
                      <span className="font-mono text-xs text-ink-subtle">
                        {shortlistedIds.length > 0
                          ? `${shortlistedIds.length} shortlisted`
                          : "Zero-Waste AI"}
                      </span>
                    </li>
                    <li className="flex items-center justify-between gap-3 py-2">
                      <span>
                        3. Keep your own match secret until Gift Open
                      </span>
                      <span className="font-mono text-xs text-ink-subtle">
                        {formatDateShort(data.exchange.exchangeDate)}
                      </span>
                    </li>
                  </ul>
                  </div>
                </div>
                </div>

                {/* Private Zero-Waste AI Gift Fit Check */}
                <div className="flex h-full flex-col rounded-xl border border-black/15 bg-white p-6">
                  <div>
                    <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-accent">
                      Zero-Waste Gift Fit Check
                    </p>
                    <h3 className="mt-1 font-serif text-xl font-medium text-ink">
                      Test an idea before you buy for {data.match.name}
                    </h3>
                    <p className="mt-0.5 text-xs text-ink-muted">
                      Checks interests, allergies, climate &amp; budget so no
                      gift goes unused. Strictly private to you.
                    </p>
                  </div>

                  <form
                    onSubmit={(e) => handleCheckGiftFit(e)}
                    className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-[1fr_110px_auto]"
                  >
                    <input
                      type="text"
                      value={giftIdeaInput}
                      onChange={(e) => setGiftIdeaInput(e.target.value)}
                      placeholder="e.g. Scented candle, Sci-fi novel, Almond chocolates…"
                      className="rounded-md border border-black/15 bg-surface px-3.5 py-2.5 text-sm text-ink outline-none focus:border-accent focus:bg-white"
                    />
                    <input
                      type="number"
                      min={1}
                      value={giftPriceInput}
                      onChange={(e) => setGiftPriceInput(e.target.value)}
                      placeholder={`Est. ${data.exchange.currency}`}
                      className="rounded-md border border-black/15 bg-surface px-3 py-2.5 text-sm text-ink outline-none focus:border-accent focus:bg-white"
                    />
                    <button
                      type="submit"
                      disabled={checkingGift || !giftIdeaInput.trim()}
                      className="btn-tactile inline-flex min-h-[42px] items-center justify-center rounded-md bg-ink px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-ink/90 disabled:opacity-45"
                    >
                      {checkingGift ? "Checking…" : "Check fit"}
                    </button>
                  </form>

                  <div className="mt-2.5 flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[10px] uppercase tracking-wider text-ink-subtle">
                      Sample:
                    </span>
                    {["Random novelty mug", "Scented candle", "Coffee beans"].map(
                      (sample) => (
                        <button
                          key={sample}
                          type="button"
                          onClick={() => handleCheckGiftFit(undefined, sample)}
                          className="rounded-md border border-black/10 bg-surface px-2.5 py-0.5 text-[11px] text-ink-muted transition-colors hover:border-black/25 hover:text-ink"
                        >
                          {sample}
                        </button>
                      )
                    )}
                  </div>

                  {checkingGift ? (
                    <div
                      className="mt-5 space-y-4 border-t border-black/10 pt-4"
                      aria-busy="true"
                      aria-label="Analyzing gift fit"
                    >
                      <div className="flex items-baseline justify-between gap-3">
                        <div className="space-y-1.5">
                          <div className="skeleton-shimmer h-4 w-56 rounded-md" />
                          <div className="skeleton-shimmer h-3 w-36 rounded-md" />
                        </div>
                        <div className="skeleton-shimmer h-4 w-16 rounded-md" />
                      </div>
                      <div className="skeleton-shimmer h-1.5 w-full rounded-sm" />
                      <div className="divide-y divide-black/10 border-t border-black/10">
                        {[0, 1].map((row) => (
                          <div key={row} className="space-y-1.5 py-3">
                            <div className="skeleton-shimmer h-3.5 w-52 rounded-md" />
                            <div className="skeleton-shimmer h-3 w-72 rounded-md" />
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : giftFitReport ? (
                    <div className="animate-mask-wipe mt-5 space-y-4 border-t border-black/10 pt-4">
                      <div className="flex flex-wrap items-baseline justify-between gap-3">
                        <div>
                          <p className="text-sm font-semibold text-ink">
                            {giftFitReport.headline}
                          </p>
                          <p className="font-mono text-[11px] text-ink-subtle">
                            {giftFitReport.score}/100 ·{" "}
                            {giftFitReport.poweredBy === "gemini"
                              ? "Gemini AI"
                              : "Zero-Waste Analyzer"}
                          </p>
                        </div>
                        <span
                          className={`font-mono text-xs font-semibold ${
                            giftFitReport.verdict === "great"
                              ? "text-accent"
                              : giftFitReport.verdict === "mismatch"
                                ? "text-danger"
                                : "text-amber-700"
                          }`}
                        >
                          {giftFitReport.score}% fit
                        </span>
                      </div>

                      <div className="h-1.5 w-full overflow-hidden rounded-sm bg-surface-subtle">
                        <div
                          className={`h-full transition-all duration-300 ${
                            giftFitReport.verdict === "great"
                              ? "bg-accent"
                              : giftFitReport.verdict === "mismatch"
                                ? "bg-danger"
                                : "bg-amber-600"
                          }`}
                          style={{ width: `${giftFitReport.score}%` }}
                        />
                      </div>

                      {giftFitReport.wasteRisks.length > 0 && (
                        <div className="border-l-2 border-amber-600 bg-amber-50/50 py-2 pl-3 text-xs text-amber-950">
                          <p className="font-semibold">Waste &amp; mismatch risks</p>
                          {giftFitReport.wasteRisks.map((risk, idx) => (
                            <p key={idx} className="mt-0.5">
                              {risk}
                            </p>
                          ))}
                        </div>
                      )}

                      {giftFitReport.reasons.length > 0 && (
                        <div className="space-y-1 text-xs text-ink-muted">
                          {giftFitReport.reasons.map((r, idx) => (
                            <p key={idx}>— {r}</p>
                          ))}
                        </div>
                      )}

                      {giftFitReport.verdict !== "great" &&
                        giftFitReport.alternatives.length > 0 && (
                          <div className="pt-1">
                            <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-subtle">
                              Secret Better Alternatives
                            </p>
                            <div className="mt-2 divide-y divide-black/10 border-t border-black/10">
                              {giftFitReport.alternatives.map((alt) => (
                                <div
                                  key={alt.id}
                                  className="flex flex-wrap items-center justify-between gap-2 py-3 text-xs"
                                >
                                  <div className="min-w-0 flex-1">
                                    <p className="font-semibold text-ink">
                                      {alt.title}{" "}
                                      <span className="font-mono font-normal text-ink-subtle">
                                        ({alt.estimatedBudget})
                                      </span>
                                    </p>
                                    <p className="mt-0.5 text-ink-muted">
                                      {alt.reason}
                                    </p>
                                  </div>
                                  <LiquidShortlistButton
                                    active={shortlistedIds.includes(alt.id)}
                                    onToggle={() => toggleShortlist(alt.id)}
                                  />
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                    </div>
                  ) : (
                    <div className="mt-5 border-t border-black/10 pt-4">
                      <p className="font-mono text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                        What this fit check verifies
                      </p>
                      <ul className="mt-2.5 divide-y divide-black/10 text-sm text-ink-muted">
                        <li className="py-2">
                          Scores wishlist alignment, practical daily utility, and clutter risk
                        </li>
                        <li className="py-2">
                          Checks delivery climate &amp; travel practicality for{" "}
                          <strong className="font-medium text-ink">
                            {data.match.city || "your recipient"}
                          </strong>
                        </li>
                        <li className="py-2">
                          Secretly suggests tailored backup ideas when a pick looks risky
                        </li>
                      </ul>
                    </div>
                  )}
                </div>
                </div>
              </div>
            ) : null}
          </section>
        )}

        {/* TAB 2: MY WISHLIST & DELIVERY INFO */}
        {activeTab === "wishlist" && (
          <section className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
            <div className="rounded-xl border border-black/15 bg-white p-5 sm:p-6">
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-xl font-medium text-ink">
                  My Wishlist
                </h2>
                {savingMsg && (
                  <span className="text-xs font-medium text-accent">
                    {savingMsg}
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-xs text-ink-muted">
                Visible only to whoever drew you. Tap a quick idea or add your
                own.
              </p>

              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                {[
                  "Specialty coffee beans",
                  "Cozy throw blanket",
                  "Good sci-fi book",
                  "Artisanal chocolates",
                  "Desk plant",
                ].map((idea) => (
                  <button
                    key={idea}
                    type="button"
                    onClick={() => setNewWishTitle(idea)}
                    className="rounded-lg border border-black/10 bg-surface px-2.5 py-1 text-[11px] font-medium text-ink-muted transition-colors hover:border-accent/40 hover:text-accent"
                  >
                    + {idea}
                  </button>
                ))}
              </div>

              <form onSubmit={handleAddWishItem} className="mt-4 space-y-2">
                <input
                  type="text"
                  placeholder="Gift idea (e.g. Pour-over coffee kettle)"
                  value={newWishTitle}
                  onChange={(e) => setNewWishTitle(e.target.value)}
                  className="w-full rounded-xl border border-black/10 bg-surface px-3.5 py-2 text-sm outline-none focus:border-accent focus:bg-white"
                />
                <div className="grid gap-2 sm:grid-cols-2">
                  <input
                    type="url"
                    placeholder="Optional link (https://…)"
                    value={newWishUrl}
                    onChange={(e) => setNewWishUrl(e.target.value)}
                    className="rounded-xl border border-black/10 bg-surface px-3.5 py-2 text-xs outline-none focus:border-accent focus:bg-white"
                  />
                  <input
                    type="text"
                    placeholder="Color, size, or notes"
                    value={newWishNotes}
                    onChange={(e) => setNewWishNotes(e.target.value)}
                    className="rounded-xl border border-black/10 bg-surface px-3.5 py-2 text-xs outline-none focus:border-accent focus:bg-white"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-accent px-4 py-2 text-xs font-medium text-white hover:bg-accent-hover"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add to wishlist
                </button>
              </form>

              <div className="mt-4 space-y-2">
                {wishlist.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-black/5 bg-surface p-3 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium text-ink">
                        {item.title}
                      </p>
                      {item.notes && (
                        <p className="truncate text-xs text-ink-muted">
                          {item.notes}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveWishItem(item.id)}
                      className="rounded-lg p-1.5 text-ink-subtle hover:bg-red-50 hover:text-danger"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-black/15 bg-white p-5 sm:p-6">
              <h3 className="font-serif text-xl font-medium text-ink">
                Shipping, Timezone &amp; Personal PIN
              </h3>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  placeholder="City"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="rounded-xl border border-black/10 bg-surface px-3 py-2 text-sm outline-none focus:border-accent focus:bg-white"
                />
                <select
                  value={timezone}
                  onChange={(e) => setTimezone(e.target.value)}
                  className="rounded-xl border border-black/10 bg-surface px-3 py-2 text-xs outline-none focus:border-accent focus:bg-white"
                >
                  {TIMEZONE_OPTIONS.map((tz) => (
                    <option key={tz.id} value={tz.id}>
                      {tz.label}
                    </option>
                  ))}
                </select>
                <textarea
                  rows={2}
                  placeholder="Sizes, dietary restrictions, hobbies…"
                  value={preferences}
                  onChange={(e) => setPreferences(e.target.value)}
                  className="rounded-xl border border-black/10 bg-surface px-3 py-2 text-sm outline-none focus:border-accent focus:bg-white sm:col-span-2"
                />
                <textarea
                  rows={2}
                  placeholder="Delivery address (or 'Digital / email gift card')"
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                  className="rounded-xl border border-black/10 bg-surface px-3 py-2 text-sm outline-none focus:border-accent focus:bg-white sm:col-span-2"
                />
                <input
                  type="text"
                  placeholder="Delivery notes (e.g. Gate code / leave with concierge)"
                  value={deliveryNotes}
                  onChange={(e) => setDeliveryNotes(e.target.value)}
                  className="rounded-xl border border-black/10 bg-surface px-3 py-2 text-sm outline-none focus:border-accent focus:bg-white sm:col-span-2"
                />
                <input
                  type="password"
                  inputMode="numeric"
                  placeholder={
                    data.self.hasPin
                      ? "Change personal PIN (4+ digits)"
                      : "Optional: lock this link with a 4-digit PIN"
                  }
                  value={newPin}
                  onChange={(e) => setNewPin(e.target.value)}
                  className="rounded-xl border border-black/10 bg-surface px-3 py-2 text-sm outline-none focus:border-accent focus:bg-white sm:col-span-2"
                />
              </div>
              <button
                type="button"
                onClick={() => saveProfile()}
                className="mt-4 min-h-[44px] rounded-xl bg-ink px-5 py-2 text-sm font-medium text-white hover:bg-ink/90"
              >
                Save my details
              </button>
            </div>
          </section>
        )}

        {/* TAB 3: ANONYMOUS GIFT CHAT */}
        {activeTab === "chat" && (
          <section className="rounded-xl border border-black/15 bg-white p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/10 pb-4">
              <div>
                <h2 className="font-serif text-xl font-medium text-ink">
                  Anonymous Correspondence
                </h2>
                <p className="text-xs text-ink-muted">
                  Clarify sizes or shipping without revealing who drew whom.
                  {chatChannel === "toRecipient" && data.match && (
                    <span className="ml-1.5 font-mono text-[11px] text-ink">
                      · {formatLocalTimeForZone(data.match.timezone)} for{" "}
                      {data.match.name}
                      {isQuietHoursInZone(data.match.timezone)
                        ? " (quiet hours there)"
                        : " (daytime there)"}
                    </span>
                  )}
                </p>
              </div>
              <SegmentedPillTabs<"toRecipient" | "fromSanta">
                items={[
                  {
                    id: "toRecipient",
                    label: `To ${data.match?.name || "Recipient"}`,
                    icon: <Send className="h-3.5 w-3.5" />,
                  },
                  {
                    id: "fromSanta",
                    label: "From My Santa",
                    icon: <Gift className="h-3.5 w-3.5" />,
                    badgeCount: totalIncomingMsgs,
                  },
                ]}
                activeId={chatChannel}
                onChange={setChatChannel}
              />
            </div>

            {data.exchange.status !== "drawn" ? (
              <p className="py-10 text-center text-xs text-ink-muted">
                Chat unlocks as soon as the organizer runs the draw.
              </p>
            ) : (
              <>
                <div className="mt-4 max-h-72 space-y-2.5 overflow-y-auto pr-1">
                  {currentMessages.length === 0 ? (
                    <p className="py-8 text-center text-xs text-ink-subtle">
                      No messages in this thread yet.
                    </p>
                  ) : (
                    currentMessages.map((m) => (
                      <div
                        key={m.id}
                        className={`flex ${
                          m.fromMe ? "justify-end" : "justify-start"
                        }`}
                      >
                        <div
                          className={`max-w-[82%] rounded-md px-3.5 py-2.5 text-sm ${
                            m.fromMe
                              ? "border-l-2 border-accent bg-surface text-ink"
                              : "border border-black/10 bg-white text-ink"
                          }`}
                        >
                          <p className="font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                            {m.fromMe
                              ? chatChannel === "toRecipient"
                                ? "You (Secret Santa)"
                                : "You"
                              : chatChannel === "toRecipient"
                                ? data.match?.name || "Recipient"
                                : "Your Secret Santa"}
                          </p>
                          <p className="mt-1">{m.body}</p>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-mono text-[10px] uppercase tracking-wider text-ink-subtle">
                      Icebreakers:
                    </span>
                    {(chatChannel === "toRecipient"
                      ? [
                          "Any snacks, flavors, or allergies I should know?",
                          "What colors or desk gear do you love?",
                          "Keeping your gift a surprise — any size hint?",
                        ]
                      : [
                          "Hello Secret Santa! Ask me anything here",
                          "Surprise me within the budget!",
                        ]
                    ).map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        onClick={() => setChatInput(prompt)}
                        className="rounded-lg border border-black/10 bg-surface px-2.5 py-1 text-[11px] text-ink-muted transition-colors hover:border-accent/45 hover:text-accent"
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300/70 bg-amber-50 px-2.5 py-1 text-[11px] font-medium text-amber-900 dark:border-amber-500/35 dark:bg-amber-950/40 dark:text-amber-200">
                    <Lock className="h-3 w-3 shrink-0" />
                    Do not share your real name or clues
                  </span>
                </div>

                <form onSubmit={handleSendChat} className="mt-3 flex gap-2">
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder={
                      chatChannel === "toRecipient"
                        ? "Ask anonymously (do not reveal your name)…"
                        : "Reply anonymously (do not reveal your name)…"
                    }
                    className="w-full rounded-xl border border-black/10 bg-surface px-3.5 py-2.5 text-sm outline-none focus:border-accent focus:bg-white"
                  />
                  <button
                    type="submit"
                    aria-label="Send message"
                    className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl bg-accent text-white hover:bg-accent-hover"
                  >
                    <Send className="h-4 w-4" />
                  </button>
                </form>
              </>
            )}
          </section>
        )}
      </main>

      <FloatingBottomPill
        items={navItems}
        activeId={activeTab}
        onChange={switchTab}
        hidden={inRevealFocusMode}
      />
      <ConfettiBurst triggerKey={confettiTick} />
      <AuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={() => void loadPortal(activePin || undefined)}
      />
      <WinterVillageFooter />
    </div>
  );
}
