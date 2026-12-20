import { formatBudget } from "../currencies";
import { summarizeVibeQuiz } from "../festive";
import type { WishlistItem } from "../types";

export type GiftFitVerdict = "great" | "caution" | "mismatch";

export interface GiftAlternative {
  id: string;
  title: string;
  reason: string;
  estimatedBudget: string;
}

export interface GiftFitReport {
  score: number;
  verdict: GiftFitVerdict;
  headline: string;
  reasons: string[];
  wasteRisks: string[];
  alternatives: GiftAlternative[];
  profileEmpty?: boolean;
  poweredBy: "groq" | "gemini" | "smart-analyzer";
}

export interface GiftCheckContext {
  proposedGift: string;
  proposedPrice?: number;
  budgetAmount: number;
  currency: string;
  recipientCity?: string;
  recipientPreferences?: string;
  recipientVibeQuiz?: Record<string, string>;
  recipientWishlist: WishlistItem[];
  giverCity?: string;
}

interface ConflictRule {
  giftKeywords: string[];
  avoidKeywords: string[];
  risk: string;
  penalty: number;
}

const CONFLICT_RULES: ConflictRule[] = [
  {
    giftKeywords: ["chocolate", "nut", "almond", "peanut", "hazelnut", "cookie", "bakery", "snack", "candy", "hamper"],
    avoidKeywords: ["nut allergy", "allergic to nuts", "peanut", "vegan", "sugar free", "diabetic", "gluten"],
    risk: "Possible allergy or dietary conflict with the recipient's stated restrictions.",
    penalty: 55,
  },
  {
    giftKeywords: ["candle", "perfume", "cologne", "incense", "diffuser", "bath bomb", "lotion"],
    avoidKeywords: ["fragrance", "scent", "migraine", "asthma", "allergy", "minimalist"],
    risk: "Scented or fragrance-heavy items often cause sensitivities or go unused.",
    penalty: 45,
  },
  {
    giftKeywords: ["wine", "whiskey", "beer", "alcohol", "champagne", "gin", "cocktail"],
    avoidKeywords: ["no alcohol", "non-alcoholic", "sober", "halal", "teetotal"],
    risk: "Conflicts with the recipient's non-alcoholic preference.",
    penalty: 65,
  },
  {
    giftKeywords: ["coffee", "espresso", "matcha", "latte"],
    avoidKeywords: ["no caffeine", "caffeine free", "decaf", "doesn't drink coffee", "tea only"],
    risk: "Conflicts with the recipient's caffeine or beverage preferences.",
    penalty: 50,
  },
  {
    giftKeywords: ["wool", "scarf", "sweater", "hoodie", "beanie", "gloves", "jacket"],
    avoidKeywords: ["wool allergy", "tropical", "summer", "hot weather"],
    risk: "Material sensitivity or warm-climate mismatch could leave this unused.",
    penalty: 35,
  },
];

const GENERIC_CLUTTER_WORDS = [
  "mug",
  "keychain",
  "showpiece",
  "figurine",
  "novelty",
  "calendar",
  "pen set",
  "desk toy",
  "paperweight",
  "socks",
  "candle",
];

