export interface CurrencyOption {
  code: string;
  symbol: string;
  name: string;
  defaultBudget: number;
}

export interface TimezoneOption {
  id: string;
  shortLabel: string;
  label: string;
  region: "India" | "Middle East & Asia" | "Europe" | "Americas" | "Oceania";
}

export const DEFAULT_CURRENCY = "INR";
export const DEFAULT_TIMEZONE = "Asia/Kolkata";

export const SUPPORTED_CURRENCIES: CurrencyOption[] = [
  { code: "INR", symbol: "₹", name: "Indian Rupee", defaultBudget: 1000 },
  { code: "USD", symbol: "$", name: "US Dollar", defaultBudget: 35 },
  { code: "AED", symbol: "AED", name: "UAE Dirham", defaultBudget: 120 },
  { code: "GBP", symbol: "£", name: "British Pound", defaultBudget: 30 },
  { code: "EUR", symbol: "€", name: "Euro", defaultBudget: 30 },
  { code: "SGD", symbol: "S$", name: "Singapore Dollar", defaultBudget: 45 },
  { code: "CAD", symbol: "CA$", name: "Canadian Dollar", defaultBudget: 45 },
  { code: "AUD", symbol: "A$", name: "Australian Dollar", defaultBudget: 50 },
  { code: "JPY", symbol: "¥", name: "Japanese Yen", defaultBudget: 4500 },
];

/**
 * Indian Standard Time (Asia/Kolkata) is prioritized first, followed by
 * realistic Indian-diaspora and international city timezones.
 */
export const TIMEZONE_OPTIONS: TimezoneOption[] = [
  {
    id: "Asia/Kolkata",
    shortLabel: "IST (UTC+5:30)",
    label: "India (IST · UTC+5:30) — Mumbai, Delhi, Bengaluru",
    region: "India",
  },
  {
    id: "Asia/Dubai",
    shortLabel: "GST (UTC+4)",
    label: "Dubai / UAE (GST · UTC+4)",
    region: "Middle East & Asia",
  },
  {
    id: "Asia/Singapore",
    shortLabel: "SGT (UTC+8)",
    label: "Singapore (SGT · UTC+8)",
    region: "Middle East & Asia",
  },
  {
    id: "Asia/Tokyo",
    shortLabel: "JST (UTC+9)",
    label: "Tokyo (JST · UTC+9)",
    region: "Middle East & Asia",
  },
  {
    id: "Europe/London",
    shortLabel: "GMT/BST",
    label: "London / UK (Europe/London)",
    region: "Europe",
  },
  {
    id: "Europe/Berlin",
    shortLabel: "CET/CEST",
    label: "Berlin / Paris / Amsterdam (CET)",
    region: "Europe",
  },
  {
    id: "America/New_York",
    shortLabel: "ET",
    label: "New York / US East (ET)",
    region: "Americas",
  },
  {
    id: "America/Toronto",
    shortLabel: "ET",
    label: "Toronto (ET)",
    region: "Americas",
  },
  {
    id: "America/Chicago",
    shortLabel: "CT",
    label: "Chicago / Austin (CT)",
    region: "Americas",
  },
  {
    id: "America/Los_Angeles",
    shortLabel: "PT",
    label: "San Francisco / Seattle (PT)",
    region: "Americas",
  },
  {
    id: "Australia/Sydney",
    shortLabel: "AET",
    label: "Sydney / Melbourne (AET)",
    region: "Oceania",
  },
  {
    id: "UTC",
    shortLabel: "UTC",
    label: "UTC (Coordinated Universal Time)",
    region: "Europe",
  },
];

export const COMMON_TIMEZONES: string[] = TIMEZONE_OPTIONS.map((t) => t.id);

export function getTimezoneOption(tzId: string): TimezoneOption {
  return (
    TIMEZONE_OPTIONS.find((t) => t.id === tzId) ?? {
      id: tzId || DEFAULT_TIMEZONE,
      shortLabel: tzId || "IST",
      label: tzId || "India (IST)",
      region: "India",
    }
  );
}

