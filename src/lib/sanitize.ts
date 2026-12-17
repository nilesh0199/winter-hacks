import { checkFeasibility } from "./matching/feasibility";
import type { Exchange, FeasibilityReport, Participant } from "./types";

export interface PublicParticipantSummary {
  id: string;
  name: string;
  city?: string;
  timezone: string;
  status: "active" | "dropped";
  revealToken: string;
  claimedUsername?: string;
  hasPin: boolean;
  hasRevealed: boolean;
  wishlistCount: number;
  hasDeliveryInfo: boolean;
  assignmentVersion: number;
}

export interface OrganizerExchangeView {
  id: string;
  organizerCode: string;
  joinCode: string;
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
    hasRevealed: p.hasRevealed,
    wishlistCount: p.wishlist.length,
    hasDeliveryInfo: Boolean(p.deliveryAddress || p.deliveryNotes),
    assignmentVersion: p.assignmentVersion,
  };
}

/**
 * Strips all sealed assignments, participant PIN hashes, delivery addresses,
 * and anonymous chat messages before returning exchange state to the organizer.
 */
export function sanitizeForOrganizer(exchange: Exchange): OrganizerExchangeView {
  const feasibility = checkFeasibility(
    exchange.participants,
    exchange.exclusions,
    exchange.minCycleLength
  );

  return {
    id: exchange.id,
    organizerCode: exchange.organizerCode,
    joinCode: exchange.joinCode || exchange.id.slice(-6).toUpperCase(),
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
    feasibility,
    createdAt: exchange.createdAt,
    drawnAt: exchange.drawnAt,
  };
}
