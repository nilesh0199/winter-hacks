"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Gift, User } from "lucide-react";
import { AuthModal, type AuthUserSummary } from "@/components/AuthModal";
import { ResumeAccessModal } from "@/components/ResumeAccessModal";
import { ThemeToggle } from "@/components/ui/ThemeToggle";

export function HeaderSignInButton() {
  const [user, setUser] = useState<AuthUserSummary | null>(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [resumeOpen, setResumeOpen] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/me", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (active && d?.user) setUser(d.user);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  return (
    <>
      <ThemeToggle compact />
      <button
        type="button"
        onClick={() => setResumeOpen(true)}
        className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-black/15 bg-white px-2.5 py-1 text-xs font-medium text-[#16163b] hover:bg-surface-subtle dark:border-white/20 dark:bg-[#1e2352] dark:text-[#f6f5fc] dark:hover:bg-[#2a306b] sm:min-h-[38px] sm:px-3.5 sm:py-1.5"
      >
        <Gift className="h-3.5 w-3.5 shrink-0 text-accent" />
        <span className="hidden sm:inline">Resume link</span>
        <span className="sm:hidden">Resume</span>
      </button>

      {user ? (
        <Link
          href="/account"
          className="inline-flex min-h-[36px] max-w-[124px] shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-[#F6D686]/55 bg-[#FAF9FF] px-2.5 py-1 text-xs font-semibold text-[#1E1D4A] hover:bg-[#ECEFFA] dark:border-[#F6D686]/45 dark:bg-[#1e2352] dark:text-[#f6f5fc] dark:hover:bg-[#2a306b] sm:min-h-[38px] sm:max-w-none sm:gap-1.5 sm:px-3.5 sm:py-1.5"
        >
          <User className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">@{user.username}</span>
        </Link>
      ) : (
        <button
          type="button"
          onClick={() => setAuthOpen(true)}
          className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-[#16163b] px-3 py-1 text-xs font-medium text-white hover:bg-[#242a68] dark:bg-[#4349a8] dark:text-white dark:hover:bg-[#5258c2] sm:min-h-[38px] sm:px-3.5 sm:py-1.5"
        >
          <User className="h-3.5 w-3.5 shrink-0" />
          <span>Sign in</span>
        </button>
      )}

      <AuthModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        onSuccess={(u) => setUser(u)}
      />
      <ResumeAccessModal open={resumeOpen} onClose={() => setResumeOpen(false)} />
    </>
  );
}

export function RecoveryActionsBar() {
  const [open, setOpen] = useState(false);

  return (
    <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex min-h-[44px] items-center rounded-xl bg-accent px-5 py-2.5 text-sm font-medium text-white hover:bg-accent-hover"
      >
        Find my portal / Resume
      </button>
      <Link
        href="/create"
        className="inline-flex min-h-[44px] items-center rounded-xl border border-black/10 bg-white px-5 py-2.5 text-sm font-medium text-ink hover:bg-surface-subtle"
      >
        Start new exchange
      </Link>
      <ResumeAccessModal open={open} onClose={() => setOpen(false)} />
    </div>
  );
}