export function detectBrowserTimezone(): string {
  try {
    const resolved = Intl.DateTimeFormat().resolvedOptions().timeZone;
    // Normalize legacy Asia/Calcutta to Asia/Kolkata
    if (resolved === "Asia/Calcutta") return "Asia/Kolkata";
    if (TIMEZONE_OPTIONS.some((t) => t.id === resolved)) return resolved;
  } catch {
    // Fallback below
  }
  return DEFAULT_TIMEZONE;
}

export function formatBudget(amount: number, currencyCode: string): string {
  try {
    const locale = currencyCode === "INR" ? "en-IN" : "en-US";
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency: currencyCode,
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `${currencyCode} ${amount}`;
  }
}

export function formatDateShort(isoDate: string): string {
  if (!isoDate) return "TBD";
  const parsed = new Date(
    isoDate.length === 10 ? `${isoDate}T12:00:00Z` : isoDate
  );
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString("en-IN", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

/**
 * Computes sensible future default dates from today (+7d ship, +14d gift open)
 * so newly created exchanges never start with a past deadline.
 */
export function getDefaultExchangeDates(now: Date = new Date()): {
  shippingDeadline: string;
  exchangeDate: string;
} {
  const toIso = (offsetDays: number) => {
    const d = new Date(now.getTime() + offsetDays * 86400000);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  };
  return {
    shippingDeadline: toIso(7),
    exchangeDate: toIso(14),
  };
}

/**
 * Ensures the gift shipping deadline is on or before the gift opening date.
 * Returns a user-facing error message if invalid, or null if valid.
 */
export function validateExchangeDates(
  shippingDeadline?: string,
  exchangeDate?: string
): string | null {
  const ship = (shippingDeadline ?? "").trim();
  const open = (exchangeDate ?? "").trim();
  if (!ship || !open) return null;

  if (/^\d{4}-\d{2}-\d{2}$/.test(ship) && /^\d{4}-\d{2}-\d{2}$/.test(open)) {
    if (ship > open) {
      return `Shipping deadline (${formatDateShort(ship)}) cannot be after the gift opening date (${formatDateShort(open)}).`;
    }
    return null;
  }

  const shipMs = Date.parse(ship);
  const openMs = Date.parse(open);
  if (!Number.isNaN(shipMs) && !Number.isNaN(openMs) && shipMs > openMs) {
    return `Shipping deadline (${formatDateShort(ship)}) cannot be after the gift opening date (${formatDateShort(open)}).`;
  }
  return null;
}

/**
 * Returns the UTC offset in minutes at `atDate` for any IANA timezone,
 * handling half-hour zones like Asia/Kolkata (+330) and DST transitions accurately.
 */
export function getTimezoneOffsetMinutes(
  timezone: string,
  atDate: Date = new Date()
): number {
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: timezone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    }).formatToParts(atDate);

    const get = (type: string) =>
      Number(parts.find((p) => p.type === type)?.value ?? 0);
    const hour = get("hour") === 24 ? 0 : get("hour");
    const utcFromParts = Date.UTC(
      get("year"),
      get("month") - 1,
      get("day"),
      hour,
      get("minute"),
      get("second")
    );
    const utcNow = Date.UTC(
      atDate.getUTCFullYear(),
      atDate.getUTCMonth(),
      atDate.getUTCDate(),
      atDate.getUTCHours(),
      atDate.getUTCMinutes(),
      atDate.getUTCSeconds()
    );
    return Math.round((utcFromParts - utcNow) / 60000);
  } catch {
    return 330; // Default IST (+5:30)
  }
}

