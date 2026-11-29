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
      <div className="rounded border border-[#1c273d] bg-[#0d1320] p-6 space-y-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded border border-blue-500/50 bg-blue-950/40 text-blue-400">
            <KeyRound className="h-4 w-4" />
          </div>
          <div>
            <h1 className="text-base font-semibold text-slate-100">
              Newsroom Authentication
            </h1>
            <p className="font-mono text-[11px] text-slate-400">
              Supabase Auth • Row-Level Security Protected
            </p>
          </div>
        </div>

        {!configured && (
          <div className="flex items-start gap-2.5 rounded border border-amber-700/60 bg-amber-950/30 p-3 text-xs text-amber-200">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
            <div>
              <strong>Local Private Desk Mode Active:</strong>{" "}
              <code className="font-mono text-[11px]">NEXT_PUBLIC_SUPABASE_URL</code>{" "}
              and{" "}
              <code className="font-mono text-[11px]">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>{" "}
              are not set yet. Supply them in <code className="font-mono">.env.local</code>{" "}
              to enforce multi-device Supabase Auth login.
            </div>
          </div>
        )}

        {userEmail ? (
          <div className="space-y-3 rounded border border-emerald-800/50 bg-emerald-950/30 p-4 text-xs">
            <div className="flex items-center gap-2 text-emerald-300 font-medium">
              <CheckCircle2 className="h-4 w-4" />
              Authenticated as {userEmail}
            </div>
            <button
              onClick={() => void handleSignOut()}
              className="inline-flex items-center gap-1.5 rounded border border-[#283756] bg-[#121a2b] px-3 py-1.5 text-xs text-slate-200 hover:bg-[#172136]"
            >
              <LogOut className="h-3.5 w-3.5" /> Sign Out
            </button>
          </div>
        ) : (
          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3">
            <div className="inline-flex w-full rounded border border-[#22304d] bg-[#080c14] p-0.5 text-xs">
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
                  className={`flex-1 rounded py-1 font-medium ${
                    mode === m
                      ? "bg-blue-600 text-white"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div>
              <label className="block font-mono text-[10px] uppercase text-slate-400 mb-1">
                Journalist Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="journalist@newsroom.mv"
                className="w-full rounded border border-[#22304d] bg-[#080c14] px-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:border-blue-500 focus:outline-none"
              />
            </div>

            {mode !== "magic" && (
              <div>
                <label className="block font-mono text-[10px] uppercase text-slate-400 mb-1">
                  Password
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full rounded border border-[#22304d] bg-[#080c14] px-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-1.5 rounded bg-blue-600 py-2 text-xs font-medium text-white hover:bg-blue-500 disabled:opacity-50"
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
          <div className="rounded border border-[#243454] bg-[#101829] p-3 text-xs text-cyan-200">
            {statusMessage}
          </div>
        )}
      </div>
    </div>
  );
}