const INTEREST_ALTERNATIVES: Array<{
  keywords: string[];
  build: (budgetLabel: string) => GiftAlternative;
}> = [
  {
    keywords: ["coffee", "espresso", "brew", "cafe", "tea"],
    build: (b) => ({
      id: "alt-brew",
      title: "Single-origin specialty coffee or loose-leaf sampler",
      reason: "Consumable and matched directly to their drink interest — zero shelf clutter.",
      estimatedBudget: b,
    }),
  },
  {
    keywords: ["book", "read", "novel", "sci-fi", "fiction", "journal"],
    build: (b) => ({
      id: "alt-read",
      title: "Curated hardcover in their favorite genre + magnetic bookmark",
      reason: "Directly fits their reading interest and ships flat & safely across cities.",
      estimatedBudget: b,
    }),
  },
  {
    keywords: ["cook", "bake", "kitchen", "chef", "spice", "food"],
    build: (b) => ({
      id: "alt-cook",
      title: "Artisanal spice / chili crisp trio or digital kitchen thermometer",
      reason: "High everyday utility for someone who enjoys cooking.",
      estimatedBudget: b,
    }),
  },
  {
    keywords: ["tech", "code", "desk", "keyboard", "gaming", "gadget"],
    build: (b) => ({
      id: "alt-tech",
      title: "Braided GaN USB-C travel cable kit or tactile desk mat",
      reason: "Practical daily-use gear that fits a tech/desk setup without sizing guesswork.",
      estimatedBudget: b,
    }),
  },
  {
    keywords: ["fit", "run", "gym", "yoga", "hike", "outdoor", "travel"],
    build: (b) => ({
      id: "alt-active",
      title: "Insulated stainless bottle or ultralight packing cube set",
      reason: "Durable gear they will actually use on trips or workouts.",
      estimatedBudget: b,
    }),
  },
  {
    keywords: ["art", "draw", "paint", "music", "vinyl", "photo"],
    build: (b) => ({
      id: "alt-creative",
      title: "Archival sketchbook + fineliner set or local indie gift voucher",
      reason: "Supports their creative hobby without guessing exact equipment specs.",
      estimatedBudget: b,
    }),
  },
];

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 3);
}

/**
 * Deterministic zero-waste gift fit evaluator used locally and as an
 * automatic fallback when no external LLM key is configured.
 */
