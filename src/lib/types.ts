import type { GiftJourneyStep } from "./festive";

export interface UserAccount {
  id: string;
  username: string;
  displayName: string;
  authProvider: "password" | "cognito-google" | "google";
  passwordHash?: string;
  cognitoSub?: string;
  email?: string;
  createdAt: string;
}

export interface WishlistItem {
  id: string;
  title: string;
  url?: string;
  notes?: string;
  priceHint?: string;
}

export interface Participant {
  id: string;
  name: string;
  city?: string;
  timezone: string;
  status: "active" | "dropped";
  revealToken: string;
  /** Optional authenticated user ID that claimed & locked this portal */
  userId?: string;
  claimedUsername?: string;
  /** Optional salted SHA-256 hash of a personal PIN chosen by the participant */
  pinHash?: string;
  hasRevealed: boolean;
  /** Incremented whenever this participant's assignment changes (e.g. after dropout repair) */
  assignmentVersion: number;
  wishlist: WishlistItem[];
  deliveryAddress?: string;
  deliveryNotes?: string;
  preferences?: string;
  /** Optional private email for anonymous chat, gift-status & cheer alerts */
  email?: string;
  /** 5 quick "This or That" preference answers for smarter Gift Fit scoring */
  vibeQuiz?: Record<string, string>;
  /** Anonymous gift prep progress shared with recipient ("picked" | "ordered" | "wrapped" | "dispatched") */
  giftStatus?: GiftJourneyStep;
  giftNote?: string;
  giftStatusUpdatedAt?: string;
  /** Playful anonymous winter codename shown in Gift Chat */
  santaCodename?: string;
  /** Participant's guess of who drew them (revealed only on Reveal Night) */
  santaGuessParticipantId?: string;
  updatedAt: string;
}

export interface ExclusionRule {
  id: string;
  giverId: string;
  receiverId: string;
  bidirectional: boolean;
  reason?: string;
}

export interface SealedAssignment {
  giverId: string;
  /** AES-256-GCM encrypted JSON: { receiverId: string; version: number } */
  sealedPayload: string;
  version: number;
  updatedAt: string;
}

export interface RepairEvent {
  id: string;
  timestamp: string;
  droppedParticipantId: string;
  droppedParticipantName: string;
  changedCount: number;
  unchangedCount: number;
  strategy: "direct-bypass" | "min-cost-matching" | "min-cost-cycle-repair";
  summary: string;
}

export interface AnonymousMessage {
  id: string;
  /** HMAC-SHA256 of (exchangeId, giverId, receiverId) so threads stay private even on disk */
  threadKey: string;
  /** "santa" = sent by the Secret Santa to their recipient; "recipient" = reply from recipient */
  senderRole: "santa" | "recipient";
  body: string;
  reaction?: string;
  createdAt: string;
}

export interface GroupCheer {
  id: string;
  message: string;
  fromLabel: string;
  createdAt: string;
}

export interface Exchange {
  id: string;
  organizerCode: string;
  /** Authenticated organizer user ID (when created or claimed while signed in) */
  ownerUserId?: string;
  ownerUsername?: string;
  /** Friendly short group code (e.g. GIFT-4821) for fallback login & recovery */
  joinCode?: string;
  /** Optional organizer fallback passcode hash */
  organizerPinHash?: string;
  title: string;
  description?: string;
  budgetAmount: number;
  currency: string;
  shippingDeadline: string;
  exchangeDate: string;
  /** Host event call time (HH:mm, e.g. "20:00") and IANA timezone (default Asia/Kolkata) */
  exchangeTime?: string;
  hostTimezone?: string;
  minCycleLength: 2 | 3;
  organizerBlind: boolean;
  status: "draft" | "drawn";
  participants: Participant[];
  exclusions: ExclusionRule[];
  sealedAssignments: SealedAssignment[];
  repairHistory: RepairEvent[];
  messages: AnonymousMessage[];
  cheers?: GroupCheer[];
  revealNightOpen?: boolean;
  createdAt: string;
  drawnAt?: string;
}

export interface FeasibilityIssue {
  code:
    | "TOO_FEW_PARTICIPANTS"
    | "NO_VALID_RECIPIENT"
    | "NO_VALID_GIVER"
    | "HALL_BOTTLENECK"
    | "CYCLE_LENGTH_CONFLICT";
  title: string;
  explanation: string;
  involvedParticipantIds: string[];
}

export interface FeasibilityReport {
  feasible: boolean;
  activeCount: number;
  allowedEdgeCount: number;
  maxMatchingSize: number;
  issues: FeasibilityIssue[];
}

export interface RepairResult {
  feasible: boolean;
  assignments?: Array<{ giverId: string; receiverId: string }>;
  changedGiverIds: string[];
  unchangedGiverIds: string[];
  strategy?: "direct-bypass" | "min-cost-matching" | "min-cost-cycle-repair";
  explanation: string;
  feasibility?: FeasibilityReport;
}
