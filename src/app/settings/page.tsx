"use client";

import React, { useEffect, useState } from "react";
import {
  AlertCircle,
  Bot,
  CheckCircle2,
  Cpu,
  Database,
  MessageSquare,
  Send,
  Sliders,
  Trash2,
  Webhook,
} from "lucide-react";
import type { StoryCategory, SystemConnectionStatus } from "@/types/intelligence";
import { useIntelligence } from "@/context/IntelligenceContext";

const ALL_CATEGORIES: StoryCategory[] = [
  "Politics",
  "Incidents",
  "Economy",
  "Tourism",
  "Environment",
  "Aviation & Transport",
  "Police & Safety",
  "Health",
  "Education",
  "Fisheries",
  "Infrastructure",
  "International Relations",
  "Regional Security",
  "General News",
];

const QUICK_BOT_TESTS = [
  "/start",
  "/today",
  "/breaking",
  "/maldives",
  "/world",
  "/incidents",
  "/saved",
  "/search Thinadhoo",
  "What is happening in Addu?",
  "Have there been any reported marine incidents?",
  "What are the latest developments in Parliament?",
  "Show me international news affecting Maldives.",
];

export default function SettingsAndTelegramPage() {
  const { preferences, subscribers, refreshAll } = useIntelligence();

  const [liveStatus, setLiveStatus] = useState<SystemConnectionStatus | null>(null);
  const [botInput, setBotInput] = useState("/today");
  const [botMessages, setBotMessages] = useState<
    Array<{ role: "user" | "bot"; html: string; time: string }>
  >([
    {
      role: "bot",
      html: "🇲🇻 <b>Maldives Intelligence Bot Engine Ready.</b> Test any slash command (/today, /breaking, /maldives, /incidents) or ask a natural-language question below.",
      time: "Ready",
    },
  ]);
  const [simulating, setSimulating] = useState(false);

  // Notification Prefs state
  const [enabled, setEnabled] = useState(true);
  const [criticalImm, setCriticalImm] = useState(true);
  const [importantImm, setImportantImm] = useState(true);
  const [generalBrief, setGeneralBrief] = useState(true);
  const [suppressDup, setSuppressDup] = useState(true);
  const [selectedCats, setSelectedCats] = useState<StoryCategory[]>(ALL_CATEGORIES);
  const [savingPrefs, setSavingPrefs] = useState(false);

  // Webhook & Live Test Chat ID
  const [webhookUrl, setWebhookUrl] = useState("");
  const [testChatId, setTestChatId] = useState("");
  const [actionBanner, setActionBanner] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/system", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.status) setLiveStatus(d.status);
      });
  }, []);

  useEffect(() => {
    if (!preferences) return;
    setEnabled(preferences.enabled);
    setCriticalImm(preferences.critical_immediate);
    setImportantImm(preferences.important_immediate);
    setGeneralBrief(preferences.general_in_briefings);
    setSuppressDup(preferences.suppress_duplicate_developing);
    setSelectedCats(preferences.categories);
  }, [preferences]);

  const runBotQuery = async (queryText: string) => {
    if (!queryText.trim()) return;
    const nowLabel = new Date().toLocaleTimeString("en-GB", {
      timeZone: "Indian/Maldives",
      hour: "2-digit",
      minute: "2-digit",
    });
    setBotMessages((prev) => [
      ...prev,
      { role: "user", html: queryText, time: nowLabel },
    ]);
    setSimulating(true);
    try {
      const res = await fetch("/api/telegram/console", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "simulate", text: queryText }),
      });
      const data = await res.json();
      setBotMessages((prev) => [
        ...prev,
        {
          role: "bot",
          html: data.replyHtml || "No response.",
          time: nowLabel,
        },
      ]);
    } finally {
      setSimulating(false);
    }
  };

  const handleSavePrefs = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPrefs(true);
    try {
      await fetch("/api/telegram/console", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "save_preferences",
          preferences: {
            enabled,
            critical_immediate: criticalImm,
            important_immediate: importantImm,
            general_in_briefings: generalBrief,
            suppress_duplicate_developing: suppressDup,
            categories: selectedCats,
          },
        }),
      });
      setActionBanner("Saved Telegram notification thresholds and category rules.");
      await refreshAll();
    } finally {
      setSavingPrefs(false);
    }
  };

  const handleRegisterWebhook = async () => {
    const res = await fetch("/api/telegram/console", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "register_webhook", webhookUrl }),
    });
    const data = await res.json();
    setActionBanner(
      data.ok
        ? "Telegram webhook registered successfully!"
        : `Webhook registration: ${data.error || data.description}`
    );
  };

  const handleSendRealTelegramTest = async () => {
    const res = await fetch("/api/telegram/console", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "send_test", chatId: testChatId }),
    });
    const data = await res.json();
    setActionBanner(
      data.ok
        ? "Dispatched live /today briefing to Telegram chat!"
        : `Telegram send failed: ${data.error}`
    );
  };

  const handleClearDemo = async () => {
    const res = await fetch("/api/system", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "clear_demo" }),
    });
    const data = await res.json();
    if (data.ok) {
      setActionBanner(
        "Cleared baseline DEMO records. Dashboard now shows strictly live-collected items."
      );
      await refreshAll();
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-2 border-b border-line pb-3 sm:flex-row sm:items-end">
        <div>
          <div className="text-xs text-cyan-700 dark:text-cyan-300">
            Transparent Integration Diagnostics & Bot Operations
          </div>
          <h1 className="mt-0.5 text-xl font-medium text-ink">
            Telegram Bot Console & System Connections
          </h1>
        </div>

        <button
          onClick={() => void handleClearDemo()}
          className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 dark:border-amber-700/60 bg-amber-50 dark:bg-amber-950/30 px-3 py-1.5 text-[13px] font-medium text-amber-700 dark:text-amber-300 hover:bg-amber-900/40"
        >
          <Trash2 className="h-3.5 w-3.5" />
          Purge Baseline Demo Seed Data
        </button>
      </div>

      {actionBanner && (
        <div className="rounded-lg border border-cyan-200 dark:border-cyan-800/60 bg-cyan-50 dark:bg-cyan-950/40 px-4 py-2.5 text-[13px] text-cyan-700 dark:text-cyan-300">
          {actionBanner}
        </div>
      )}

      {/* Honest API Connection Status Matrix */}
      <section className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
        {[
          {
            title: "Database & Auth (Supabase)",
            connected: liveStatus?.supabase.connected ?? false,
            badge:
              liveStatus?.supabase.mode === "supabase_postgres"
                ? "SUPABASE POSTGRES"
                : "LOCAL PERSISTENT FALLBACK",
            detail:
              liveStatus?.supabase.detail ||
              "Checking NEXT_PUBLIC_SUPABASE_URL & keys...",
            envHint: "NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY",
            Icon: Database,
          },
          {
            title: "AI Intelligence Engine (OpenAI)",
            connected: liveStatus?.openai.connected ?? false,
            badge:
              liveStatus?.openai.mode === "openai_api"
                ? `OPENAI (${liveStatus.openai.model})`
                : "DETERMINISTIC NLP FALLBACK",
            detail:
              liveStatus?.openai.detail ||
              "Checking OPENAI_API_KEY configuration...",
            envHint: "OPENAI_API_KEY, OPENAI_MODEL",
            Icon: Cpu,
          },
          {
            title: "Telegram Bot API",
            connected: liveStatus?.telegram.connected ?? false,
            badge: liveStatus?.telegram.connected
              ? `@${liveStatus.telegram.bot_username || "CONNECTED"}`
              : "TOKEN UNCONFIGURED",
            detail:
              liveStatus?.telegram.detail ||
              "Set TELEGRAM_BOT_TOKEN in .env.local to connect live bot",
            envHint: "TELEGRAM_BOT_TOKEN, TELEGRAM_DEFAULT_CHAT_ID, TELEGRAM_WEBHOOK_SECRET",
            Icon: Bot,
          },
          {
            title: "Live RSS & Atom Collector",
            connected: true,
            badge: "OPERATIONAL",
            detail:
              liveStatus?.rss_collector.detail ||
              "Real HTTP XML/Atom feed ingestion active",
            envHint: "Built-in HTTP + XML parser with exponential backoff",
            Icon: CheckCircle2,
          },
          {
            title: "Social Platform Connectors",
            connected: liveStatus?.social_apis.x_api_configured ?? false,
            badge: liveStatus?.social_apis.x_api_configured
              ? "REDDIT + X API"
              : "REDDIT ACTIVE / X UNCONFIGURED",
            detail:
              liveStatus?.social_apis.detail ||
              "Reddit r/maldives active; X requires X_BEARER_TOKEN",
            envHint: "X_BEARER_TOKEN, REDDIT_USER_AGENT",
            Icon: MessageSquare,
          },
          {
            title: "Cloudflare Worker Background Cron",
            connected: liveStatus?.cloudflare_worker.cron_secret_configured ?? false,
            badge: liveStatus?.cloudflare_worker.cron_secret_configured
              ? "CRON SECRET SET"
              : "WORKER READY (SET CRON_SECRET)",
            detail:
              liveStatus?.cloudflare_worker.detail ||
              "Configured in workers/collector/cloudflare.config.ts",
            envHint: "CRON_SECRET (schedules: */15 * * * *, 0 2,14 * * *)",
            Icon: Webhook,
          },
        ].map((card) => {
          const Icon = card.Icon;
          return (
            <div
              key={card.title}
              className="rounded-lg border border-line bg-surface p-4 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-[13px] font-medium text-ink">
                  <Icon
                    className={`h-4 w-4 ${
                      card.connected ? "text-emerald-700 dark:text-emerald-300" : "text-amber-700 dark:text-amber-300"
                    }`}
                  />
                  {card.title}
                </div>
                <span
                  className={`rounded-lg border px-1.5 py-0.5 text-xs ${
                    card.connected
                      ? "border-emerald-200 dark:border-emerald-700/60 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300"
                      : "border-amber-200 dark:border-amber-700/60 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300"
                  }`}
                >
                  {card.badge}
                </span>
              </div>
              <p className="text-[13px] leading-relaxed text-ink-2">{card.detail}</p>
              <div className="text-xs text-ink-3">
                Env: {card.envHint}
              </div>
            </div>
          );
        })}
      </section>

      {/* Two-Column Split: Interactive Telegram Bot Console + Notification Thresholds */}
      <section className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        {/* Interactive Telegram Bot Command & NL Q&A Console */}
        <div className="flex flex-col rounded-lg border border-line bg-surface">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <div className="flex items-center gap-2">
              <Bot className="h-4 w-4 text-cyan-700 dark:text-cyan-300" />
              <h2 className="text-[13px] font-medium text-ink">
                Telegram Bot Command & Natural-Language Q&A Console
              </h2>
            </div>
            <span className="text-xs text-ink-2">
              {subscribers.length} active subscriber(s)
            </span>
          </div>

          {/* Quick Command & Question Chips */}
          <div className="flex flex-wrap gap-1.5 border-b border-line bg-sunken p-3">
            {QUICK_BOT_TESTS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => {
                  setBotInput(q);
                  void runBotQuery(q);
                }}
                className="rounded-lg border border-line bg-raised px-2 py-1 text-xs text-cyan-700 dark:text-cyan-300 hover:border-cyan-200 dark:border-cyan-500/60"
              >
                {q}
              </button>
            ))}
          </div>

          {/* Chat Transcript */}
          <div className="h-80 overflow-y-auto p-4 space-y-3 bg-sunken">
            {botMessages.map((msg, i) => (
              <div
                key={i}
                className={`flex flex-col ${
                  msg.role === "user" ? "items-end" : "items-start"
                }`}
              >
                <div
                  className={`max-w-[90%] rounded-lg border px-3.5 py-2.5 text-[13px] leading-relaxed ${
                    msg.role === "user"
                      ? "border-blue-200 dark:border-blue-600/50 bg-blue-50 dark:bg-blue-950/40 text-blue-100"
                      : "border-line bg-surface text-ink"
                  }`}
                >
                  <div
                    className="whitespace-pre-line [&_a]:text-cyan-700 dark:text-cyan-300 [&_a]:underline [&_b]:text-white"
                    dangerouslySetInnerHTML={{ __html: msg.html }}
                  />
                </div>
                <span className="mt-0.5 text-xs text-ink-3">
                  {msg.role === "user" ? "Journalist" : "Maldives Intel Bot"} •{" "}
                  {msg.time}
                </span>
              </div>
            ))}
          </div>

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void runBotQuery(botInput);
              setBotInput("");
            }}
            className="flex gap-2 border-t border-line p-3"
          >
            <input
              type="text"
              value={botInput}
              onChange={(e) => setBotInput(e.target.value)}
              placeholder='Type /today, /incidents, or "What is happening in Addu?"'
              className="flex-1 rounded-lg border border-line bg-sunken px-3 py-1.5 text-[13px] text-ink placeholder:text-ink-3 focus:border-blue-200 dark:border-blue-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={simulating}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-1.5 text-[13px] font-medium text-white hover:bg-blue-500 disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" />
              {simulating ? "Running..." : "Send"}
            </button>
          </form>

          {/* Live Webhook & Direct Telegram Dispatch */}
          <div className="border-t border-line bg-surface p-3.5 space-y-2.5 text-[13px]">
            <div className="text-xs text-ink-2">
              Live Telegram Bot API Delivery & Webhook Setup
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                value={testChatId}
                onChange={(e) => setTestChatId(e.target.value)}
                placeholder="Target Telegram chat_id (optional if TELEGRAM_DEFAULT_CHAT_ID set)"
                className="flex-1 rounded-lg border border-line bg-sunken px-2.5 py-1.5 text-[13px] text-ink"
              />
              <button
                type="button"
                onClick={() => void handleSendRealTelegramTest()}
                className="rounded-lg border border-cyan-200 dark:border-cyan-700/60 bg-cyan-50 dark:bg-cyan-950/40 px-3 py-1.5 text-[13px] text-cyan-700 dark:text-cyan-300 hover:bg-cyan-900/50"
              >
                Send Live Test via Bot API
              </button>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                type="url"
                value={webhookUrl}
                onChange={(e) => setWebhookUrl(e.target.value)}
                placeholder="Public HTTPS App Base URL (e.g. https://intel.yourdomain.mv)"
                className="flex-1 rounded-lg border border-line bg-sunken px-2.5 py-1.5 text-[13px] text-ink"
              />
              <button
                type="button"
                onClick={() => void handleRegisterWebhook()}
                className="rounded-lg border border-line bg-raised px-3 py-1.5 text-[13px] text-ink hover:bg-raised"
              >
                Register Webhook
              </button>
            </div>
          </div>
        </div>

        {/* Notification Priorities & Category Thresholds */}
        <form
          onSubmit={(e) => void handleSavePrefs(e)}
          className="rounded-lg border border-line bg-surface p-4 space-y-4"
        >
          <div className="flex items-center gap-2 border-b border-line pb-3">
            <Sliders className="h-4 w-4 text-blue-700 dark:text-blue-300" />
            <h2 className="text-[13px] font-medium text-ink">
              Telegram Notification Priority & Threshold Rules
            </h2>
          </div>

          <div className="space-y-2.5 text-[13px]">
            <label className="flex items-center justify-between rounded-lg border border-line bg-surface p-3">
              <div>
                <div className="font-medium text-ink">
                  Master Telegram Alert Dispatch
                </div>
                <div className="text-xs text-ink-2">
                  Enable automated push delivery to subscribed Telegram chats
                </div>
              </div>
              <input
                type="checkbox"
                checked={enabled}
                onChange={(e) => setEnabled(e.target.checked)}
                className="h-4 w-4 accent-blue-500"
              />
            </label>

            <label className="flex items-center justify-between rounded-lg border border-line bg-surface p-3">
              <div>
                <div className="font-medium text-orange-700 dark:text-orange-300">
                  CRITICAL Priority — Immediate Notification
                </div>
                <div className="text-xs text-ink-2">
                  Fires, marine rescues, weather emergencies, major breaking alerts
                </div>
              </div>
              <input
                type="checkbox"
                checked={criticalImm}
                onChange={(e) => setCriticalImm(e.target.checked)}
                className="h-4 w-4 accent-orange-500"
              />
            </label>

            <label className="flex items-center justify-between rounded-lg border border-line bg-surface p-3">
              <div>
                <div className="font-medium text-blue-700 dark:text-blue-300">
                  IMPORTANT Priority — Immediate Developments & Official Statements
                </div>
                <div className="text-xs text-ink-2">
                  Cabinet/Majlis actions, MMA fiscal policy, official advisories
                </div>
              </div>
              <input
                type="checkbox"
                checked={importantImm}
                onChange={(e) => setImportantImm(e.target.checked)}
                className="h-4 w-4 accent-blue-500"
              />
            </label>

            <label className="flex items-center justify-between rounded-lg border border-line bg-surface p-3">
              <div>
                <div className="font-medium text-ink">
                  GENERAL Priority — Include in Scheduled Briefings Only
                </div>
                <div className="text-xs text-ink-2">
                  Hold routine coverage for Morning (07:00 MVT) & Evening (19:00 MVT) digests
                </div>
              </div>
              <input
                type="checkbox"
                checked={generalBrief}
                onChange={(e) => setGeneralBrief(e.target.checked)}
                className="h-4 w-4 accent-cyan-500"
              />
            </label>

            <label className="flex items-center justify-between rounded-lg border border-line bg-surface p-3">
              <div>
                <div className="font-medium text-emerald-700 dark:text-emerald-300">
                  Suppress Duplicate Developing Story Notifications
                </div>
                <div className="text-xs text-ink-2">
                  Only re-alert an active story cluster if priority escalates or official confirmation arrives
                </div>
              </div>
              <input
                type="checkbox"
                checked={suppressDup}
                onChange={(e) => setSuppressDup(e.target.checked)}
                className="h-4 w-4 accent-emerald-500"
              />
            </label>
          </div>

          {/* Subscribed Categories */}
          <div className="space-y-2 pt-1">
            <div className="text-xs text-ink-2">
              Subscribed Alert Categories
            </div>
            <div className="flex flex-wrap gap-1.5">
              {ALL_CATEGORIES.map((cat) => {
                const active = selectedCats.includes(cat);
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() =>
                      setSelectedCats((prev) =>
                        active ? prev.filter((c) => c !== cat) : [...prev, cat]
                      )
                    }
                    className={`rounded-lg border px-2.5 py-1 text-[13px] transition ${
                      active
                        ? "border-blue-200 dark:border-blue-500/70 bg-accent/10 text-blue-700 dark:text-blue-300"
                        : "border-line bg-sunken text-ink-2"
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-line pt-3">
            <span className="inline-flex items-center gap-1 text-xs text-ink-2">
              <AlertCircle className="h-3.5 w-3.5 text-ink-3" />
              All API keys remain strictly server-side
            </span>
            <button
              type="submit"
              disabled={savingPrefs}
              className="rounded-lg bg-blue-600 px-4 py-1.5 text-[13px] font-medium text-white hover:bg-blue-500 disabled:opacity-50"
            >
              {savingPrefs ? "Saving..." : "Save Notification Rules"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
