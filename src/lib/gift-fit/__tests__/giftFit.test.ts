import { describe, expect, it } from "vitest";
import { analyzeGiftFitDeterministically, evaluateGiftFit } from "../analyzer";

describe("Zero-Waste Gift Fit Analyzer", () => {
  it("flags allergy or restriction mismatches and suggests safer alternatives", () => {
    const report = analyzeGiftFitDeterministically({
      proposedGift: "Assorted chocolate & almond truffle box",
      proposedPrice: 30,
      budgetAmount: 35,
      currency: "USD",
      recipientCity: "London",
      recipientPreferences: "Severe nut allergy, loves sci-fi books and pour-over coffee",
      recipientWishlist: [
        { id: "w1", title: "Dune Deluxe Hardcover", notes: "Hardcover edition" },
      ],
    });

    expect(report.verdict).toBe("mismatch");
    expect(report.score).toBeLessThan(48);
    expect(report.wasteRisks.length).toBeGreaterThan(0);
    expect(report.alternatives.length).toBe(3);
    expect(report.alternatives[0]?.title).toContain("Dune");
  });

  it("rewards wishlist and interest matches with a great fit score", () => {
    const report = analyzeGiftFitDeterministically({
      proposedGift: "Dune Deluxe Hardcover",
      proposedPrice: 32,
      budgetAmount: 35,
      currency: "USD",
      recipientCity: "London",
      recipientPreferences: "Loves sci-fi books",
      recipientWishlist: [
        { id: "w1", title: "Dune Deluxe Hardcover" },
      ],
    });

    expect(report.verdict).toBe("great");
    expect(report.score).toBeGreaterThanOrEqual(75);
    expect(report.wasteRisks).toHaveLength(0);
  });

  it("warns on generic clutter items when recipient has distinct interests", () => {
    const report = analyzeGiftFitDeterministically({
      proposedGift: "Random novelty mug",
      budgetAmount: 35,
      currency: "USD",
      recipientPreferences: "Minimalist, loves specialty coffee and coding",
      recipientWishlist: [],
    });

    expect(report.verdict).toBe("caution");
    expect(report.wasteRisks.some((r) => r.includes("Generic items"))).toBe(true);
    expect(report.alternatives.length).toBe(3);
  });

  it("falls back cleanly to built-in analyzer when no external LLM key is active", async () => {
    const report = await evaluateGiftFit({
      proposedGift: "Scented lavender candle",
      budgetAmount: 30,
      currency: "USD",
      recipientPreferences: "Severe fragrance allergy, loves pour-over coffee",
      recipientWishlist: [],
    });

    expect(report.poweredBy).toBe("smart-analyzer");
    expect(report.verdict).toBe("mismatch");
    expect(report.alternatives.length).toBe(3);
  });

  it("uses Vibe Quiz answers to score fit and flags empty profiles", () => {
    const coffeeMatch = analyzeGiftFitDeterministically({
      proposedGift: "Single-origin coffee beans",
      budgetAmount: 1000,
      currency: "INR",
      recipientVibeQuiz: { brew: "coffee", treat: "sweet" },
      recipientWishlist: [],
    });
    expect(coffeeMatch.score).toBeGreaterThanOrEqual(75);
    expect(coffeeMatch.profileEmpty).toBe(false);

    const empty = analyzeGiftFitDeterministically({
      proposedGift: "Desk lamp",
      budgetAmount: 1000,
      currency: "INR",
      recipientCity: "Pune",
      recipientWishlist: [],
    });
    expect(empty.profileEmpty).toBe(true);
    expect(empty.alternatives[0]?.title).toContain("Gift Chat");
  });
});
