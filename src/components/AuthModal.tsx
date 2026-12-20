"use client";

import React, { useEffect, useState } from "react";
import { KeyRound, LogIn, UserPlus } from "lucide-react";
import { Modal } from "./ui/Modal";
import { PasswordInput } from "./ui/PasswordInput";
import { SegmentedPillTabs } from "./ui/TapPillNav";

export interface AuthUserSummary {
  userId?: string;
  id?: string;
  username: string;
  displayName: string;
  authProvider: "password" | "cognito-google" | "google";
}

export function AuthModal({
  open,
  onClose,
  onSuccess,
  initialMode = "login",
  subtitle,
}: {
  open: boolean;
  onClose: () => void;
  onSuccess?: (user: AuthUserSummary) => void;
  initialMode?: "login" | "register";
  subtitle?: string;
}) {
  const [mode, setMode] = useState<"login" | "register">(initialMode);
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cognitoReady, setCognitoReady] = useState<boolean | null>(null);
  const [cognitoHint, setCognitoHint] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setMode(initialMode);
    setError(null);
    setCognitoHint(null);
    fetch("/api/auth/providers", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) setCognitoReady(Boolean(d.cognitoGoogleConfigured));
      })
      .catch(() => setCognitoReady(false));
  }, [open, initialMode]);

  async function handlePasswordAuth(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const endpoint =
        mode === "register" ? "/api/auth/register" : "/api/auth/login";
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username,
          password,
          ...(mode === "register" ? { displayName } : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Authentication failed.");
        setBusy(false);
        return;
      }
      setBusy(false);
      onSuccess?.(data.user);
      onClose();
    } catch {
      setError("Network error — please try again.");
      setBusy(false);
    }
  }

  function handleCognitoGoogleSignIn() {
    setError(null);
    setCognitoHint(null);
    if (!cognitoReady) return;

    const returnTo =
      typeof window !== "undefined"
        ? window.location.pathname + window.location.search
        : "/account";
    window.location.href = `/api/auth/cognito/google?returnTo=${encodeURIComponent(
      returnTo
    )}`;
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={mode === "login" ? "Sign in to your account" : "Create your account"}
      subtitle={
        subtitle ||
        "Pick a simple username & password — no email required."
      }
    >
      <div className="space-y-4">
        <SegmentedPillTabs<"login" | "register">
          items={[
            {
              id: "login",
              label: "Sign In",
              icon: <LogIn className="h-3.5 w-3.5" />,
            },
            {
              id: "register",
              label: "Create Account",
              icon: <UserPlus className="h-3.5 w-3.5" />,
            },
          ]}
          activeId={mode}
          onChange={(next) => {
            setMode(next);
            setError(null);
            setCognitoHint(null);
          }}
          className="w-full justify-between"
        />

        <form onSubmit={handlePasswordAuth} className="space-y-3">
          <div>
            <label className="block font-mono text-xs uppercase tracking-wider text-ink-muted">
              Username (no email needed)
            </label>
            <input
              type="text"
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="e.g. aarav_dev"
              className="mt-1 w-full rounded-xl border border-black/15 bg-surface px-3.5 py-2.5 text-sm text-ink outline-none focus:border-accent focus:bg-white"
            />
          </div>

          {mode === "register" && (
            <div>
              <label className="block font-mono text-xs uppercase tracking-wider text-ink-muted">
                Display Name (optional)
              </label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="e.g. Aarav"
                className="mt-1 w-full rounded-xl border border-black/15 bg-surface px-3.5 py-2.5 text-sm text-ink outline-none focus:border-accent focus:bg-white"
              />
            </div>
          )}

          <div>
            <label className="block font-mono text-xs uppercase tracking-wider text-ink-muted">
              Password
            </label>
            <PasswordInput
              autoComplete={
                mode === "register" ? "new-password" : "current-password"
              }
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="6+ characters"
              toggleLabel="password"
              wrapperClassName="mt-1"
              className="w-full rounded-xl border border-black/15 bg-surface px-3.5 py-2.5 text-sm text-ink outline-none focus:border-accent focus:bg-white dark:border-white/15 dark:focus:bg-[#151a40]"
            />
          </div>

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-danger">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={busy}
            className="btn-tactile inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-accent-hover disabled:opacity-50"
          >
            <KeyRound className="h-4 w-4" />
            {busy
              ? "Working…"
              : mode === "login"
                ? "Sign in with username"
                : "Create account"}
          </button>
        </form>

        {cognitoReady && (
          <>
            <div className="flex items-center gap-3 py-1">
              <span className="h-px flex-1 bg-black/10" />
              <span className="font-mono text-xs uppercase tracking-widest text-ink-subtle">
                or
              </span>
              <span className="h-px flex-1 bg-black/10" />
            </div>

            <button
              type="button"
              disabled={busy}
              onClick={handleCognitoGoogleSignIn}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2.5 rounded-xl border border-black/15 bg-white px-4 py-2.5 text-sm font-medium text-ink transition-colors hover:bg-surface-subtle disabled:opacity-50"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
                <path
                  fill="#EA4335"
                  d="M12 10.2v3.9h5.5c-.2 1.2-1.4 3.6-5.5 3.6-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.9 1.5l2.7-2.6C16.9 3 14.7 2 12 2 6.5 2 2 6.5 2 12s4.5 10 10 10c5.8 0 9.6-4.1 9.6-9.8 0-.7-.1-1.2-.2-2H12z"
                />
              </svg>
              Continue with Google
            </button>
          </>
        )}

        {cognitoHint && (
          <div className="rounded-xl border border-amber-200 bg-amber-50/80 px-3.5 py-2.5 text-xs leading-relaxed text-amber-950">
            {cognitoHint}
          </div>
        )}
      </div>
    </Modal>
  );
}
