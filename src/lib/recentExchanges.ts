export interface RecentExchangeEntry {
  id: string;
  title: string;
  joinCode?: string;
  role: "organizer" | "participant";
  path: string;
  updatedAt: string;
}

const STORAGE_KEY = "sss_recent_exchanges_v1";

export function getRecentExchanges(): RecentExchangeEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as RecentExchangeEntry[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveRecentExchange(entry: RecentExchangeEntry): void {
  if (typeof window === "undefined") return;
  try {
    const existing = getRecentExchanges().filter((e) => e.path !== entry.path);
    const next = [entry, ...existing].slice(0, 6);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
}
