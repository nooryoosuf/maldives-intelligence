"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  ExternalLink,
  FileSpreadsheet,
  RefreshCw,
  Send,
} from "lucide-react";
import type { Briefing, BriefingItem } from "@/types/intelligence";
import { useIntelligence } from "@/context/IntelligenceContext";
import {
  formatMvtDateTime,
  OriginBadge,
  VerificationBadge,
} from "@/components/ui/Badges";

export default function DailyBriefingsPage() {
  const { briefings, refreshAll, openStoryInvestigation } = useIntelligence();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [generating, setGenerating] = useState<
    "morning" | "evening" | "weekly" | null
  >(null);
  const [tgStatus, setTgStatus] = useState<string | null>(null);

  const activeBriefing: Briefing | null =
    briefings.find((b) => b.id === selectedId) ?? briefings[0] ?? null;

  const handleGenerate = async (type: "morning" | "evening" | "weekly") => {
    setGenerating(type);
    setTgStatus(null);
    try {
      const res = await fetch("/api/briefings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "generate", briefingType: type }),
      });
      const data = await res.json();
      await refreshAll();
      if (data.briefing?.id) {
        setSelectedId(data.briefing.id);
      }
    } finally {
      setGenerating(null);
    }
  };

  const handleDeliverTelegram = async (briefingId: string) => {
    setTgStatus("Dispatching briefing to Telegram subscribers...");
    const res = await fetch("/api/briefings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "send_telegram", briefingId }),
    });
    const data = await res.json();
    if (data.ok) {
      setTgStatus(`Delivered briefing to ${data.sent} Telegram chat(s).`);
      await refreshAll();
    } else {
      setTgStatus(
        data.error || "Set TELEGRAM_BOT_TOKEN & chat_id in Settings to deliver."
      );
    }
  };

  const renderSection = (
    number: number,
    title: string,
    items: BriefingItem[] | undefined
  ) => {
    const safeItems = items ?? [];
    return (
      <div className="rounded border border-[#19243b] bg-[#0a0f1a] p-4 space-y-3">
        <div className="flex items-center justify-between border-b border-[#182236] pb-2">
          <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-cyan-300">
            {number}. {title}
          </h3>
          <span className="font-mono text-[10px] text-slate-500">
            {safeItems.length} {safeItems.length === 1 ? "story" : "stories"}
          </span>
        </div>

        {safeItems.length === 0 ? (
          <p className="text-xs italic text-slate-500">
            No qualifying items recorded in this window.
          </p>
        ) : (
          <ul className="space-y-3">
            {safeItems.map((item, idx) => (
              <li
                key={`${item.story_id}-${idx}`}
                className="space-y-1 border-b border-[#141d30] pb-2.5 last:border-none last:pb-0"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    onClick={() => openStoryInvestigation(item.story_id)}
                    className="text-left text-xs font-semibold text-slate-100 hover:text-blue-300"
                  >
                    {item.headline}
                  </button>
                  <VerificationBadge status={item.verification_status} compact />
                </div>
                <p className="text-xs leading-relaxed text-slate-300">
                  {item.summary}
                </p>
                <div className="flex flex-wrap items-center gap-2 pt-0.5 font-mono text-[10px] text-slate-400">
                  <span>{item.location_name || "Maldives"}</span>
                  <span>•</span>
                  <span>{item.category}</span>
                  <span>•</span>
                  {item.sources.map((src, sIdx) => (
                    <a
                      key={`${src.url}-${sIdx}`}
                      href={src.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-0.5 text-blue-400 hover:underline"
                    >
                      [{src.name}] <ExternalLink className="h-2.5 w-2.5" />
                    </a>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-5">
      {/* Masthead & Briefing Generators */}
      <div className="flex flex-col justify-between gap-3 border-b border-[#1c273d] pb-3 lg:flex-row lg:items-end">
        <div>
          <div className="font-mono text-[11px] uppercase tracking-widest text-cyan-400">
            Scheduled & On-Demand Editorial Digests
          </div>
          <h1 className="mt-0.5 text-xl font-semibold text-slate-100">
            Daily & Weekly Intelligence Briefings
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              ["morning", "Generate Morning Briefing"],
              ["evening", "Generate Evening Briefing"],
              ["weekly", "Generate Weekly Overview"],
            ] as const
          ).map(([kind, label]) => (
            <button
              key={kind}
              onClick={() => void handleGenerate(kind)}
              disabled={generating !== null}
              className="inline-flex items-center gap-1.5 rounded border border-[#263859] bg-[#11192b] px-3 py-1.5 text-xs font-medium text-slate-100 hover:border-blue-500/60 hover:bg-[#16223a] disabled:opacity-50"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 text-cyan-400 ${
                  generating === kind ? "animate-spin" : ""
                }`}
              />
              {generating === kind ? "Compiling..." : label}
            </button>
          ))}
        </div>
      </div>

      {tgStatus && (
        <div className="rounded border border-cyan-800/60 bg-cyan-950/40 px-4 py-2.5 text-xs text-cyan-200">
          {tgStatus}
        </div>
      )}

      {/* Main Split: Archive List + Active Editorial Briefing */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-4">
        {/* Briefing Archive Sidebar */}
        <div className="space-y-2">
          <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Briefing Archive ({briefings.length})
          </div>
          {briefings.map((b) => {
            const isSelected = activeBriefing?.id === b.id;
            return (
              <button
                key={b.id}
                onClick={() => setSelectedId(b.id)}
                className={`block w-full rounded border p-3 text-left transition ${
                  isSelected
                    ? "border-blue-500/70 bg-[#131f36]"
                    : "border-[#1c273d] bg-[#0d1320] hover:bg-[#11192b]"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] uppercase text-cyan-400">
                    {b.briefing_type}
                  </span>
                  <OriginBadge origin={b.origin} />
                </div>
                <div className="mt-1 text-xs font-semibold text-slate-100">
                  {b.title}
                </div>
                <div className="mt-1 font-mono text-[10px] text-slate-500">
                  {formatMvtDateTime(b.created_at)}
                </div>
              </button>
            );
          })}
        </div>

        {/* Active Briefing Document */}
        <div className="xl:col-span-3">
          {!activeBriefing ? (
            <div className="rounded border border-[#1c273d] bg-[#0d1320] p-12 text-center text-xs text-slate-400">
              Click &ldquo;Generate Morning Briefing&rdquo; above to compile a structured intelligence digest.
            </div>
          ) : (
            <article className="rounded border border-[#1c273d] bg-[#0d1320] p-5 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#1c273d] pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <FileSpreadsheet className="h-4 w-4 text-cyan-400" />
                    <span className="font-mono text-xs uppercase tracking-wider text-cyan-300">
                      {activeBriefing.period_label}
                    </span>
                    <OriginBadge origin={activeBriefing.origin} />
                  </div>
                  <h2 className="mt-1 text-lg font-semibold text-slate-100">
                    {activeBriefing.title}
                  </h2>
                </div>

                <div className="flex items-center gap-2">
                  {activeBriefing.delivered_to_telegram && (
                    <span className="inline-flex items-center gap-1 font-mono text-[11px] text-emerald-400">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Sent to Telegram
                    </span>
                  )}
                  <button
                    onClick={() => void handleDeliverTelegram(activeBriefing.id)}
                    className="inline-flex items-center gap-1.5 rounded bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-500"
                  >
                    <Send className="h-3.5 w-3.5" />
                    Send Briefing to Telegram
                  </button>
                </div>
              </div>

              {/* Executive Summary */}
              <div className="rounded border border-[#223252] bg-[#101829] p-4">
                <div className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                  Executive Situation Summary ({activeBriefing.generated_by})
                </div>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-200">
                  {activeBriefing.executive_summary}
                </p>
              </div>

              {/* All 7 Required Briefing Sections */}
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                {renderSection(
                  1,
                  "Top National Stories",
                  activeBriefing.sections.top_national
                )}
                {renderSection(
                  2,
                  "Important International Developments",
                  activeBriefing.sections.international_developments
                )}
                {renderSection(
                  3,
                  "Breaking Incidents",
                  activeBriefing.sections.breaking_incidents
                )}
                {renderSection(
                  4,
                  "Developing Stories",
                  activeBriefing.sections.developing_stories
                )}
                {renderSection(
                  5,
                  "Important Official Announcements",
                  activeBriefing.sections.official_announcements
                )}
                {renderSection(
                  6,
                  "Trending Discussions",
                  activeBriefing.sections.trending_discussions
                )}
              </div>
              {renderSection(
                7,
                "Stories Worth Following",
                activeBriefing.sections.worth_following
              )}
            </article>
          )}
        </div>
      </div>
    </div>
  );
}
