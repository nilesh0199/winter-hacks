import { promises as fs } from "fs";
import path from "path";

export interface NotificationResult {
  status: "sent" | "queued-local" | "skipped";
  channel: "resend" | "local-outbox" | "none";
}

interface OutboxEntry {
  id: string;
  to: string;
  subject: string;
  preview: string;
  category: "chat" | "gift-status" | "cheer" | "reveal-night";
  createdAt: string;
}

const DATA_DIR = path.join(process.cwd(), "data");
const OUTBOX_PATH = path.join(DATA_DIR, "notifications-outbox.json");

function isValidEmail(email?: string): email is string {
  if (!email) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

async function appendLocalOutbox(entry: OutboxEntry) {
  if (process.env.NODE_ENV === "test") return;
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    let list: OutboxEntry[] = [];
    try {
      const raw = await fs.readFile(OUTBOX_PATH, "utf8");
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) list = parsed as OutboxEntry[];
    } catch {
      // Fresh outbox file
    }
    list.unshift(entry);
    await fs.writeFile(OUTBOX_PATH, JSON.stringify(list.slice(0, 100), null, 2));
  } catch {
    // Never break app flow if local filesystem is read-only
  }
}

/**
 * Privacy-safe email notification dispatcher.
 * - Uses Resend API when `RESEND_API_KEY` is configured.
 * - Falls back cleanly to a local capped outbox log (`data/notifications-outbox.json`)
 *   so local dev & demos never look broken.
 * - Callers must NEVER include sender real name or secret assignment info.
 */
export async function sendPrivacySafeEmail(params: {
  to?: string;
  subject: string;
  text: string;
  category: OutboxEntry["category"];
}): Promise<NotificationResult> {
  if (!isValidEmail(params.to)) {
    return { status: "skipped", channel: "none" };
  }

  const recipient = params.to.trim();
  const resendKey = process.env.RESEND_API_KEY;
  const fromEmail =
    process.env.NOTIFY_FROM_EMAIL || "Secret Santa <noreply@secretsantasorted.app>";

  if (resendKey) {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 5000);
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${resendKey}`,
        },
        signal: ctrl.signal,
        body: JSON.stringify({
          from: fromEmail,
          to: [recipient],
          subject: params.subject,
          text: params.text,
        }),
      });
      clearTimeout(timer);
      if (res.ok) {
        return { status: "sent", channel: "resend" };
      }
    } catch {
      // Fall back to local outbox cleanly
    }
  }

  await appendLocalOutbox({
    id: `ntf_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    to: recipient,
    subject: params.subject,
    preview: params.text.slice(0, 220),
    category: params.category,
    createdAt: new Date().toISOString(),
  });

  return { status: "queued-local", channel: "local-outbox" };
}
