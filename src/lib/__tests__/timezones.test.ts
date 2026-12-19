import { describe, expect, it } from "vitest";
import {
  convertHostMomentToViewerZone,
  formatBudget,
  formatOffsetDelta,
  getDefaultExchangeDates,
  getTimezoneOffsetMinutes,
  TIMEZONE_OPTIONS,
  validateExchangeDates,
} from "../currencies";

describe("Indian-first Timezone & Currency Utilities", () => {
  it("prioritizes Asia/Kolkata (IST) and INR first", () => {
    expect(TIMEZONE_OPTIONS[0]?.id).toBe("Asia/Kolkata");
    expect(formatBudget(1500, "INR")).toContain("1,500");
  });

  it("computes exact half-hour IST offset (+330m) and deltas accurately", () => {
    const winterDate = new Date("2026-12-25T14:30:00Z"); // 8:00 PM IST, 2:30 PM GMT
    expect(getTimezoneOffsetMinutes("Asia/Kolkata", winterDate)).toBe(330);
    expect(getTimezoneOffsetMinutes("Europe/London", winterDate)).toBe(0);
    expect(getTimezoneOffsetMinutes("Asia/Dubai", winterDate)).toBe(240);

    expect(
      formatOffsetDelta("Asia/Kolkata", "Asia/Kolkata", winterDate)
    ).toBe("Same timezone as you");
    expect(
      formatOffsetDelta("Asia/Kolkata", "Europe/London", winterDate)
    ).toBe("5h 30m behind you");
    expect(
      formatOffsetDelta("Europe/London", "Asia/Kolkata", winterDate)
    ).toBe("5h 30m ahead of you");
    expect(
      formatOffsetDelta("Asia/Kolkata", "Asia/Dubai", winterDate)
    ).toBe("1h 30m behind you");
  });

  it("converts an 8:00 PM IST gift-open call accurately to London and Singapore local time", () => {
    const london = convertHostMomentToViewerZone(
      "2026-12-25",
      "20:00",
      "Asia/Kolkata",
      "Europe/London"
    );
    const singapore = convertHostMomentToViewerZone(
      "2026-12-25",
      "20:00",
      "Asia/Kolkata",
      "Asia/Singapore"
    );

    expect(london).toContain("2:30");
    expect(singapore).toContain("10:30");
  });

  it("rejects shipping deadlines after gift opening date and allows same-day or earlier", () => {
    expect(validateExchangeDates("2026-12-15", "2026-12-25")).toBeNull();
    expect(validateExchangeDates("2026-12-25", "2026-12-25")).toBeNull();
    const err = validateExchangeDates("2026-12-28", "2026-12-25");
    expect(err).toContain("cannot be after the gift opening date");
  });

  it("generates future default shipping and gift-opening dates", () => {
    const base = new Date("2026-12-18T10:00:00Z");
    const defaults = getDefaultExchangeDates(base);
    expect(defaults.shippingDeadline).toBe("2026-12-25");
    expect(defaults.exchangeDate).toBe("2027-01-01");
    expect(
      validateExchangeDates(defaults.shippingDeadline, defaults.exchangeDate)
    ).toBeNull();
  });
});
