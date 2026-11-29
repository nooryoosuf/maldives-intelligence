"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, KeyRound, Lock, LogOut, ShieldAlert } from "lucide-react";
import {
  createSupabaseBrowserClient,
  isSupabaseBrowserConfigured,
} from "@/lib/supabase/client";

export default function NewsroomLoginPage() {
  const configured = isSupabaseBrowserConfigured();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mode, setMode] = useState<"signin" | "signup" | "magic">("signin");
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;
    supabase.auth.getUser().then(({ data }) => {
      setUserEmail(data.user?.email ?? null);
    });
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setStatusMessage(
        "Supabase Auth is not configured yet. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local."
      );
      return;
    }

    setLoading(true);
    setStatusMessage(null);
    try {
      if (mode === "magic") {
        const { error } = await supabase.auth.signInWithOtp({ email });
        setStatusMessage(
          error ? error.message : "Magic sign-in link sent to your newsroom email."
        );
      } else if (mode === "signup") {
        const { error } = await supabase.auth.signUp({ email, password });
        setStatusMessage(
          error
            ? error.message
            : "Journalist account created. Check email if confirmation is enabled."
        );
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error) {
          setStatusMessage(error.message);
        } else {
          setUserEmail(data.user?.email ?? null);
          setStatusMessage("Signed in to Maldives Intelligence Newsroom.");
        }
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;
    await supabase.auth.signOut();
    setUserEmail(null);
    setStatusMessage("Signed out.");
  };

  return (
    <div className="mx-auto max-w-md py-10 space-y-5">
      <div className="rounded-lg border border-line bg-surface p-6 space-y-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-blue-200 dark:border-blue-500/50 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300">
            <KeyRound className="h-4 w-4" />
          </div>
          <div>
            <h1 className="text-[17px] font-medium text-ink">
              Newsroom Authentication
            </h1>
            <p className="text-xs text-ink-2">
              Supabase Auth • Row-Level Security Protected
            </p>
          </div>
        </div>

        {!configured && (
          <div className="flex items-start gap-2.5 rounded-lg border border-amber-200 dark:border-amber-700/60 bg-amber-50 dark:bg-amber-950/30 p-3 text-[13px] text-amber-700 dark:text-amber-300">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-300" />
            <div>
              <strong>Local Private Desk Mode Active:</strong>{" "}
              <code className="text-xs">NEXT_PUBLIC_SUPABASE_URL</code>{" "}
              and{" "}
              <code className="text-xs">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>{" "}
              are not set yet. Supply them in <code className="">.env.local</code>{" "}
              to enforce multi-device Supabase Auth login.
            </div>
          </div>
        )}

        {userEmail ? (
          <div className="space-y-3 rounded-lg border border-emerald-200 dark:border-emerald-800/50 bg-emerald-50 dark:bg-emerald-950/30 p-4 text-[13px]">
            <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300 font-medium">
              <CheckCircle2 className="h-4 w-4" />
              Authenticated as {userEmail}
            </div>
            <button
              onClick={() => void handleSignOut()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-raised px-3 py-1.5 text-[13px] text-ink hover:bg-raised"
            >
              <LogOut className="h-3.5 w-3.5" /> Sign Out
            </button>
          </div>
        ) : (
          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3">
            <div className="inline-flex w-full rounded-lg border border-line bg-sunken p-0.5 text-[13px]">
              {(
                [
                  ["signin", "Password Login"],
                  ["magic", "Magic Link"],
                  ["signup", "Register Desk"],
                ] as const
              ).map(([m, label]) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMode(m)}
                  className={`flex-1 rounded-lg py-1 font-medium ${
                    mode === m
                      ? "bg-blue-600 text-white"
                      : "text-ink-2 hover:text-ink"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div>
              <label className="block text-xs text-ink-2 mb-1">
                Journalist Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="journalist@newsroom.mv"
                className="w-full rounded-lg border border-line bg-sunken px-3 py-2 text-[13px] text-ink placeholder:text-ink-3 focus:border-blue-200 dark:border-blue-500 focus:outline-none"
              />
            </div>

            {mode !== "magic" && (
              <div>
                <label className="block text-xs text-ink-2 mb-1">
                  Password
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full rounded-lg border border-line bg-sunken px-3 py-2 text-[13px] text-ink placeholder:text-ink-3 focus:border-blue-200 dark:border-blue-500 focus:outline-none"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-blue-600 py-2 text-[13px] font-medium text-white hover:bg-blue-500 disabled:opacity-50"
            >
              <Lock className="h-3.5 w-3.5" />
              {loading
                ? "Authenticating..."
                : mode === "magic"
                ? "Send Magic Link"
                : mode === "signup"
                ? "Create Journalist Account"
                : "Sign In"}
            </button>
          </form>
        )}

        {statusMessage && (
          <div className="rounded-lg border border-line bg-raised p-3 text-[13px] text-cyan-700 dark:text-cyan-300">
            {statusMessage}
          </div>
        )}
      </div>
    </div>
  );
}