export function analyzeGiftFitDeterministically(
  ctx: GiftCheckContext
): GiftFitReport {
  const giftLower = ctx.proposedGift.toLowerCase().trim();
  const prefsLower = (ctx.recipientPreferences ?? "").toLowerCase();
  const vibeSummary = summarizeVibeQuiz(ctx.recipientVibeQuiz);
  const vibeLower = vibeSummary.toLowerCase();
  const wishlistText = ctx.recipientWishlist
    .map((w) => `${w.title} ${w.notes ?? ""}`)
    .join(" ")
    .toLowerCase();

  const combinedProfile = `${prefsLower} ${vibeLower} ${wishlistText}`.trim();
  const profileEmpty = combinedProfile.length === 0;
  const budgetLabel = formatBudget(ctx.budgetAmount, ctx.currency);

  let score = 62;
  const reasons: string[] = [];
  const wasteRisks: string[] = [];

  // Vibe quiz quick alignment
  if (ctx.recipientVibeQuiz) {
    const q = ctx.recipientVibeQuiz;
    if (
      q.brew === "coffee" &&
      ["coffee", "espresso", "bean", "mug", "pour"].some((w) =>
        giftLower.includes(w)
      )
    ) {
      score += 18;
      reasons.push("Matches their Vibe Quiz pick: Coffee lover.");
    }
    if (
      q.brew === "tea" &&
      ["tea", "matcha", "cocoa", "chocolate", "kettle"].some((w) =>
        giftLower.includes(w)
      )
    ) {
      score += 18;
      reasons.push("Matches their Vibe Quiz pick: Tea / Cocoa lover.");
    }
    if (
      q.treat === "sweet" &&
      ["chocolate", "cookie", "sweet", "candy", "truffle", "brownie", "cocoa"].some(
        (w) => giftLower.includes(w)
      )
    ) {
      score += 14;
      reasons.push("Fits their sweet-treat preference from the Vibe Quiz.");
    }
    if (
      q.treat === "savory" &&
      ["chocolate", "candy", "sweet", "cake", "cookie"].some((w) =>
        giftLower.includes(w)
      )
    ) {
      score -= 14;
      wasteRisks.push("They picked Savory over Sweet in their Vibe Quiz.");
    }
    if (
      q.weekend === "outdoors" &&
      ["travel", "bottle", "pack", "hike", "cap", "bag", "trip"].some((w) =>
        giftLower.includes(w)
      )
    ) {
      score += 14;
      reasons.push("Great match for their Outdoors & Travel vibe.");
    }
    if (
      q.weekend === "cozy" &&
      ["blanket", "sock", "hoodie", "book", "tea", "candle", "journal", "lamp"].some(
        (w) => giftLower.includes(w)
      )
    ) {
      score += 12;
      reasons.push("Fits their Cozy-at-Home weekend style.");
    }
    if (
      q.surprise === "wishlist" &&
      ctx.recipientWishlist.length > 0 &&
      !ctx.recipientWishlist.some((w) =>
        tokenize(giftLower).some((t) =>
          tokenize(`${w.title} ${w.notes ?? ""}`).includes(t)
        )
      )
    ) {
      score -= 10;
      wasteRisks.push(
        "They prefer sticking close to their wishlist — compare with items they saved."
      );
    }
  }

  // 1. Check direct wishlist match
  const giftTokens = tokenize(giftLower);
  const wishlistMatch = ctx.recipientWishlist.find((w) => {
    const wTokens = tokenize(`${w.title} ${w.notes ?? ""}`);
    return giftTokens.some((t) => wTokens.includes(t));
  });
  if (wishlistMatch) {
    score += 28;
    reasons.push(
      `Matches "${wishlistMatch.title}" directly from their private wishlist.`
    );
  }

  // 2. Check interest/hobby overlap with preferences
  const prefTokens = tokenize(prefsLower);
  const sharedInterests = giftTokens.filter((t) => prefTokens.includes(t));
  if (sharedInterests.length > 0 && !wishlistMatch) {
    score += 18;
    reasons.push(
      `Aligns with their stated interests (${sharedInterests.slice(0, 3).join(", ")}).`
    );
  }

  // 3. Check allergy / restriction conflicts
  for (const rule of CONFLICT_RULES) {
    const hitsGift = rule.giftKeywords.some((k) => giftLower.includes(k));
    const hitsAvoid = rule.avoidKeywords.some((k) => combinedProfile.includes(k));
    if (hitsGift && hitsAvoid) {
      score -= rule.penalty;
      wasteRisks.push(rule.risk);
    }
  }

  // 4. Check generic clutter risk when recipient already provided preferences/wishlist
  const isGeneric = GENERIC_CLUTTER_WORDS.some((w) => giftLower.includes(w));
  if (isGeneric && !wishlistMatch && sharedInterests.length === 0) {
    score -= 14;
    wasteRisks.push(
      "Generic items (mugs, candles, keychains, showpieces) often sit unused when not specifically requested."
    );
  }

  // 5. Check apparel sizing ambiguity
  const isWearable = ["shirt", "t-shirt", "tshirt", "hoodie", "jacket", "shoes", "sneakers", "jeans", "sweater"].some(
    (w) => giftLower.includes(w)
  );
  const hasSizeInfo = /\b(xs|small|medium|large|xl|xxl|size)\b/i.test(
    combinedProfile
  );
  if (isWearable && !hasSizeInfo && !wishlistMatch) {
    score -= 18;
    wasteRisks.push(
      "Apparel without confirmed sizing has a high return/unused risk — ask anonymously in Gift Chat first."
    );
  }

  // 6. Check remote shipping practicality across cities
  if (
    ctx.giverCity &&
    ctx.recipientCity &&
    ctx.giverCity.toLowerCase() !== ctx.recipientCity.toLowerCase()
  ) {
    const fragileOrPerishable = ["glass", "vase", "cake", "plant", "ice", "ceramic", "liquid"].some(
      (w) => giftLower.includes(w)
    );
    if (fragileOrPerishable) {
      score -= 16;
      wasteRisks.push(
        `Shipping fragile or perishable items from ${ctx.giverCity} to ${ctx.recipientCity} risks damage in transit.`
      );
    }
  }

  // 7. Budget alignment check
  if (typeof ctx.proposedPrice === "number" && ctx.proposedPrice > 0) {
    if (ctx.proposedPrice > ctx.budgetAmount * 1.35) {
      score -= 12;
      wasteRisks.push(
        `Exceeds the group budget of ${budgetLabel}, which can make the recipient uncomfortable.`
      );
    } else if (ctx.proposedPrice < ctx.budgetAmount * 0.35) {
      score -= 10;
      wasteRisks.push(
        `Significantly below the ${budgetLabel} target — consider pairing with a personal item.`
      );
    } else {
      score += 8;
      reasons.push(`Fits cleanly within the ${budgetLabel} group budget.`);
    }
  }

  if (reasons.length === 0 && wasteRisks.length === 0) {
    reasons.push(
      "No direct conflicts found, though adding a personalized touch tied to their profile boosts delight."
    );
  }

  score = Math.max(8, Math.min(98, score));
  const verdict: GiftFitVerdict =
    score >= 75 ? "great" : score >= 48 ? "caution" : "mismatch";

  const headline =
    verdict === "great"
      ? "Strong fit — low risk of going unused"
      : verdict === "caution"
        ? "Moderate waste risk — consider tailoring it"
        : "High risk of mismatch or going unused";

  // Build up to 3 tailored secret alternatives
  const alternatives: GiftAlternative[] = [];

  for (const w of ctx.recipientWishlist) {
    if (alternatives.length >= 2) break;
    if (wishlistMatch && w.id === wishlistMatch.id) continue;
    alternatives.push({
      id: `alt-wish-${w.id}`,
      title: w.title,
      reason: w.notes
        ? `From their wishlist (${w.notes}) — guaranteed to be wanted.`
        : "Directly on their private wishlist.",
      estimatedBudget: w.priceHint || budgetLabel,
    });
  }

  for (const matcher of INTEREST_ALTERNATIVES) {
    if (alternatives.length >= 3) break;
    if (matcher.keywords.some((k) => combinedProfile.includes(k))) {
      const candidate = matcher.build(budgetLabel);
      if (!alternatives.some((a) => a.title === candidate.title)) {
        alternatives.push(candidate);
      }
    }
  }

  const fallbacks: GiftAlternative[] = profileEmpty
    ? [
        {
          id: "alt-ask",
          title: "Send a quick anonymous nudge in Gift Chat",
          reason:
            "They haven't added wishlist hints or Vibe Quiz answers yet — one fast clue beats guessing.",
          estimatedBudget: budgetLabel,
        },
        {
          id: "alt-experience",
          title: ctx.recipientCity
            ? `Local cafe, bookstore, or event voucher in ${ctx.recipientCity}`
            : "Digital cafe, bookstore, or streaming voucher",
          reason:
            "Zero shipping delay and zero risk of sitting unused on a shelf.",
          estimatedBudget: budgetLabel,
        },
        {
          id: "alt-consumable",
          title: "Allergy-checked gourmet snack or coffee/tea taster box",
          reason:
            "Small-batch consumables are enjoyed quickly and leave zero clutter.",
          estimatedBudget: budgetLabel,
        },
      ]
    : [
        {
          id: "alt-experience",
          title: ctx.recipientCity
            ? `Local experience or bookstore voucher in ${ctx.recipientCity}`
            : "Local experience, cafe, or bookstore voucher",
          reason:
            "Digital or local vouchers eliminate shipping damage and guarantee zero clutter.",
          estimatedBudget: budgetLabel,
        },
        {
          id: "alt-consumable",
          title: "Gourmet pantry / artisanal snack box (allergy-checked)",
          reason:
            "High-quality consumables get enjoyed right away instead of collecting dust.",
          estimatedBudget: budgetLabel,
        },
        {
          id: "alt-ask",
          title: "Quick anonymous hint check via Gift Chat",
          reason:
            "Ask one subtle question about color, size, or favorite brand before buying.",
          estimatedBudget: budgetLabel,
        },
      ];

  for (const fb of fallbacks) {
    if (alternatives.length >= 3) break;
    alternatives.push(fb);
  }

  return {
    score,
    verdict,
    headline,
    reasons,
    wasteRisks,
    alternatives: alternatives.slice(0, 3),
    profileEmpty,
    poweredBy: "smart-analyzer",
  };
}