export function formatOffsetDelta(
  viewerTz: string,
  targetTz: string,
  atDate: Date = new Date()
): string {
  const viewerMin = getTimezoneOffsetMinutes(viewerTz, atDate);
  const targetMin = getTimezoneOffsetMinutes(targetTz, atDate);
  const diff = targetMin - viewerMin;
  if (diff === 0) return "Same timezone as you";

  const absMin = Math.abs(diff);
  const hrs = Math.floor(absMin / 60);
  const mins = absMin % 60;
  const duration =
    mins > 0 ? `${hrs}h ${mins}m` : `${hrs}h`;
  return diff > 0 ? `${duration} ahead of you` : `${duration} behind you`;
}

export function formatLocalTimeForZone(
  timezone: string,
  atDate: Date = new Date()
): string {
  try {
    const formatted = new Intl.DateTimeFormat("en-IN", {
      timeZone: timezone,
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    }).format(atDate);
    if (timezone === "Asia/Kolkata" || timezone === "Asia/Calcutta") {
      return `${formatted} IST`;
    }
    const zoneName = new Intl.DateTimeFormat("en-US", {
      timeZone: timezone,
      timeZoneName: "short",
    })
      .formatToParts(atDate)
      .find((p) => p.type === "timeZoneName")?.value;
    return zoneName ? `${formatted} ${zoneName}` : formatted;
  } catch {
    return timezone;
  }
}

export function isQuietHoursInZone(
  timezone: string,
  atDate: Date = new Date()
): boolean {
  try {
    const hourStr = new Intl.DateTimeFormat("en-US", {
      timeZone: timezone,
      hour: "2-digit",
      hour12: false,
    }).format(atDate);
    const hour = Number(hourStr) % 24;
    return hour < 8 || hour >= 22;
  } catch {
    return false;
  }
}

/**
 * Converts a host-scheduled YYYY-MM-DD + HH:mm moment in `hostTimezone` into
 * the participant's own local timezone string (e.g. "Dec 25, 2:30 PM GMT").
 */
export function convertHostMomentToViewerZone(
  dateStr: string,
  timeStr: string,
  hostTimezone: string,
  viewerTimezone: string
): string | null {
  if (!dateStr) return null;
  const [y, m, d] = dateStr.split("-").map(Number);
  const [hh, mm] = (timeStr || "20:00").split(":").map(Number);
  if (!y || !m || !d || Number.isNaN(hh) || Number.isNaN(mm)) return null;

  // Approximate UTC instant, then refine once using the host timezone offset
  const roughUtc = new Date(Date.UTC(y, m - 1, d, hh, mm, 0));
  const hostOffsetMin = getTimezoneOffsetMinutes(hostTimezone, roughUtc);
  const exactInstant = new Date(roughUtc.getTime() - hostOffsetMin * 60000);

  try {
    const localFormatted = new Intl.DateTimeFormat("en-IN", {
      timeZone: viewerTimezone,
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    }).format(exactInstant);
    if (viewerTimezone === "Asia/Kolkata" || viewerTimezone === "Asia/Calcutta") {
      return `${localFormatted} IST`;
    }
    const tzShort =
      new Intl.DateTimeFormat("en-US", {
        timeZone: viewerTimezone,
        timeZoneName: "short",
      })
        .formatToParts(exactInstant)
        .find((p) => p.type === "timeZoneName")?.value ?? viewerTimezone;
    return `${localFormatted} ${tzShort}`;
  } catch {
    return null;
  }
}

export function daysUntilDeadlineInZone(
  dateStr: string,
  timezone: string,
  now: Date = new Date()
): number | null {
  if (!dateStr) return null;
  const [y, m, d] = dateStr.split("-").map(Number);
  if (!y || !m || !d) return null;
  const todayParts = new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
  const [ny, nm, nd] = todayParts.split("-").map(Number);
  const targetDay = Date.UTC(y, m - 1, d);
  const currentDay = Date.UTC(ny, nm - 1, nd);
  return Math.round((targetDay - currentDay) / 86400000);
}
