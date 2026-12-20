"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Bell,
  BellOff,
  Check,
  Clock,
  EyeOff,
  Gift,
  HeartHandshake,
  Lock,
  LogOut,
  Megaphone,
  MessageSquare,
  PartyPopper,
  Pencil,
  Plus,
  Send,
  Shuffle,
  Trash2,
} from "lucide-react";
import { useRouter } from "next/navigation";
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
import {
  formatVibeAnswer,
  type GiftJourneyStep,
  isSoundEnabled,
  pickRandomCodename,
  playFestiveChime,
  QUICK_REACTIONS,
  VIBE_QUIZ_QUESTIONS,
} from "@/lib/festive";
import type { GiftFitReport } from "@/lib/gift-fit/analyzer";
import { saveRecentExchange } from "@/lib/recentExchanges";
import type { GroupCheer, WishlistItem } from "@/lib/types";
import { RecoveryActionsBar } from "./HeaderSignInButton";
import { AuthModal } from "./AuthModal";
import { BrandLogo } from "./ui/BrandLogo";
import { ConfettiBurst } from "./ui/ConfettiBurst";
import {
  GiftJourneyEditor,
  IncomingGiftJourneyCard,
} from "./ui/GiftJourneyBar";
import { GiftUnwrapBox } from "./ui/GiftUnwrapBox";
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
import { LiquidShortlistButton } from "./ui/LiquidShortlistButton";
import { PasswordInput } from "./ui/PasswordInput";
import { ParticipantSkeleton } from "./ui/SkeletonCard";
import { SleepingCatIllustration } from "./ui/SleepingCatIllustration";
import {
  FloatingBottomPill,
  SegmentedPillTabs,
  type NavTabItem,
} from "./ui/TapPillNav";
import { ThemeToggle } from "./ui/ThemeToggle";
import { VibeQuizPicker } from "./ui/VibeQuizPicker";
import { WaxSealStamp } from "./ui/WaxSealStamp";
import { WinterVillageFooter } from "./ui/WinterVillageFooter";

type PortalTab = "match" | "wishlist" | "chat";
const PORTAL_TAB_ORDER: PortalTab[] = ["match", "wishlist", "chat"];

interface RevealPayload {
  exchange: {
    id: string;
    title: string;
    description?: string;
    joinCode?: string;
    budgetAmount: number;
    currency: string;
    shippingDeadline: string;
    exchangeDate: string;
    exchangeTime?: string;
    hostTimezone?: string;
    status: "draft" | "drawn";
    organizerBlind: boolean;
    revealNightOpen?: boolean;
    cheers?: GroupCheer[];
    activeCount: number;
  };
  self: {
    id: string;
    name: string;
    email?: string;
    city?: string;
    timezone: string;
    status: "active" | "dropped";
    hasPin: boolean;
    claimedUsername: string | null;
    signedInUsername: string | null;
    hasRevealed: boolean;
    assignmentVersion: number;
    preferences: string;
    vibeQuiz?: Record<string, string>;
    wishlist: WishlistItem[];
    deliveryAddress: string;
    deliveryNotes: string;
    giftStatus?: GiftJourneyStep | null;
    giftNote?: string;
    santaCodename?: string;
    santaGuessParticipantId?: string | null;
  };
  match: {
    name: string;
    city?: string;
    timezone: string;
    preferences?: string;
    vibeQuiz?: Record<string, string>;
    wishlist: WishlistItem[];
    deliveryAddress?: string;
    deliveryNotes?: string;
    assignmentVersion: number;
  } | null;
  incomingGiftStatus?: {
    status: GiftJourneyStep | null;
    note?: string;
    updatedAt?: string;
    santaCodename: string;
  } | null;
  guessCandidates?: Array<{ id: string; name: string }>;
  revealedSantaName?: string | null;
}

interface ChatMsg {
  id: string;
  fromMe: boolean;
  body: string;
  reaction?: string;
  createdAt: string;
}

