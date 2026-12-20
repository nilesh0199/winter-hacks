"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, KeyRound, Link2, ShieldCheck, UserCheck } from "lucide-react";
import {
  getRecentExchanges,
  type RecentExchangeEntry,
} from "@/lib/recentExchanges";
import { Modal } from "./ui/Modal";
import { PasswordInput } from "./ui/PasswordInput";
import { SegmentedPillTabs } from "./ui/TapPillNav";

type ResumeTab = "participant" | "organizer" | "link";

export function ResumeAccessModal({
  open,
  onClose,
  defaultTab = "participant",
}: {
  open: boolean;
  onClose: () => void;
  defaultTab?: ResumeTab;
}) {
  const router = useRouter();
  const [tab, setTab] = useState<ResumeTab>(defaultTab);
  const [recent, setRecent] = useState<RecentExchangeEntry[]>([]);

  const [joinCode, setJoinCode] = useState("");
  const [participantName, setParticipantName] = useState("");
  const [participantPin, setParticipantPin] = useState("");
  const [needsParticipantPin, setNeedsParticipantPin] = useState(false);

  const [organizerPin, setOrganizerPin] = useState("");
  const [codeOrUrl, setCodeOrUrl] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setRecent(getRecentExchanges());
      setError(null);
    }
  }, [open]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const payload =
        tab === "link"
          ? { mode: "link", codeOrUrl }
          : tab === "organizer"
            ? { mode: "organizer", joinCode, organizerPin }
            : {
                mode: "participant",
                joinCode,
                participantName,
                participantPin,
              };

      const res = await fetch("/api/auth/resume", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok) {
        if (data.pinRequired) setNeedsParticipantPin(true);
        setError(data.error || "Could not find matching access.");
        setSubmitting(false);
        return;
      }

      onClose();
      router.push(data.redirectTo);
    } catch {
      setError("Connection error — please try again.");
      setSubmitting(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Sign in or recover your link"
      subtitle="Lost your private link? Jump back into your exchange using your Group Code, recent history, or invite token."
    >
      <div className="space-y-4">
        {recent.length > 0 && (
          <div className="rounded-xl border border-black/10 bg-surface p-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
              Recent on this browser
            </p>
            <div className="mt-2 space-y-1.5">
              {recent.slice(0, 3).map((item) => (
                <button
                  key={item.path}
                  type="button"
                  onClick={() => {
                    onClose();
                    router.push(item.path);
                  }}
                  className="flex w-full items-center justify-between rounded-lg border border-black/5 bg-white px-3 py-2 text-left text-xs transition-colors hover:border-accent/30 hover:bg-accent-soft/25"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-ink">{item.title}</p>
                    <p className="text-xs text-ink-muted">
                      {item.role === "organizer" ? "Organizer" : "Participant"}
                      {item.joinCode ? ` · ${item.joinCode}` : ""}
                    </p>
                  </div>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0 text-accent" />
                </button>
              ))}
            </div>
          </div>
        )}

        <SegmentedPillTabs<ResumeTab>
          items={[
            {
              id: "participant",
              label: "Participant",
              icon: <UserCheck className="h-3.5 w-3.5" />,
            },
            {
              id: "organizer",
              label: "Organizer",
              icon: <ShieldCheck className="h-3.5 w-3.5" />,
            },
            {
              id: "link",
              label: "Paste Link",
              icon: <Link2 className="h-3.5 w-3.5" />,
            },
          ]}
          activeId={tab}
          onChange={(next) => {
            setTab(next);
            setError(null);
          }}
          className="w-full justify-between"
        />

        <form onSubmit={handleSubmit} className="space-y-3">
          {tab === "participant" && (
            <>
              <input
                type="text"
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value)}
                placeholder="Group Code (e.g. GIFT-4821)"
                className="w-full rounded-xl border border-black/10 bg-surface px-3.5 py-2.5 text-sm uppercase outline-none focus:border-accent focus:bg-white"
              />
              <input
                type="text"
                value={participantName}
                onChange={(e) => setParticipantName(e.target.value)}
                placeholder="Your name (as added by the organizer)"
                className="w-full rounded-xl border border-black/10 bg-surface px-3.5 py-2.5 text-sm outline-none focus:border-accent focus:bg-white"
              />
              <p className="-mt-1 text-xs text-ink-muted">
                Forgot your exact spelling or PIN? Ask your host to check the roster or clear your PIN.
              </p>
              {(needsParticipantPin || participantPin) && (
                <PasswordInput
                  inputMode="numeric"
                  value={participantPin}
                  onChange={(e) => setParticipantPin(e.target.value)}
                  placeholder="Personal PIN (4+ digits)"
                  toggleLabel="PIN"
                  className="w-full rounded-xl border border-black/10 bg-surface px-3.5 py-2.5 text-sm text-ink outline-none focus:border-accent focus:bg-white dark:border-white/15 dark:focus:bg-[#151a40]"
                />
              )}
            </>
          )}

          {tab === "organizer" && (
            <>
              <input
                type="text"
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value)}
                placeholder="Group Code (e.g. GIFT-4821)"
                className="w-full rounded-xl border border-black/10 bg-surface px-3.5 py-2.5 text-sm uppercase outline-none focus:border-accent focus:bg-white"
              />
              <PasswordInput
                value={organizerPin}
                onChange={(e) => setOrganizerPin(e.target.value)}
                placeholder="Organizer recovery passcode"
                toggleLabel="organizer passcode"
                className="w-full rounded-xl border border-black/10 bg-surface px-3.5 py-2.5 text-sm text-ink outline-none focus:border-accent focus:bg-white dark:border-white/15 dark:focus:bg-[#151a40]"
              />
            </>
          )}

          {tab === "link" && (
            <input
              type="text"
              value={codeOrUrl}
              onChange={(e) => setCodeOrUrl(e.target.value)}
              placeholder="Paste your invite link or group code (e.g. GIFT-4821)"
              className="w-full rounded-xl border border-black/10 bg-surface px-3.5 py-2.5 text-sm outline-none focus:border-accent focus:bg-white"
            />
          )}

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-danger">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-accent-hover disabled:opacity-50"
          >
            <KeyRound className="h-4 w-4" />
            {submitting ? "Checking…" : "Open my workspace"}
          </button>
        </form>
      </div>
    </Modal>
  );
}