/**
 * Evaluates a Secret Santa's gift idea using a resilient 3-tier AI chain:
 * 1) Groq (`GROQ_API_KEY`, default `openai/gpt-oss-20b` — ultra-fast primary, 6s timeout)
 * 2) Gemini (`GEMINI_API_KEY`, default `gemini-3.5-flash-lite` — stable GA fallback, 6s timeout)
 * 3) Built-in Zero-Waste Smart Analyzer (always succeeds locally/offline)
 */
export async function evaluateGiftFit(
  ctx: GiftCheckContext
): Promise<GiftFitReport> {
  const baseline = analyzeGiftFitDeterministically(ctx);

  const systemPrompt = `You are a Secret Santa zero-waste gift advisor.
Evaluate if the proposed gift fits the recipient's interests, needs, allergies, city, and budget.
Return ONLY valid JSON matching:
{"score": number(0-100), "verdict": "great"|"caution"|"mismatch", "headline": string, "reasons": string[], "wasteRisks": string[], "alternatives": [{"id": string, "title": string, "reason": string, "estimatedBudget": string}]}

Proposed gift: ${ctx.proposedGift}
Estimated price: ${ctx.proposedPrice ?? "unspecified"} ${ctx.currency}
Group budget: ${ctx.budgetAmount} ${ctx.currency}
Recipient city: ${ctx.recipientCity ?? "unspecified"}
Recipient preferences/allergies: ${ctx.recipientPreferences ?? "none provided"}
Recipient vibe quiz: ${summarizeVibeQuiz(ctx.recipientVibeQuiz) || "not completed"}
Recipient wishlist: ${JSON.stringify(ctx.recipientWishlist.map((w) => ({ title: w.title, notes: w.notes, priceHint: w.priceHint })))}`;

  const normalizeReport = (
    parsed: Partial<GiftFitReport>,
    provider: GiftFitReport["poweredBy"]
  ): GiftFitReport | null => {
    if (
      typeof parsed.score !== "number" ||
      !parsed.verdict ||
      !Array.isArray(parsed.alternatives)
    ) {
      return null;
    }
    return {
      score: Math.max(0, Math.min(100, Math.round(parsed.score))),
      verdict: parsed.verdict,
      headline: parsed.headline || baseline.headline,
      reasons: Array.isArray(parsed.reasons) ? parsed.reasons : baseline.reasons,
      wasteRisks: Array.isArray(parsed.wasteRisks)
        ? parsed.wasteRisks
        : baseline.wasteRisks,
      alternatives: parsed.alternatives.slice(0, 3),
      poweredBy: provider,
    };
  };

  // Tier 1: Groq API (primary — fastest LPU inference, non-deprecated GA model)
  const groqKey = process.env.GROQ_API_KEY;
  if (groqKey) {
    const groqModel = process.env.GROQ_MODEL || "openai/gpt-oss-20b";
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 6000);
      const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${groqKey}`,
        },
        signal: ctrl.signal,
        body: JSON.stringify({
          model: groqModel,
          response_format: { type: "json_object" },
          reasoning_format: "hidden",
          reasoning_effort: "low",
          messages: [{ role: "user", content: systemPrompt }],
        }),
      });
      clearTimeout(timer);

      if (res.ok) {
        const data = (await res.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
        };
        const rawText = data.choices?.[0]?.message?.content;
        if (rawText) {
          const normalized = normalizeReport(
            JSON.parse(rawText) as Partial<GiftFitReport>,
            "groq"
          );
          if (normalized) return normalized;
        }
      }
    } catch {
      // Fall through silently to Gemini / Smart Analyzer
    }
  }

  // Tier 2: Gemini API fallback (stable GA low-latency replacement for deprecated 2.5-flash)
  const geminiKey = process.env.GEMINI_API_KEY;
  if (geminiKey) {
    const geminiModel = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 6000);
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
          geminiModel
        )}:generateContent?key=${encodeURIComponent(geminiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: ctrl.signal,
          body: JSON.stringify({
            contents: [{ parts: [{ text: systemPrompt }] }],
            generationConfig: { responseMimeType: "application/json" },
          }),
        }
      );
      clearTimeout(timer);

      if (res.ok) {
        const data = (await res.json()) as {
          candidates?: Array<{
            content?: { parts?: Array<{ text?: string }> };
          }>;
        };
        const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (rawText) {
          const normalized = normalizeReport(
            JSON.parse(rawText) as Partial<GiftFitReport>,
            "gemini"
          );
          if (normalized) return normalized;
        }
      }
    } catch {
      // Fall through silently to Smart Analyzer
    }
  }

  // Tier 3: Always-available local Zero-Waste Smart Analyzer
  return baseline;
}