export function ParticipantPortal({ token }: { token: string }) {
  const router = useRouter();
  const [data, setData] = useState<RevealPayload | null>(null);
  const [leaveConfirm, setLeaveConfirm] = useState(false);
  const [leavingRoom, setLeavingRoom] = useState(false);
  const [loading, setLoading] = useState(true);
  const [pinRequired, setPinRequired] = useState(false);
  const [setupLockMode, setSetupLockMode] = useState(false);
  const [unlockBusy, setUnlockBusy] = useState(false);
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

  // Listen for interactive clicks from the peeking holiday visitor popup
  useEffect(() => {
    const onNavigate = (evt: Event) => {
      const detail = (evt as CustomEvent<{ tab?: PortalTab }>).detail;
      if (detail?.tab && PORTAL_TAB_ORDER.includes(detail.tab)) {
        switchTab(detail.tab);
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    };
    window.addEventListener("sss:navigate-tab", onNavigate);
    return () => window.removeEventListener("sss:navigate-tab", onNavigate);
  }, [switchTab]);

  // Wishlist & profile editor state
  const [wishlist, setWishlist] = useState<WishlistItem[]>([]);
  const [newWishTitle, setNewWishTitle] = useState("");
  const [newWishUrl, setNewWishUrl] = useState("");
  const [newWishPrice, setNewWishPrice] = useState("");
  const [newWishNotes, setNewWishNotes] = useState("");
  const [editingWishId, setEditingWishId] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [city, setCity] = useState("");
  const [timezone, setTimezone] = useState("UTC");
  const [preferences, setPreferences] = useState("");
  const [vibeQuiz, setVibeQuiz] = useState<Record<string, string>>({});
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [deliveryNotes, setDeliveryNotes] = useState("");
  const [newPin, setNewPin] = useState("");
  const [savingMsg, setSavingMsg] = useState<string | null>(null);
  const [detailsSavedMsg, setDetailsSavedMsg] = useState<string | null>(null);

  // Festive Gift Journey, Codename & Guess-Your-Santa state
  const [savingGiftStatus, setSavingGiftStatus] = useState(false);
  const [myCodename, setMyCodename] = useState("Pine Courier");
  const [santaCodename, setSantaCodename] = useState("Pine Courier");
  const [guessSaving, setGuessSaving] = useState(false);
  const [seenCheerId, setSeenCheerId] = useState<string | null>(null);

  // Anonymous chat state + live notifications
  const [chatChannel, setChatChannel] = useState<"toRecipient" | "fromSanta">(
    "toRecipient"
  );
  const [toRecipientMsgs, setToRecipientMsgs] = useState<ChatMsg[]>([]);
  const [fromSantaMsgs, setFromSantaMsgs] = useState<ChatMsg[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [chatStatusNote, setChatStatusNote] = useState<string | null>(null);
  const [lastReadFromSantaCount, setLastReadFromSantaCount] = useState(0);
  const [lastReadFromRecipientCount, setLastReadFromRecipientCount] = useState(0);
  const [browserAlertsOn, setBrowserAlertsOn] = useState(false);
  const prevIncomingCountRef = useRef<number | null>(null);
  const prevRecipientReplyCountRef = useRef<number | null>(null);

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
        if (res.status === 401 && (json.pinRequired || json.setupLockRequired)) {
          setAccountGate(null);
          setPinRequired(true);
          setSetupLockMode(Boolean(json.setupLockRequired));
          if (pinToUse && json.pinRequired) {
            try {
              sessionStorage.removeItem(`sss_pin_${token}`);
            } catch {
              // Ignore
            }
            setError(json.error || "Incorrect PIN — try again or ask your host to clear it.");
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
        setSetupLockMode(false);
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
        setEmail(json.self.email ?? "");
        setCity(json.self.city ?? "");
        setTimezone(json.self.timezone ?? "UTC");
        setPreferences(json.self.preferences ?? "");
        setVibeQuiz(json.self.vibeQuiz ?? {});
        setDeliveryAddress(json.self.deliveryAddress ?? "");
        setDeliveryNotes(json.self.deliveryNotes ?? "");
        setMyCodename(json.self.santaCodename || "Pine Courier");
        setError(null);

        // One-time celebratory burst when a new Group Cheer arrives
        const latestCheerId = json.exchange.cheers?.[0]?.id;
        if (latestCheerId) {
          try {
            const seenKey = `sss_cheer_${token}`;
            const prevSeen = localStorage.getItem(seenKey);
            if (prevSeen !== latestCheerId) {
              setSeenCheerId(null);
              localStorage.setItem(seenKey, latestCheerId);
              setConfettiTick((t) => t + 1);
              if (isSoundEnabled()) playFestiveChime("cheer");
            } else {
              setSeenCheerId(latestCheerId);
            }
          } catch {
            // Ignore storage failure
          }
        }

        if (json.exchange.status === "drawn") {
          const chatRes = await fetch(`/api/reveal/${token}/chat`, {
            headers,
            cache: "no-store",
          });
          if (chatRes.ok) {
            const chatJson = await chatRes.json();
            const incoming = (chatJson.fromSanta ?? []) as ChatMsg[];
            const outgoingThread = (chatJson.toRecipient ?? []) as ChatMsg[];
            setToRecipientMsgs(outgoingThread);
            setFromSantaMsgs(incoming);
            setSantaCodename(chatJson.santaCodename || "Pine Courier");
            if (chatJson.myCodename) setMyCodename(chatJson.myCodename);
            prevIncomingCountRef.current = incoming.filter((m) => !m.fromMe).length;
            prevRecipientReplyCountRef.current = outgoingThread.filter((m) => !m.fromMe).length;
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
      const savedRead = Number(
        localStorage.getItem(`sss_read_santa_${token}`) || "0"
      );
      const savedRecRead = Number(
        localStorage.getItem(`sss_read_recipient_${token}`) || "0"
      );
      if (Number.isFinite(savedRead)) setLastReadFromSantaCount(savedRead);
      if (Number.isFinite(savedRecRead)) setLastReadFromRecipientCount(savedRecRead);
      setBrowserAlertsOn(localStorage.getItem("sss_browser_alerts") === "on");
    } catch {
      // Ignore storage failure
    }
  }, [token]);

  // Mark incoming messages read when viewing either Gift Chat thread
  useEffect(() => {
    if (activeTab !== "chat") return;
    if (chatChannel === "fromSanta") {
      const incomingCount = fromSantaMsgs.filter((m) => !m.fromMe).length;
      if (incomingCount > lastReadFromSantaCount) {
        setLastReadFromSantaCount(incomingCount);
        try {
          localStorage.setItem(`sss_read_santa_${token}`, String(incomingCount));
        } catch {
          // Ignore
        }
      }
    } else {
      const replyCount = toRecipientMsgs.filter((m) => !m.fromMe).length;
      if (replyCount > lastReadFromRecipientCount) {
        setLastReadFromRecipientCount(replyCount);
        try {
          localStorage.setItem(`sss_read_recipient_${token}`, String(replyCount));
        } catch {
          // Ignore
        }
      }
    }
  }, [
    activeTab,
    chatChannel,
    fromSantaMsgs,
    toRecipientMsgs,
    lastReadFromSantaCount,
    lastReadFromRecipientCount,
    token,
  ]);

  // Live 10s polling for Gift Chat replies & anonymous gift status updates
  useEffect(() => {
    if (!data || data.exchange.status !== "drawn") return;
    const headers: Record<string, string> = activePin
      ? { "x-participant-pin": activePin }
      : {};

    const poll = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const res = await fetch(`/api/reveal/${token}/chat`, {
          headers,
          cache: "no-store",
        });
        if (!res.ok) return;
        const json = await res.json();
        const incoming = (json.fromSanta ?? []) as ChatMsg[];
        const outgoingThread = (json.toRecipient ?? []) as ChatMsg[];
        const incomingTotal = incoming.filter((m) => !m.fromMe).length;
        const recipientReplyTotal = outgoingThread.filter((m) => !m.fromMe).length;
        setToRecipientMsgs(outgoingThread);
        setFromSantaMsgs(incoming);
        if (json.santaCodename) setSantaCodename(json.santaCodename);

        const santaGotNew =
          prevIncomingCountRef.current !== null &&
          incomingTotal > prevIncomingCountRef.current;
        const recipientGotNew =
          prevRecipientReplyCountRef.current !== null &&
          recipientReplyTotal > prevRecipientReplyCountRef.current;

        if (santaGotNew || recipientGotNew) {
          if (isSoundEnabled()) playFestiveChime("stamp");
          if (
            browserAlertsOn &&
            typeof Notification !== "undefined" &&
            Notification.permission === "granted"
          ) {
            const latest = santaGotNew
              ? [...incoming].reverse().find((m) => !m.fromMe)
              : [...outgoingThread].reverse().find((m) => !m.fromMe);
            if (latest) {
              new Notification(
                santaGotNew
                  ? `${json.santaCodename || "Your Secret Santa"} replied`
                  : "Your gift recipient replied",
                { body: latest.body.slice(0, 120) }
              );
            }
          }
        }
        prevIncomingCountRef.current = incomingTotal;
        prevRecipientReplyCountRef.current = recipientReplyTotal;
      } catch {
        // Silent retry on next interval
      }
    };

    const id = window.setInterval(() => void poll(), 10000);
    return () => window.clearInterval(id);
  }, [data, activePin, token, browserAlertsOn]);

  async function toggleBrowserAlerts() {
    if (browserAlertsOn) {
      setBrowserAlertsOn(false);
      try {
        localStorage.setItem("sss_browser_alerts", "off");
      } catch {
        // Ignore
      }
      return;
    }
    if (typeof Notification === "undefined") {
      setChatStatusNote("Browser pop-up alerts aren't supported here — add your email in My Wishlist instead.");
      setTimeout(() => setChatStatusNote(null), 3500);
      return;
    }
    const perm = await Notification.requestPermission();
    if (perm === "granted") {
      setBrowserAlertsOn(true);
      try {
        localStorage.setItem("sss_browser_alerts", "on");
      } catch {
        // Ignore
      }
      setChatStatusNote("Reply alerts turned on for this browser.");
      setTimeout(() => setChatStatusNote(null), 2600);
    } else {
      setChatStatusNote("Permission blocked — add your email in My Wishlist for alerts.");
      setTimeout(() => setChatStatusNote(null), 3200);
    }
  }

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

  async function handleLeaveRoom() {
    setLeavingRoom(true);
    setError(null);
    try {
      const res = await fetch(`/api/reveal/${token}`, {
        method: "DELETE",
        headers: activePin ? { "x-participant-pin": activePin } : {},
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Could not leave this room right now.");
        setLeaveConfirm(false);
        return;
      }
      router.push("/");
    } catch {
      setError("Network error leaving room.");
      setLeaveConfirm(false);
    } finally {
      setLeavingRoom(false);
    }
  }

  async function handleUnlockPin(e: React.FormEvent) {
    e.preventDefault();
    setUnlockBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/reveal/${token}/unlock`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin: pinInput.trim() }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Incorrect PIN.");
        return;
      }
      setActivePin(pinInput.trim());
      setPinInput("");
      setLoading(true);
      await loadPortal(pinInput.trim() || undefined);
    } catch {
      setError("Network error unlocking portal.");
    } finally {
      setUnlockBusy(false);
    }
  }

  async function handleClaimLockAccount() {
    setUnlockBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/reveal/${token}/unlock`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ claimAccount: true }),
      });
      const json = await res.json();
      if (!res.ok) {
        if (res.status === 401) {
          setAuthModalOpen(true);
          return;
        }
        setError(json.error || "Could not lock portal to your account.");
        return;
      }
      setLoading(true);
      await loadPortal();
    } finally {
      setUnlockBusy(false);
    }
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

  async function saveProfile(
    overrideWishlist?: WishlistItem[],
    source: "wishlist" | "details" | "quiz" = "wishlist",
    overrideQuiz?: Record<string, string>
  ) {
    if (source === "details") setDetailsSavedMsg("Saving…");
    else setSavingMsg("Saving…");

    const res = await fetch(`/api/reveal/${token}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        ...(activePin ? { "x-participant-pin": activePin } : {}),
      },
      body: JSON.stringify({
        email,
        city,
        timezone,
        preferences,
        vibeQuiz: overrideQuiz ?? vibeQuiz,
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
      if (source === "details") {
        setDetailsSavedMsg("Saved!");
        setTimeout(() => setDetailsSavedMsg(null), 2200);
      } else {
        setSavingMsg("Saved!");
        setTimeout(() => setSavingMsg(null), 1800);
      }
    } else {
      if (source === "details") setDetailsSavedMsg("Failed to save");
      else setSavingMsg("Failed to save");
    }
  }

  function handleAddWishItem(e: React.FormEvent) {
    e.preventDefault();
    if (!newWishTitle.trim()) return;
    let next: WishlistItem[];
    if (editingWishId) {
      next = wishlist.map((w) =>
        w.id === editingWishId
          ? {
              ...w,
              title: newWishTitle.trim(),
              url: newWishUrl.trim() || undefined,
              priceHint: newWishPrice.trim() || undefined,
              notes: newWishNotes.trim() || undefined,
            }
          : w
      );
      setEditingWishId(null);
    } else {
      next = [
        ...wishlist,
        {
          id: `w_${Date.now()}`,
          title: newWishTitle.trim(),
          url: newWishUrl.trim() || undefined,
          priceHint: newWishPrice.trim() || undefined,
          notes: newWishNotes.trim() || undefined,
        },
      ];
    }
    setWishlist(next);
    setNewWishTitle("");
    setNewWishUrl("");
    setNewWishPrice("");
    setNewWishNotes("");
    void saveProfile(next, "wishlist");
  }

  function startEditWishItem(item: WishlistItem) {
    setEditingWishId(item.id);
    setNewWishTitle(item.title);
    setNewWishUrl(item.url ?? "");
    setNewWishPrice(item.priceHint ?? "");
    setNewWishNotes(item.notes ?? "");
  }

  function handleRemoveWishItem(id: string) {
    const next = wishlist.filter((w) => w.id !== id);
    setWishlist(next);
    if (editingWishId === id) setEditingWishId(null);
    void saveProfile(next, "wishlist");
  }

  async function handleSaveGiftJourney(
    nextStatus: GiftJourneyStep | null,
    nextNote: string
  ) {
    setSavingGiftStatus(true);
    try {
      const res = await fetch(`/api/reveal/${token}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          ...(activePin ? { "x-participant-pin": activePin } : {}),
        },
        body: JSON.stringify({ giftStatus: nextStatus, giftNote: nextNote }),
      });
      if (res.ok) {
        setData((prev) =>
          prev
            ? {
                ...prev,
                self: {
                  ...prev.self,
                  giftStatus: nextStatus,
                  giftNote: nextNote,
                },
              }
            : prev
        );
        if (nextStatus && isSoundEnabled()) playFestiveChime("stamp");
      }
    } finally {
      setSavingGiftStatus(false);
    }
  }

  async function handleShuffleCodename() {
    const nextName = pickRandomCodename(myCodename);
    setMyCodename(nextName);
    await fetch(`/api/reveal/${token}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        ...(activePin ? { "x-participant-pin": activePin } : {}),
      },
      body: JSON.stringify({ santaCodename: nextName }),
    });
  }

  async function handleSaveGuess(candidateId: string) {
    setGuessSaving(true);
    try {
      const res = await fetch(`/api/reveal/${token}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          ...(activePin ? { "x-participant-pin": activePin } : {}),
        },
        body: JSON.stringify({ santaGuessParticipantId: candidateId }),
      });
      if (res.ok) {
        setData((prev) =>
          prev
            ? {
                ...prev,
                self: { ...prev.self, santaGuessParticipantId: candidateId },
              }
            : prev
        );
        if (data?.exchange.revealNightOpen && isSoundEnabled()) {
          playFestiveChime("reveal");
        }
      }
    } finally {
      setGuessSaving(false);
    }
  }

  async function handleReactMessage(messageId: string, reaction: string) {
    const updater = (list: ChatMsg[]) =>
      list.map((m) =>
        m.id === messageId
          ? { ...m, reaction: m.reaction === reaction ? undefined : reaction }
          : m
      );
    if (chatChannel === "toRecipient") setToRecipientMsgs(updater);
    else setFromSantaMsgs(updater);

    const existingList =
      chatChannel === "toRecipient" ? toRecipientMsgs : fromSantaMsgs;
    const prev = existingList.find((m) => m.id === messageId)?.reaction;
    await fetch(`/api/reveal/${token}/chat`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        ...(activePin ? { "x-participant-pin": activePin } : {}),
      },
      body: JSON.stringify({
        messageId,
        reaction: prev === reaction ? undefined : reaction,
      }),
    });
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
    } else {
      try {
        const json = (await res.json()) as {
          id?: string;
          notification?: { status?: string };
        };
        if (json.id) {
          const replaceId = (list: ChatMsg[]) =>
            list.map((m) => (m.id === tempId ? { ...m, id: json.id! } : m));
          if (chatChannel === "toRecipient") setToRecipientMsgs(replaceId);
          else setFromSantaMsgs(replaceId);
        }
        if (json.notification?.status === "sent") {
          setChatStatusNote("Sent anonymously · email alert delivered!");
        } else if (json.notification?.status === "queued-local") {
          setChatStatusNote("Sent anonymously · email alert queued in local outbox.");
        } else {
          setChatStatusNote("Sent anonymously · live in their Gift Chat.");
        }
        setTimeout(() => setChatStatusNote(null), 3200);
      } catch {
        // Ignore non-JSON body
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
          <p className="mt-4 font-mono text-xs uppercase tracking-[0.16em] text-accent">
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
      <div className="flex min-h-screen items-center justify-center bg-surface bg-editorial-grid px-4 py-10">
        <form
          onSubmit={handleUnlockPin}
          className="w-full max-w-sm overflow-hidden rounded-2xl border border-gold/35 bg-white shadow-[0_18px_46px_-22px_rgba(26,22,19,0.28)]"
        >
          <HolidayAirmailStripe heightClass="h-[5px]" />
          <div className="p-6">
            <div className="flex items-center gap-3">
              <BrandLogo size="md" href={null} />
              <div>
                <p className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-danger">
                  {setupLockMode ? "Secure Your Link" : "Private Portal"}
                </p>
                <h1 className="font-serif text-xl font-medium text-ink">
                  {pinMeta.participantName
                    ? `${pinMeta.participantName}'s Portal`
                    : "Secret Santa Portal"}
                </h1>
              </div>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-ink-muted">
              {setupLockMode
                ? "Nobody should be able to open your match just from pasting the link. Set a 4+ digit PIN (or lock it to your account) to enter."
                : `${pinMeta.exchangeTitle || "Secret Santa"} · Enter your personal PIN to unlock your match.`}
            </p>
            <PasswordInput
              inputMode="numeric"
              value={pinInput}
              onChange={(e) => {
                setPinInput(e.target.value);
                setError(null);
              }}
              placeholder={
                setupLockMode ? "Create 4+ digit PIN" : "Enter personal PIN"
              }
              toggleLabel="PIN"
              wrapperClassName="mt-4"
              className="w-full rounded-xl border border-black/15 bg-surface px-3.5 py-2.5 text-sm text-ink outline-none focus:border-accent focus:bg-white dark:border-white/15 dark:focus:bg-[#151a40]"
            />
            {error && (
              <p className="mt-2 rounded-lg border border-danger/30 bg-danger-soft/50 px-3 py-2 text-xs text-danger">
                {error}
              </p>
            )}
            <button
              type="submit"
              disabled={unlockBusy || pinInput.trim().length < 4}
              className="btn-tactile mt-3 min-h-[44px] w-full rounded-xl bg-accent py-2.5 text-sm font-medium text-white hover:bg-accent-hover disabled:opacity-55"
            >
              {unlockBusy
                ? "Checking…"
                : setupLockMode
                  ? "Lock & open portal"
                  : "Unlock link"}
            </button>
            {setupLockMode ? (
              <button
                type="button"
                disabled={unlockBusy}
                onClick={() => void handleClaimLockAccount()}
                className="mt-2.5 min-h-[40px] w-full rounded-xl border border-black/15 bg-surface py-2 text-xs font-medium text-ink hover:border-accent/40 hover:text-accent"
              >
                Or lock to my signed-in account
              </button>
            ) : (
              <p className="mt-3 text-center text-xs text-ink-subtle">
                Forgot your PIN? Ask your organizer to tap{" "}
                <strong className="text-ink-muted">PIN locked · Clear</strong>{" "}
                next to your name.
              </p>
            )}
          </div>
        </form>
        <AuthModal
          open={authModalOpen}
          onClose={() => setAuthModalOpen(false)}
          onSuccess={() => {
            setAuthModalOpen(false);
            setLoading(true);
            void handleClaimLockAccount();
          }}
        />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex min-h-screen flex-col justify-between bg-surface bg-editorial-grid">
        <div className="mx-auto flex w-full max-w-md flex-1 items-center justify-center px-4 py-12">
          <div className="w-full rounded-xl border border-black/15 bg-white p-8 text-center">
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-accent">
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

  const totalIncomingRaw = fromSantaMsgs.filter((m) => !m.fromMe).length;
  const totalRecipientRepliesRaw = toRecipientMsgs.filter((m) => !m.fromMe).length;
  const unreadFromSantaCount = Math.max(
    0,
    totalIncomingRaw - lastReadFromSantaCount
  );
  const unreadFromRecipientCount = Math.max(
    0,
    totalRecipientRepliesRaw - lastReadFromRecipientCount
  );
  const unreadTotalChatCount = unreadFromSantaCount + unreadFromRecipientCount;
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
      badgeCount: unreadTotalChatCount,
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
      <header className="festive-header sticky top-0 z-30 shadow-md">
        <HolidayAirmailStripe heightClass="h-[4px]" />
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <BrandLogo size="md" />
            <div className="min-w-0">
              <p className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[#F6DF9B]">
                {data.exchange.title}
              </p>
              <h1 className="truncate font-serif text-xl font-medium text-[#FFF8EC]">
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
      <HolidayStringLights className="-mb-2" />

      <main className="mx-auto max-w-[1440px] space-y-6 px-4 pt-6 sm:px-6 lg:px-8">
        {/* 3 Vibrant Jewel-Toned Holiday Stamp Tiles (Cranberry · Gold · Evergreen Pine) */}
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
            <div className="grid grid-cols-1 gap-3 text-center sm:grid-cols-3">
              <div className="rounded-2xl border border-[#F6D686]/45 bg-gradient-to-br from-[#B8121B] to-[#870D14] px-4 py-3 text-[#FFF8F8] shadow-md">
                <p className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[#FDE6A8]">
                  Gift Budget
                </p>
                <p className="mt-0.5 font-mono text-base font-bold">
                  {formatBudget(
                    data.exchange.budgetAmount,
                    data.exchange.currency
                  )}
                </p>
              </div>
              <div className="rounded-2xl border border-[#FFF1C2]/55 bg-gradient-to-br from-[#C88416] to-[#985E08] px-4 py-3 text-[#FFFDF5] shadow-md">
                <p className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[#FFF1C2]">
                  Ship By ({getTimezoneOption(viewerTz).shortLabel.split(" ")[0]})
                </p>
                <p className="mt-0.5 font-mono text-base font-bold">
                  {formatDateShort(data.exchange.shippingDeadline)}
                </p>
                {shipDays !== null && (
                  <p className="font-mono text-xs text-[#FFF8E2]/90">
                    {shipDays > 0
                      ? `${shipDays}d left in your zone`
                      : shipDays === 0
                        ? "Due today in your zone"
                        : "Deadline passed"}
                  </p>
                )}
              </div>
              <div className="rounded-2xl border border-[#A5B4FC]/45 bg-gradient-to-br from-[#25245C] to-[#151438] px-4 py-3 text-[#F6F5FC] shadow-md">
                <p className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[#C7D2FE]">
                  Gift Open (Your Time)
                </p>
                <p className="mt-0.5 font-mono text-base font-bold">
                  {callTimeLocal || formatDateShort(data.exchange.exchangeDate)}
                </p>
                {viewerTz !== hostTz && (
                  <p className="font-mono text-xs text-[#E0E7FF]/90">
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
            <span className="inline-flex items-center gap-2 font-mono text-xs text-accent">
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

        {/* Shared Group Cheer Ribbon from Host */}
        {data.exchange.cheers && data.exchange.cheers.length > 0 && (
          <div
            role="status"
            className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border border-gold/40 bg-gold-soft/65 px-4 py-2.5 text-xs text-ink ${
              seenCheerId ? "" : "animate-mask-wipe"
            }`}
          >
            <div className="flex items-center gap-2">
              <Megaphone className="h-3.5 w-3.5 shrink-0 text-danger" />
              <span>
                <strong className="font-mono text-xs font-bold uppercase tracking-wider text-gold">
                  Group Cheer ·
                </strong>{" "}
                &ldquo;{data.exchange.cheers[0].message}&rdquo;
              </span>
            </div>
            <button
              type="button"
              onClick={() => setConfettiTick((t) => t + 1)}
              className="rounded-full border border-danger/30 bg-white/80 px-2.5 py-0.5 font-mono text-xs font-semibold text-danger transition-colors hover:bg-danger hover:text-white"
            >
              Celebrate
            </button>
          </div>
        )}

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
              <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
                <div className="overflow-hidden rounded-2xl border border-gold/30 bg-white">
                  <HolidayAirmailStripe heightClass="h-[4px]" />
                  <div className="p-6">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="inline-flex items-center gap-1.5 rounded-full border border-gold/35 bg-gold-soft/70 px-3 py-1 text-xs font-medium text-gold">
                        <Clock className="h-3.5 w-3.5" />
                        {data.exchange.activeCount}{" "}
                        {data.exchange.activeCount === 1 ? "friend" : "friends"} joined
                        — waiting for host to seal draw
                      </div>
                      <h2 className="mt-3 font-serif text-2xl font-medium text-ink">
                        Get ready while the room fills up
                      </h2>
                    </div>
                    <div className="cute-mascot-bob hidden h-14 w-14 shrink-0 items-center justify-center rounded-full border-2 border-gold/45 bg-[#FFF8EE] p-1 shadow-sm sm:flex">
                      <img src="/logo.jpg" alt="" className="h-full w-full rounded-full object-cover" />
                    </div>
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
                    Add your wishlist, email for chat alerts, and play the
                    Holiday Vibe Card Deck so your Secret Santa nails the gift.
                    Everything stays private until the draw.
                  </p>
                  <div className="mt-5 flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => switchTab("wishlist")}
                      className="btn-tactile min-h-[42px] rounded-xl bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover"
                    >
                      Fill out wishlist &amp; details
                    </button>
                    {leaveConfirm ? (
                      <span className="inline-flex items-center gap-1.5 rounded-xl border border-danger/40 bg-danger-soft/65 px-3 py-2 text-xs font-medium text-danger">
                        <span>Leave this room?</span>
                        <button
                          type="button"
                          disabled={leavingRoom}
                          onClick={() => void handleLeaveRoom()}
                          className="rounded-lg bg-danger px-2.5 py-1 text-xs font-semibold text-white disabled:opacity-60"
                        >
                          {leavingRoom ? "Leaving…" : "Yes, leave"}
                        </button>
                        <button
                          type="button"
                          onClick={() => setLeaveConfirm(false)}
                          className="rounded-lg px-2 py-1 text-ink-muted hover:text-ink"
                        >
                          Cancel
                        </button>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setLeaveConfirm(true)}
                        className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-danger/30 bg-danger-soft/35 px-3.5 py-2 text-xs font-medium text-danger transition-colors hover:bg-danger-soft/75"
                      >
                        <LogOut className="h-3.5 w-3.5" />
                        Leave room
                      </button>
                    )}
                  </div>
                  </div>
                </div>

                <div className="rounded-2xl border border-gold/30 bg-white p-6">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="inline-flex items-center gap-1.5 font-serif text-lg font-medium text-ink">
                      <SantaMark className="h-10 w-10" />
                      Holiday Vibe Card Deck
                    </h3>
                    <span className="rounded-full bg-gold-soft/70 px-2 py-0.5 font-mono text-xs font-semibold text-gold">
                      {Object.keys(vibeQuiz).filter((k) => !k.startsWith("_")).length} picked
                    </span>
                  </div>
                  <p className="mb-3 mt-0.5 text-xs text-ink-muted">
                    Auto-saves as you tap — collect your Vibe Stamp &amp; help your Santa avoid bad gifts.
                  </p>
                  <VibeQuizPicker
                    value={vibeQuiz}
                    compact
                    onChange={(next) => {
                      setVibeQuiz(next);
                      void saveProfile(undefined, "quiz", next);
                    }}
                  />
                </div>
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
                    <strong>Match updated:</strong> A friend stepped out of the
                    exchange, so you were smoothly matched with this updated
                    recipient.
                  </div>
                )}

                {/* Anonymous Incoming Gift Progress from Your Secret Santa */}
                {data.incomingGiftStatus && (
                  <IncomingGiftJourneyCard
                    status={data.incomingGiftStatus.status}
                    note={data.incomingGiftStatus.note}
                    santaCodename={data.incomingGiftStatus.santaCodename}
                  />
                )}

                {/* ROW 1: Equal-height Match Dispatch + Zero-Waste Gift Fit Check (zero dead space) */}
                <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-[1.08fr_1fr]">
                <div className="card-cream relative flex h-full flex-col overflow-hidden rounded-2xl border-2 shadow-[0_18px_42px_-20px_rgba(122,20,26,0.28)]">
                  <HolidayAirmailStripe heightClass="h-[5px]" />
                  <HolidayPostmark
                    topText="SECRET SANTA"
                    centerText="DEC 26"
                    bottomText="SEALED MAIL"
                    className="pointer-events-none absolute -bottom-3 -right-2 hidden h-24 w-24 -rotate-12 text-danger/10 sm:block"
                  />
                  <div className="relative flex flex-1 flex-col justify-between p-6 sm:p-7">
                    <div>
                  <div className="flex items-start justify-between gap-4 border-b border-gold/20 pb-5">
                    <div>
                      <p className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-[0.18em] text-danger">
                        <SantaMark className="h-9 w-9" />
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
                      onStamp={() => {
                        setConfettiTick((t) => t + 1);
                        if (isSoundEnabled()) playFestiveChime("stamp");
                      }}
                    />
                  </div>

                  {data.match.vibeQuiz &&
                    Object.keys(data.match.vibeQuiz).length > 0 && (
                      <div className="border-b border-black/10 py-3.5">
                        <p className="font-mono text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                          Vibe Quiz Hints
                        </p>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {VIBE_QUIZ_QUESTIONS.map((q) => {
                            const ans = data.match?.vibeQuiz?.[q.id];
                            if (!ans) return null;
                            return (
                              <span
                                key={q.id}
                                className="rounded-lg border border-accent/25 bg-accent-soft/50 px-2.5 py-1 text-xs font-medium text-accent"
                              >
                                {formatVibeAnswer(ans)}
                              </span>
                            );
                          })}
                          {(data.match.vibeQuiz._dealbreakers || "")
                            .split("|")
                            .filter(Boolean)
                            .map((skip) => (
                              <span
                                key={skip}
                                className="rounded-lg border border-danger/35 bg-danger-soft/65 px-2.5 py-1 text-xs font-semibold text-danger"
                              >
                                {skip}
                              </span>
                            ))}
                        </div>
                      </div>
                    )}

                  {data.match.preferences && (
                    <div className="border-b border-black/10 py-4">
                      <p className="font-mono text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                        Sizes, Hobbies &amp; Restrictions
                      </p>
                      <p className="mt-1.5 text-sm leading-relaxed text-ink">
                        {data.match.preferences}
                      </p>
                    </div>
                  )}

                  <div className="border-b border-black/10 py-4">
                    <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-ink-subtle">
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
                    <p className="font-mono text-xs font-semibold uppercase tracking-wider text-ink-subtle">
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
                    </div>

                  {/* Quick Gifter Actions & Screen Privacy */}
                  <div className="mt-5 flex flex-wrap items-center justify-between gap-2.5 border-t border-black/10 pt-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <HangingBellWrap>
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
                      </HangingBellWrap>
                      {shortlistedIds.length > 0 && (
                        <span className="inline-flex items-center rounded-lg border border-accent/25 bg-accent-soft/50 px-2.5 py-1 font-mono text-xs font-medium text-accent">
                          {shortlistedIds.length} saved{" "}
                          {shortlistedIds.length === 1 ? "idea" : "ideas"}
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => setRevealedLocally(false)}
                      title="Hide match back behind the scratch ticket"
                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-black/15 bg-surface px-3 py-1.5 text-xs font-medium text-ink-muted transition-colors hover:border-black/25 hover:text-ink"
                    >
                      <EyeOff className="h-3.5 w-3.5" />
                      <span>Hide match</span>
                    </button>
                  </div>
                  </div>
                </div>

                {/* Private Zero-Waste AI Gift Fit Check */}
                <div className="card-pine flex h-full flex-col overflow-hidden rounded-2xl border-2 shadow-sm">
                  <div className="h-[3px] w-full bg-gradient-to-r from-accent via-gold to-danger" />
                  <div className="flex flex-1 flex-col justify-between p-6">
                    <div>
                  <div>
                    <p className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-accent">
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
                    <span className="font-mono text-xs uppercase tracking-wider text-ink-subtle">
                      Sample:
                    </span>
                    {["Random novelty mug", "Scented candle", "Coffee beans"].map(
                      (sample) => (
                        <button
                          key={sample}
                          type="button"
                          onClick={() => handleCheckGiftFit(undefined, sample)}
                          className="rounded-md border border-black/10 bg-surface px-2.5 py-0.5 text-xs text-ink-muted transition-colors hover:border-black/25 hover:text-ink"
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
                          <p className="font-mono text-xs text-ink-subtle">
                            {giftFitReport.score}/100 ·{" "}
                            {giftFitReport.poweredBy === "groq"
                              ? "Groq AI"
                              : giftFitReport.poweredBy === "gemini"
                                ? "Gemini AI"
                                : "Smart Gift Check"}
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

                      {giftFitReport.profileEmpty && (
                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-accent/25 bg-accent-soft/45 px-3.5 py-2.5 text-xs text-ink">
                          <span>
                            {data.match.name} hasn&apos;t added hints yet — ask
                            anonymously before buying!
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setChatChannel("toRecipient");
                              setChatInput(
                                "Hey! Quick anonymous hint — any favorite snacks, hobbies, or colors I should know?"
                              );
                              switchTab("chat");
                            }}
                            className="font-mono text-xs font-semibold text-accent hover:underline"
                          >
                            Ask in Gift Chat →
                          </button>
                        </div>
                      )}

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
                            <p className="font-mono text-xs font-semibold uppercase tracking-wider text-ink-subtle">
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
                          Scores wishlist, Vibe Quiz &amp; clutter risk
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
                    <div className="mt-4 flex items-center justify-between gap-2 border-t border-gold/20 pt-3 font-mono text-xs text-ink-subtle">
                      <span>Private to you — never shown to {data.match.name}</span>
                      <span className="rounded-full bg-gold-soft/70 px-2 py-0.5 font-semibold text-gold">
                        Budget {formatBudget(data.exchange.budgetAmount, data.exchange.currency)}
                      </span>
                    </div>
                  </div>
                </div>
                </div>

                {/* ROW 2: Equal-height Gift Journey Stamp Trail + Gifter Prep Checklist */}
                <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-[1.12fr_0.88fr]">
                  <GiftJourneyEditor
                    status={data.self.giftStatus ?? null}
                    note={data.self.giftNote ?? ""}
                    saving={savingGiftStatus}
                    onSave={handleSaveGiftJourney}
                  />

                  <div className="card-pine flex h-full flex-col justify-between overflow-hidden rounded-2xl border-2 shadow-sm">
                    <div className="h-[3px] w-full bg-gradient-to-r from-danger via-gold to-accent" />
                    <div className="flex flex-1 flex-col justify-between p-5 sm:px-6">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <p className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-accent">
                            <SantaMark className="h-8 w-8" />
                            Gifter Prep Checklist
                          </p>
                          <span className="rounded-full bg-accent-soft/70 px-2.5 py-0.5 font-mono text-xs font-semibold text-accent">
                            {formatDateShort(data.exchange.exchangeDate)}
                          </span>
                        </div>
                        <ul className="mt-3 divide-y divide-black/10 text-xs text-ink-muted sm:text-sm">
                          <li className="flex items-center justify-between gap-3 py-2">
                            <span>
                              1. Check size, allergy, or city tips with{" "}
                              <strong className="font-medium text-ink">
                                {data.match.name}
                              </strong>
                            </span>
                            <span className="shrink-0 font-mono text-xs text-accent">
                              Anonymous chat
                            </span>
                          </li>
                          <li className="flex items-center justify-between gap-3 py-2">
                            <span>
                              2. Sanity-check your gift pick before purchasing
                            </span>
                            <span className="shrink-0 font-mono text-xs text-ink-subtle">
                              {shortlistedIds.length > 0
                                ? `${shortlistedIds.length} shortlisted`
                                : "Smart Gift Check"}
                            </span>
                          </li>
                          <li className="flex items-center justify-between gap-3 py-2">
                            <span>
                              3. Keep your own match secret until Gift Open
                            </span>
                            <span className="shrink-0 font-mono text-xs text-gold">
                              Strict secret
                            </span>
                          </li>
                        </ul>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Guess-Your-Santa Mini-Game (unlocked reveal only on Reveal Night!) */}
                {data.guessCandidates && data.guessCandidates.length > 0 && (
                  <div className="card-cranberry rounded-2xl border-2 p-5 shadow-sm sm:px-6">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider text-danger">
                          <FestiveLottieSticker name="party" className="h-6 w-6" />
                          <span>
                            {data.exchange.revealNightOpen
                              ? "Reveal Night Unlocked!"
                              : "Guess Your Secret Santa"}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-ink-muted">
                          {data.exchange.revealNightOpen
                            ? "Time to see if your hunch was spot-on."
                            : "Lock in your secret guess before the host starts Reveal Night."}
                        </p>
                      </div>
                      {data.exchange.revealNightOpen && data.revealedSantaName && (
                        <span className="rounded-lg bg-accent-soft px-3 py-1 font-serif text-sm font-medium text-accent">
                          Your Santa was {data.revealedSantaName}!
                        </span>
                      )}
                    </div>

                    <div className="mt-3 flex flex-wrap gap-2">
                      {data.guessCandidates.map((cand) => {
                        const selected =
                          data.self.santaGuessParticipantId === cand.id;
                        const isActual =
                          Boolean(data.exchange.revealNightOpen) &&
                          data.revealedSantaName === cand.name;
                        return (
                          <button
                            key={cand.id}
                            type="button"
                            disabled={guessSaving}
                            onClick={() => void handleSaveGuess(cand.id)}
                            className={`rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors ${
                              isActual
                                ? "border-accent bg-accent text-white"
                                : selected
                                  ? "border-danger bg-red-50 text-danger dark:bg-red-950/40"
                                  : "border-black/10 bg-surface text-ink hover:border-accent/40"
                            }`}
                          >
                            {isActual
                              ? `${cand.name} (Your Santa!)`
                              : selected
                                ? `${cand.name} (Your guess)`
                                : cand.name}
                          </button>
                        );
                      })}
                    </div>

                    {data.exchange.revealNightOpen &&
                      data.self.santaGuessParticipantId &&
                      data.revealedSantaName && (
                        <p className="mt-3 text-xs font-medium text-ink">
                          {data.guessCandidates.find(
                            (c) => c.id === data.self.santaGuessParticipantId
                          )?.name === data.revealedSantaName
                            ? "You nailed it! Bonus bragging rights on the Reveal Night call."
                            : `Nice try — your gift came from ${data.revealedSantaName}.`}
                        </p>
                      )}
                  </div>
                )}
              </div>
            ) : null}
          </section>
        )}

        {/* TAB 2: MY WISHLIST & DELIVERY INFO */}
        {activeTab === "wishlist" && (
          <section className="space-y-6">
            <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-2">
            <div className="card-pine flex h-full flex-col overflow-hidden rounded-2xl border-2 shadow-sm">
              <div className="h-[3px] w-full bg-gradient-to-r from-accent via-gold to-danger" />
              <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
                <div>
              <div className="flex items-center justify-between">
                <h2 className="inline-flex items-center gap-2 font-serif text-xl font-medium text-ink">
                  <img
                    src="/festive/hero-gift.png"
                    alt=""
                    aria-hidden="true"
                    className="h-8 w-8 rounded-full object-cover ring-2 ring-gold/55 shadow-sm"
                  />
                  <span>My Wishlist</span>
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
                    className="rounded-lg border border-black/10 bg-surface px-2.5 py-1 text-xs font-medium text-ink-muted transition-colors hover:border-accent/40 hover:text-accent"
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
                <div className="grid gap-2 sm:grid-cols-3">
                  <input
                    type="url"
                    placeholder="Optional link (https://…)"
                    value={newWishUrl}
                    onChange={(e) => setNewWishUrl(e.target.value)}
                    className="rounded-xl border border-black/10 bg-surface px-3.5 py-2 text-xs outline-none focus:border-accent focus:bg-white"
                  />
                  <input
                    type="text"
                    placeholder="Est. price (e.g. ₹650)"
                    value={newWishPrice}
                    onChange={(e) => setNewWishPrice(e.target.value)}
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
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="submit"
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-accent px-4 py-2 text-xs font-medium text-white hover:bg-accent-hover"
                  >
                    {editingWishId ? (
                      <Check className="h-3.5 w-3.5" />
                    ) : (
                      <Plus className="h-3.5 w-3.5" />
                    )}
                    {editingWishId ? "Update item" : "Add to wishlist"}
                  </button>
                  {editingWishId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingWishId(null);
                        setNewWishTitle("");
                        setNewWishUrl("");
                        setNewWishPrice("");
                        setNewWishNotes("");
                      }}
                      className="text-xs text-ink-muted hover:underline"
                    >
                      Cancel edit
                    </button>
                  )}
                </div>
              </form>

              <div className="mt-4 space-y-2">
                {wishlist.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-black/5 bg-surface p-3 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium text-ink">
                        {item.title}{" "}
                        {item.priceHint && (
                          <span className="font-mono text-xs font-normal text-accent">
                            ({item.priceHint})
                          </span>
                        )}
                      </p>
                      {item.notes && (
                        <p className="truncate text-xs text-ink-muted">
                          {item.notes}
                        </p>
                      )}
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        aria-label={`Edit ${item.title}`}
                        onClick={() => startEditWishItem(item)}
                        className="rounded-lg p-1.5 text-ink-subtle hover:bg-surface-subtle hover:text-ink"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Remove ${item.title}`}
                        onClick={() => handleRemoveWishItem(item.id)}
                        className="rounded-lg p-1.5 text-ink-subtle hover:bg-red-50 hover:text-danger"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-gold/20 pt-3 font-mono text-xs text-ink-subtle">
                  <span>
                    {wishlist.length} {wishlist.length === 1 ? "wish item" : "wish items"} saved privately
                  </span>
                  <span className="rounded-full bg-accent-soft/70 px-2 py-0.5 font-semibold text-accent">
                    Budget {formatBudget(data.exchange.budgetAmount, data.exchange.currency)}
                  </span>
                </div>
              </div>
            </div>

            <div className="card-gold flex h-full flex-col overflow-hidden rounded-2xl border-2 shadow-sm">
              <div className="h-[3px] w-full bg-gradient-to-r from-danger via-gold to-accent" />
              <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
                <div>
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-serif text-xl font-medium text-ink">
                  Shipping, Alerts &amp; PIN
                </h3>
                {detailsSavedMsg && (
                  <span className="text-xs font-medium text-accent">
                    {detailsSavedMsg}
                  </span>
                )}
              </div>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <input
                  type="email"
                  placeholder="Email for chat & gift alerts (private)"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="rounded-xl border border-black/10 bg-surface px-3 py-2 text-sm outline-none focus:border-accent focus:bg-white sm:col-span-2"
                />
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
                <PasswordInput
                  inputMode="numeric"
                  placeholder={
                    data.self.hasPin
                      ? "Change personal PIN (4+ digits)"
                      : "Optional: lock this link with a 4-digit PIN"
                  }
                  value={newPin}
                  onChange={(e) => setNewPin(e.target.value)}
                  toggleLabel="personal PIN"
                  wrapperClassName="sm:col-span-2"
                  className="w-full rounded-xl border border-black/10 bg-surface px-3 py-2 text-sm text-ink outline-none focus:border-accent focus:bg-white dark:border-white/15 dark:focus:bg-[#151a40]"
                />
              </div>
                </div>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-gold/20 pt-3">
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => void saveProfile(undefined, "details")}
                    className="min-h-[44px] rounded-xl bg-ink px-5 py-2 text-sm font-medium text-white hover:bg-ink/90"
                  >
                    Save my details
                  </button>
                  {detailsSavedMsg && (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-accent">
                      <Check className="h-3.5 w-3.5" />
                      {detailsSavedMsg}
                    </span>
                  )}
                </div>

                {data.exchange.status === "draft" && data.self.status === "active" ? (
                  leaveConfirm ? (
                    <span className="inline-flex items-center gap-1.5 rounded-xl border border-danger/40 bg-danger-soft/65 px-3 py-2 text-xs font-medium text-danger">
                      <span>Leave room?</span>
                      <button
                        type="button"
                        disabled={leavingRoom}
                        onClick={() => void handleLeaveRoom()}
                        className="rounded-lg bg-danger px-2.5 py-1 text-xs font-semibold text-white disabled:opacity-60"
                      >
                        {leavingRoom ? "Leaving…" : "Yes"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setLeaveConfirm(false)}
                        className="rounded-lg px-2 py-1 text-ink-muted hover:text-ink"
                      >
                        No
                      </button>
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setLeaveConfirm(true)}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-danger/30 bg-danger-soft/30 px-3 py-1.5 text-xs font-medium text-danger transition-colors hover:bg-danger-soft/70"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      Leave this room
                    </button>
                  )
                ) : (
                  <p className="text-xs text-ink-subtle">
                    Draw is sealed — ask your organizer to use Dropout Repair if you need to step out.
                  </p>
                )}
              </div>
              </div>
            </div>
            </div>

            {/* ROW 2: Full-width Holiday Vibe Card Deck (zero uneven columns!) */}
            <div className="card-cranberry overflow-hidden rounded-2xl border-2 shadow-sm">
              <HolidayAirmailStripe heightClass="h-[4px]" />
              <div className="p-5 sm:p-6">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider text-gold">
                      <img
                        src="/festive/hero-elf.jpg"
                        alt=""
                        aria-hidden="true"
                        className="h-9 w-9 rounded-full object-cover ring-2 ring-gold/55 shadow-sm"
                      />
                      <span>Holiday Vibe Card Deck</span>
                    </p>
                    <p className="mt-0.5 text-xs text-ink-muted">
                      Auto-saves as you tap — collect your Vibe Stamp &amp; help your Santa avoid bad gifts.
                    </p>
                  </div>
                  <span className="rounded-full bg-gold-soft/70 px-2.5 py-0.5 font-mono text-xs font-semibold text-gold">
                    {Object.keys(vibeQuiz).filter((k) => !k.startsWith("_")).length} picked
                  </span>
                </div>
                <VibeQuizPicker
                  value={vibeQuiz}
                  wide
                  onChange={(next) => {
                    setVibeQuiz(next);
                    void saveProfile(undefined, "quiz", next);
                  }}
                />
              </div>
            </div>
          </section>
        )}

        {/* TAB 3: ANONYMOUS GIFT CHAT */}
        {activeTab === "chat" && (
          <section className="card-cream overflow-hidden rounded-2xl border-2 shadow-sm">
            <HolidayAirmailStripe heightClass="h-[4px]" />
            <div className="p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gold/20 pb-4">
              <div>
                <h2 className="inline-flex items-center gap-2 font-serif text-xl font-medium text-ink">
                  <SantaMark className="h-11 w-11" />
                  Anonymous Gift Chat
                </h2>
                <p className="text-[13px] text-ink-muted">
                  Live updates every 10s without revealing who drew whom.
                  {chatChannel === "toRecipient" && data.match && (
                    <span className="ml-1.5 font-mono text-xs text-ink">
                      · {formatLocalTimeForZone(data.match.timezone)} for{" "}
                      {data.match.name}
                      {isQuietHoursInZone(data.match.timezone)
                        ? " (quiet hours there)"
                        : " (daytime there)"}
                    </span>
                  )}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void toggleBrowserAlerts()}
                  aria-pressed={browserAlertsOn}
                  className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                    browserAlertsOn
                      ? "border-accent/40 bg-accent-soft/70 text-accent"
                      : "border-black/15 bg-surface text-ink-muted hover:text-ink"
                  }`}
                >
                  {browserAlertsOn ? (
                    <Bell className="h-3.5 w-3.5" />
                  ) : (
                    <BellOff className="h-3.5 w-3.5" />
                  )}
                  <span>{browserAlertsOn ? "Alerts on" : "Reply alerts"}</span>
                </button>
                <SegmentedPillTabs<"toRecipient" | "fromSanta">
                  items={[
                    {
                      id: "toRecipient",
                      label: `To ${data.match?.name || "Recipient"}`,
                      icon: <Send className="h-3.5 w-3.5" />,
                      badgeCount: unreadFromRecipientCount,
                    },
                    {
                      id: "fromSanta",
                      label: santaCodename,
                      icon: <Gift className="h-3.5 w-3.5" />,
                      badgeCount: unreadFromSantaCount,
                    },
                  ]}
                  activeId={chatChannel}
                  onChange={setChatChannel}
                />
              </div>
            </div>

            {data.exchange.status === "drawn" && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-black/10 bg-surface px-3.5 py-2 text-xs">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs uppercase tracking-wider text-ink-muted">
                    Your Secret Codename:
                  </span>
                  <span className="rounded-md bg-white px-2 py-0.5 font-mono text-xs font-semibold text-danger">
                    {myCodename}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => void handleShuffleCodename()}
                  className="inline-flex items-center gap-1 font-mono text-xs font-medium text-accent hover:underline"
                >
                  <Shuffle className="h-3 w-3" />
                  Shuffle codename
                </button>
              </div>
            )}

            {data.exchange.status !== "drawn" ? (
              <p className="py-10 text-center text-xs text-ink-muted">
                Chat unlocks as soon as the host seals the draw.
              </p>
            ) : (
              <>
                <div className="mt-4 max-h-80 space-y-2.5 overflow-y-auto pr-1">
                  {currentMessages.length === 0 ? (
                    <p className="py-8 text-center text-xs text-ink-subtle">
                      No messages in this thread yet — tap an icebreaker below!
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
                          className={`max-w-[82%] rounded-2xl px-4 py-2.5 text-sm shadow-sm ${
                            m.fromMe
                              ? "border border-[#F6D686]/40 bg-accent text-white"
                              : chatChannel === "fromSanta"
                                ? "card-gold border-2 text-ink"
                                : "card-cranberry border-2 text-ink"
                          }`}
                        >
                          <p
                            className={`font-mono text-xs font-semibold uppercase tracking-wider ${
                              m.fromMe ? "text-[#F8DF9B]" : "text-ink-muted"
                            }`}
                          >
                            {m.fromMe
                              ? chatChannel === "toRecipient"
                                ? `You · ${myCodename}`
                                : "You"
                              : chatChannel === "toRecipient"
                                ? data.match?.name || "Recipient"
                                : santaCodename}
                          </p>
                          <p className="mt-1">{m.body}</p>
                          <div className="mt-2 flex flex-wrap items-center gap-1.5">
                            {m.reaction && (
                              <span className="rounded-md bg-accent-soft px-2 py-0.5 font-mono text-xs font-medium text-accent">
                                {m.reaction}
                              </span>
                            )}
                            {!m.fromMe &&
                              QUICK_REACTIONS.map((rx) => (
                                <button
                                  key={rx}
                                  type="button"
                                  onClick={() =>
                                    void handleReactMessage(m.id, rx)
                                  }
                                  className={`rounded-md border px-1.5 py-0.5 font-mono text-xs transition-colors ${
                                    m.reaction === rx
                                      ? "border-accent bg-accent text-white"
                                      : "border-black/10 bg-surface text-ink-muted hover:border-accent/40 hover:text-ink"
                                  }`}
                                >
                                  {rx}
                                </button>
                              ))}
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {chatStatusNote && (
                  <p className="mt-2 font-mono text-xs text-accent">
                    {chatStatusNote}
                  </p>
                )}

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-mono text-xs uppercase tracking-wider text-ink-subtle">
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
                        className="rounded-lg border border-black/10 bg-surface px-2.5 py-1 text-xs text-ink-muted transition-colors hover:border-accent/45 hover:text-accent"
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300/70 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-900 dark:border-amber-500/35 dark:bg-amber-950/40 dark:text-amber-200">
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
            </div>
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
