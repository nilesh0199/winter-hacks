import { unsealAssignment } from "./crypto/seal";
import { checkFeasibility } from "./matching/feasibility";
import type { Exchange, FeasibilityReport, GroupCheer, Participant } from "./types";

export interface PublicParticipantSummary {
  id: string;
  name: string;
  city?: string;
  timezone: string;
  status: "active" | "dropped";
  revealToken: string;
  claimedUsername?: string;
  hasPin: boolean;
  hasEmail: boolean;
  hasVibeQuiz: boolean;
  hasRevealed: boolean;
  wishlistCount: number;
  hasDeliveryInfo: boolean;
  hasGuessed: boolean;
  assignmentVersion: number;
}

export interface GiftProgressStats {
  picked: number;
  ordered: number;
  wrapped: number;
  dispatched: number;
}

export interface OrganizerExchangeView {
  id: string;
  organizerCode: string;
  joinCode: string;
  ownerUsername?: string;
  hasOrganizerPin: boolean;
  title: string;
  description?: string;
  budgetAmount: number;
  currency: string;
  shippingDeadline: string;
  exchangeDate: string;
  exchangeTime: string;
  hostTimezone: string;
  minCycleLength: 2 | 3;
  organizerBlind: boolean;
  status: "draft" | "drawn";
  participants: PublicParticipantSummary[];
  exclusions: Exchange["exclusions"];
  repairHistory: Exchange["repairHistory"];
  cheers: GroupCheer[];
  revealNightOpen: boolean;
  giftStats: GiftProgressStats;
  guessStats: {
    guessedCount: number;
    correctCount: number | null;
  };
  feasibility: FeasibilityReport;
  createdAt: string;
  drawnAt?: string;
}

function summarizeParticipant(p: Participant): PublicParticipantSummary {
  return {
    id: p.id,
    name: p.name,
    city: p.city,
    timezone: p.timezone,
    status: p.status,
    revealToken: p.revealToken,
    claimedUsername: p.claimedUsername,
    hasPin: Boolean(p.pinHash),
    hasEmail: Boolean(p.email),
    hasVibeQuiz: Boolean(p.vibeQuiz && Object.keys(p.vibeQuiz).length > 0),
    hasRevealed: p.hasRevealed,
    wishlistCount: p.wishlist.length,
    hasDeliveryInfo: Boolean(p.deliveryAddress || p.deliveryNotes),
    hasGuessed: Boolean(p.santaGuessParticipantId),
    assignmentVersion: p.assignmentVersion,
  };
}

/**
 * Strips all sealed assignments, participant PIN hashes, emails, delivery addresses,
 * vibe answers, and anonymous chat messages before returning exchange state to the organizer.
 */
export function sanitizeForOrganizer(exchange: Exchange): OrganizerExchangeView {
  const feasibility = checkFeasibility(
    exchange.participants,
    exchange.exclusions,
    exchange.minCycleLength
  );

  const active = exchange.participants.filter((p) => p.status === "active");
  const giftStats: GiftProgressStats = {
    picked: 0,
    ordered: 0,
    wrapped: 0,
    dispatched: 0,
  };
  for (const p of active) {
    if (p.giftStatus === "picked") giftStats.picked += 1;
    else if (p.giftStatus === "ordered") {
      giftStats.picked += 1;
      giftStats.ordered += 1;
    } else if (p.giftStatus === "wrapped") {
      giftStats.picked += 1;
      giftStats.ordered += 1;
      giftStats.wrapped += 1;
    } else if (p.giftStatus === "dispatched") {
      giftStats.picked += 1;
      giftStats.ordered += 1;
      giftStats.wrapped += 1;
      giftStats.dispatched += 1;
    }
  }

  const guessedCount = active.filter((p) =>
    Boolean(p.santaGuessParticipantId)
  ).length;
  let correctCount: number | null = null;
  if (exchange.status === "drawn" && exchange.revealNightOpen) {
    correctCount = 0;
    const santaByReceiver = new Map<string, string>();
    for (const sealed of exchange.sealedAssignments) {
      try {
        const { receiverId } = unsealAssignment(sealed.sealedPayload);
        santaByReceiver.set(receiverId, sealed.giverId);
      } catch {
        // Skip unreadable payload
      }
    }
    for (const p of active) {
      if (
        p.santaGuessParticipantId &&
        santaByReceiver.get(p.id) === p.santaGuessParticipantId
      ) {
        correctCount += 1;
      }
    }
  }

  return {
    id: exchange.id,
    organizerCode: exchange.organizerCode,
    joinCode: exchange.joinCode || exchange.id.slice(-6).toUpperCase(),
    ownerUsername: exchange.ownerUsername,
    hasOrganizerPin: Boolean(exchange.organizerPinHash),
    title: exchange.title,
    description: exchange.description,
    budgetAmount: exchange.budgetAmount,
    currency: exchange.currency,
    shippingDeadline: exchange.shippingDeadline,
    exchangeDate: exchange.exchangeDate,
    exchangeTime: exchange.exchangeTime || "20:00",
    hostTimezone: exchange.hostTimezone || "Asia/Kolkata",
    minCycleLength: exchange.minCycleLength,
    organizerBlind: exchange.organizerBlind,
    status: exchange.status,
    participants: exchange.participants.map(summarizeParticipant),
    exclusions: exchange.exclusions,
    repairHistory: exchange.repairHistory,
    cheers: (exchange.cheers ?? []).slice(0, 10),
    revealNightOpen: Boolean(exchange.revealNightOpen),
    giftStats,
    guessStats: {
      guessedCount,
      correctCount,
    },
    feasibility,
    createdAt: exchange.createdAt,
    drawnAt: exchange.drawnAt,
  };
}
