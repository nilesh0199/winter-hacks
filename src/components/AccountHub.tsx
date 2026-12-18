"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight, Lock, LogOut, ShieldCheck, User } from "lucide-react";
import { formatBudget } from "@/lib/currencies";
import { AuthModal, type AuthUserSummary } from "./AuthModal";
import { BrandLogo } from "./ui/BrandLogo";
import { AccountSkeleton } from "./ui/SkeletonCard";
import { ThemeToggle } from "./ui/ThemeToggle";
import { WinterVillageFooter } from "./ui/WinterVillageFooter";

interface AccountMeResponse {
  user: AuthUserSummary | null;
  organized: Array<{
    id: string;
    title: string;
    joinCode: string;
    organizerCode: string;
    status: "draft" | "drawn";
    activeCount: number;
    budgetAmount: number;
    currency: string;
  }>;
  participating: Array<{
    exchangeId: string;
    title: string;
    joinCode: string;
    status: "draft" | "drawn";
    participantName: string;
    revealToken: string;
    hasRevealed: boolean;
    budgetAmount: number;
    currency: string;
  }>;
}

export function AccountHub() {
  const [data, setData] = useState<AccountMeResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [authOpen, setAuthOpen] = useState(false);

  const loadAccount = useCallback(async () => {
    setLoading(true);
    const ctrl = new AbortController();
    const timeoutId = setTimeout(() => ctrl.abort(), 5000);
    try {
      const res = await fetch("/api/auth/me", {
        cache: "no-store",
        signal: ctrl.signal,
      });
      if (res.ok) {
        setData(await res.json());
      }
    } catch {
      // Stop loading cleanly even on timeout or network failure
    } finally {
      clearTimeout(timeoutId);
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAccount();
  }, [loadAccount]);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    await loadAccount();
  }

  if (loading) {
    return <AccountSkeleton />;
  }

  return (
    <div className="animate-handoff-in min-h-screen bg-surface bg-editorial-grid">
      <header className="sticky top-0 z-30 border-b border-black/10 bg-surface/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              aria-label="Home"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-black/15 bg-white text-ink-muted hover:text-ink"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <BrandLogo size="md" />
            <span className="font-mono text-xs uppercase tracking-[0.14em] text-ink-muted">
              Account &amp; Privacy Hub
            </span>
          </div>

          <div className="flex items-center gap-2">
            <ThemeToggle compact />
            {data?.user && (
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-full border border-black/15 bg-white px-3.5 py-1.5 text-xs font-medium text-ink hover:bg-surface-subtle"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign out
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1440px] space-y-8 px-4 py-10 sm:px-6 lg:px-8">
        {!data?.user ? (
          <div className="rounded-xl border border-black/15 bg-white p-8 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-accent-soft text-accent">
              <User className="h-6 w-6" />
            </div>
            <h1 className="mt-4 font-serif text-3xl font-medium text-ink">
              Sign in to manage your exchanges
            </h1>
            <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-ink-muted">
              Use a username &amp; password (no email needed) or Google via
              Amazon Cognito. Claimed Secret Santa portals are cryptographically
              locked to your JWT session so even the organizer cannot peek.
            </p>
            <button
              type="button"
              onClick={() => setAuthOpen(true)}
              className="btn-tactile mt-6 min-h-[44px] rounded-xl bg-accent px-6 py-2.5 text-sm font-medium text-white hover:bg-accent-hover"
            >
              Sign in or create account
            </button>
          </div>
        ) : (
          <>
            <section className="border-b border-black/10 pb-6">
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-accent">
                Signed in via{" "}
                {data.user.authProvider === "cognito-google" ||
                data.user.authProvider === "google"
                  ? "Google (AWS Cognito)"
                  : "Username & Password"}{" "}
                · HttpOnly JWT
              </p>
              <h1 className="mt-1 font-serif text-3xl font-medium text-ink sm:text-4xl">
                {data.user.displayName}{" "}
                <span className="font-mono text-lg text-ink-muted">
                  @{data.user.username}
                </span>
              </h1>
            </section>

            {/* Exchanges I Organize */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-ink">
                  Exchanges you organize ({data.organized.length})
                </h2>
                <Link
                  href="/"
                  className="text-xs font-medium text-accent hover:underline"
                >
                  + Create new
                </Link>
              </div>

              {data.organized.length === 0 ? (
                <p className="rounded-xl border border-black/10 bg-white p-5 text-xs text-ink-muted">
                  Exchanges created while signed in appear here automatically.
                </p>
              ) : (
                <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                  {data.organized.map((ex) => (
                    <Link
                      key={ex.id}
                      href={`/e/${ex.organizerCode}`}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-black/15 bg-white p-4 transition-colors hover:border-black/25 hover:bg-surface/70 sm:px-5"
                    >
                      <div>
                        <p className="text-base font-medium text-ink">{ex.title}</p>
                        <p className="mt-0.5 font-mono text-xs text-ink-muted">
                          {ex.joinCode} · {ex.activeCount} active ·{" "}
                          {formatBudget(ex.budgetAmount, ex.currency)} ·{" "}
                          {ex.status === "drawn" ? "DRAW SEALED" : "DRAFT"}
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-accent">
                        Open workspace
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </section>

            {/* Participating Portals */}
            <section className="space-y-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-accent" />
                <h2 className="text-sm font-semibold text-ink">
                  Your private participant portals ({data.participating.length})
                </h2>
              </div>

              {data.participating.length === 0 ? (
                <p className="rounded-xl border border-black/10 bg-white p-5 text-xs text-ink-muted">
                  Open any invite link and click &ldquo;Lock portal to my
                  account&rdquo; so only @{data.user.username} can open it.
                </p>
              ) : (
                <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                  {data.participating.map((item) => (
                    <Link
                      key={item.revealToken}
                      href={`/r/${item.revealToken}`}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-black/15 bg-white p-4 transition-colors hover:border-black/25 hover:bg-surface/70 sm:px-5"
                    >
                      <div>
                        <p className="text-base font-medium text-ink">
                          {item.title}{" "}
                          <span className="text-xs font-normal text-ink-muted">
                            (as {item.participantName})
                          </span>
                        </p>
                        <p className="mt-0.5 inline-flex items-center gap-1.5 font-mono text-xs text-ink-muted">
                          <Lock className="h-3 w-3 text-accent" />
                          Locked to @{data.user?.username} ·{" "}
                          {item.status === "drawn"
                            ? item.hasRevealed
                              ? "Revealed"
                              : "Ready to unwrap"
                            : "Waiting for draw"}
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-accent">
                        Open portal
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </main>

      <AuthModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        onSuccess={() => void loadAccount()}
      />
      <WinterVillageFooter />
    </div>
  );
}
