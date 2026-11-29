"use client";

import React, { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Plus,
  RefreshCw,
  Rss,
  Trash2,
} from "lucide-react";
import type { SourceDisplayKind, SourceType, StoryScope } from "@/types/intelligence";
import { useIntelligence } from "@/context/IntelligenceContext";
import { formatRelativeAgo, SourceKindBadge } from "@/components/ui/Badges";

export default function SourcesManagementPage() {
  const { sources, refreshAll, triggerLiveCollection, collecting } = useIntelligence();

  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [feedUrl, setFeedUrl] = useState("");
  const [sourceType, setSourceType] = useState<SourceType>("rss");
  const [displayKind, setDisplayKind] = useState<SourceDisplayKind>("News");
  const [scope, setScope] = useState<StoryScope>("national");
  const [language, setLanguage] = useState<"en" | "dv" | "mixed">("en");
  const [isOfficial, setIsOfficial] = useState(false);
  const [intervalMins, setIntervalMins] = useState(15);
  const [adding, setAdding] = useState(false);
  const [pollingSourceId, setPollingSourceId] = useState<string | null>(null);

  const handleAddSource = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !url.trim()) return;
    setAdding(true);
    try {
      await fetch("/api/sources", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          url: url.trim(),
          feed_url: feedUrl.trim() || null,
          source_type: sourceType,
          display_kind: isOfficial ? "Official" : displayKind,
          scope,
          language,
          is_official: isOfficial,
          fetch_interval_minutes: intervalMins,
          credibility_tier: isOfficial
            ? 1
            : ["x", "reddit", "facebook"].includes(sourceType)
            ? 3
            : 2,
        }),
      });
      setName("");
      setUrl("");
      setFeedUrl("");
      setIsOfficial(false);
      await refreshAll();
    } finally {
      setAdding(false);
    }
  };

  const handlePatchSource = async (id: string, patch: Record<string, unknown>) => {
    await fetch("/api/sources", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, ...patch }),
    });
    await refreshAll();
  };

  const handleDeleteSource = async (id: string) => {
    await fetch(`/api/sources?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    await refreshAll();
  };

  const handlePollSingle = async (id: string) => {
    setPollingSourceId(id);
    try {
      await triggerLiveCollection(id);
    } finally {
      setPollingSourceId(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col justify-between gap-2 border-b border-[#1c273d] pb-3 sm:flex-row sm:items-end">
        <div>
          <div className="font-mono text-[11px] uppercase tracking-widest text-cyan-400">
            Legitimate RSS, Official Portals & Public APIs
          </div>
          <h1 className="mt-0.5 text-xl font-semibold text-slate-100">
            Sources Management
          </h1>
        </div>
        <button
          onClick={() => void triggerLiveCollection()}
          disabled={collecting}
          className="inline-flex items-center gap-1.5 rounded bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-500 disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${collecting ? "animate-spin" : ""}`} />
          Poll All Enabled Sources ({sources.filter((s) => s.enabled).length})
        </button>
      </div>

      {/* Add Source Form */}
      <form
        onSubmit={(e) => void handleAddSource(e)}
        className="rounded border border-[#1c273d] bg-[#0d1320] p-4 space-y-3"
      >
        <div className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider text-slate-200">
          <Plus className="h-3.5 w-3.5 text-blue-400" />
          Add News Publisher, RSS Feed, Official Agency, or Social Stream
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Source Name (e.g. Atoll Times / RaajjeMV)"
            className="rounded border border-[#22304d] bg-[#080c14] px-3 py-1.5 text-xs text-slate-100 placeholder-slate-500 focus:border-blue-500 focus:outline-none"
            required
          />
          <input
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="Website URL (https://...)"
            className="rounded border border-[#22304d] bg-[#080c14] px-3 py-1.5 text-xs text-slate-100 placeholder-slate-500 focus:border-blue-500 focus:outline-none"
            required
          />
          <input
            type="url"
            value={feedUrl}
            onChange={(e) => setFeedUrl(e.target.value)}
            placeholder="RSS / Atom / YouTube XML Feed URL (optional)"
            className="rounded border border-[#22304d] bg-[#080c14] px-3 py-1.5 text-xs text-slate-100 placeholder-slate-500 focus:border-blue-500 focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-2 gap-3 md:grid-cols-6">
          <select
            value={sourceType}
            onChange={(e) => {
              const val = e.target.value as SourceType;
              setSourceType(val);
              if (val === "government" || val === "official_social") {
                setDisplayKind("Official");
                setIsOfficial(true);
              } else if (val === "reddit") setDisplayKind("Reddit");
              else if (val === "x") setDisplayKind("X");
              else if (val === "facebook") setDisplayKind("Facebook");
              else if (val === "youtube") setDisplayKind("YouTube");
              else setDisplayKind("News");
            }}
            className="rounded border border-[#22304d] bg-[#080c14] px-2.5 py-1.5 text-xs text-slate-200"
          >
            <option value="rss">RSS / Atom Feed</option>
            <option value="news_website">News Website</option>
            <option value="government">Government / Official</option>
            <option value="official_social">Official Social Account</option>
            <option value="reddit">Reddit Subreddit</option>
            <option value="x">X / Twitter API</option>
            <option value="youtube">YouTube Channel RSS</option>
            <option value="facebook">Public Page</option>
          </select>

          <select
            value={scope}
            onChange={(e) => setScope(e.target.value as StoryScope)}
            className="rounded border border-[#22304d] bg-[#080c14] px-2.5 py-1.5 text-xs text-slate-200"
          >
            <option value="national">National (Maldives)</option>
            <option value="international">International</option>
          </select>

          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value as "en" | "dv" | "mixed")}
            className="rounded border border-[#22304d] bg-[#080c14] px-2.5 py-1.5 text-xs text-slate-200"
          >
            <option value="en">English</option>
            <option value="dv">Dhivehi (ދިވެހި)</option>
            <option value="mixed">Bilingual</option>
          </select>

          <select
            value={intervalMins}
            onChange={(e) => setIntervalMins(Number(e.target.value))}
            className="rounded border border-[#22304d] bg-[#080c14] px-2.5 py-1.5 text-xs text-slate-200"
          >
            <option value={5}>Every 5 min</option>
            <option value={15}>Every 15 min</option>
            <option value={30}>Every 30 min</option>
            <option value={60}>Every 60 min</option>
          </select>

          <label className="flex items-center gap-2 rounded border border-[#22304d] bg-[#080c14] px-2.5 py-1.5 text-xs text-slate-200">
            <input
              type="checkbox"
              checked={isOfficial}
              onChange={(e) => setIsOfficial(e.target.checked)}
              className="accent-emerald-500"
            />
            Official Source
          </label>

          <button
            type="submit"
            disabled={adding}
            className="rounded bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-500 disabled:opacity-50"
          >
            {adding ? "Saving..." : "Add Source"}
          </button>
        </div>
      </form>

      {/* Sources Table */}
      <div className="overflow-x-auto rounded border border-[#1c273d] bg-[#0d1320]">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[#1c273d] bg-[#0a0f1a] font-mono text-[10px] uppercase tracking-wider text-slate-400">
            <tr>
              <th className="px-4 py-3">Source & Feed</th>
              <th className="px-3 py-3">Type & Scope</th>
              <th className="px-3 py-3">Interval</th>
              <th className="px-3 py-3">Health & Last Fetch</th>
              <th className="px-3 py-3 text-right">Contributed</th>
              <th className="px-4 py-3 text-right">Controls</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#162033]">
            {sources.map((src) => (
              <tr key={src.id} className="hover:bg-[#11192b]">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <Rss
                      className={`h-3.5 w-3.5 shrink-0 ${
                        src.enabled ? "text-cyan-400" : "text-slate-600"
                      }`}
                    />
                    <div>
                      <div className="font-semibold text-slate-100">{src.name}</div>
                      <div className="flex items-center gap-2 font-mono text-[10px] text-slate-500">
                        <a
                          href={src.feed_url || src.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 hover:text-blue-400"
                        >
                          {(src.feed_url || src.url).slice(0, 46)}
                          <ExternalLink className="h-2.5 w-2.5" />
                        </a>
                      </div>
                    </div>
                  </div>
                </td>

                <td className="px-3 py-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <SourceKindBadge kind={src.display_kind} />
                    <span className="font-mono text-[10px] uppercase text-slate-400">
                      {src.scope} • {src.language}
                    </span>
                  </div>
                </td>

                <td className="px-3 py-3">
                  <select
                    value={src.fetch_interval_minutes}
                    onChange={(e) =>
                      void handlePatchSource(src.id, {
                        fetch_interval_minutes: Number(e.target.value),
                      })
                    }
                    className="rounded border border-[#22304d] bg-[#080c14] px-2 py-1 font-mono text-[11px] text-slate-200"
                  >
                    <option value={5}>5m</option>
                    <option value={15}>15m</option>
                    <option value={20}>20m</option>
                    <option value={30}>30m</option>
                    <option value={60}>60m</option>
                  </select>
                </td>

                <td className="px-3 py-3">
                  <div className="flex items-center gap-1.5">
                    {src.health_status === "healthy" ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                    ) : src.health_status === "error" ? (
                      <AlertCircle className="h-3.5 w-3.5 text-rose-400" />
                    ) : (
                      <span className="h-2 w-2 rounded-full bg-slate-500" />
                    )}
                    <span className="font-mono text-[11px] text-slate-300">
                      {src.last_success_at
                        ? `OK ${formatRelativeAgo(src.last_success_at)}`
                        : src.health_status}
                    </span>
                  </div>
                  {src.last_error && (
                    <div className="mt-0.5 max-w-xs truncate font-mono text-[10px] text-amber-400">
                      {src.last_error}
                    </div>
                  )}
                </td>

                <td className="px-3 py-3 text-right font-mono text-xs text-slate-200">
                  {src.stories_contributed}
                </td>

                <td className="px-4 py-3">
                  <div className="flex items-center justify-end gap-1.5">
                    <button
                      onClick={() => void handlePollSingle(src.id)}
                      disabled={pollingSourceId === src.id || collecting}
                      className="inline-flex items-center gap-1 rounded border border-[#263859] bg-[#121b2e] px-2 py-1 font-mono text-[10px] text-cyan-300 hover:border-cyan-500/50 disabled:opacity-50"
                    >
                      <RefreshCw
                        className={`h-2.5 w-2.5 ${
                          pollingSourceId === src.id ? "animate-spin" : ""
                        }`}
                      />
                      Fetch
                    </button>

                    <button
                      onClick={() =>
                        void handlePatchSource(src.id, { enabled: !src.enabled })
                      }
                      className={`rounded border px-2 py-1 font-mono text-[10px] uppercase ${
                        src.enabled
                          ? "border-emerald-700/60 bg-emerald-950/40 text-emerald-300"
                          : "border-slate-700 bg-slate-900 text-slate-400"
                      }`}
                    >
                      {src.enabled ? "Enabled" : "Disabled"}
                    </button>

                    <button
                      onClick={() => void handleDeleteSource(src.id)}
                      className="rounded p-1 text-slate-500 hover:text-rose-400"
                      title="Remove source"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
