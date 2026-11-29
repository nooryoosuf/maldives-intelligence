"use client";

import React, { useMemo } from "react";
import {
  BellOff,
  CheckCircle2,
  ExternalLink,
  GitBranch,
  Layers,
  MapPin,
} from "lucide-react";
import { useIntelligence } from "@/context/IntelligenceContext";
import {
  formatMvtDateTime,
  OriginBadge,
  PriorityBadge,
  SourceKindBadge,
  VerificationBadge,
} from "@/components/ui/Badges";

export default function DevelopingStoriesPage() {
  const { loading, stories, openStoryInvestigation } = useIntelligence();

  const developingList = useMemo(() => {
    const multi = stories.filter((s) => s.is_developing || s.source_count >= 2);
    return multi.length > 0 ? multi : stories.slice(0, 8);
  }, [stories]);

  return (
    <div className="space-y-5">
      {/* Masthead */}
      <div className="flex flex-col justify-between gap-2 border-b border-line pb-3 sm:flex-row sm:items-end">
        <div>
          <div className="text-xs text-cyan-700 dark:text-cyan-300">
            Event Deduplication & Corroboration Engine
          </div>
          <h1 className="mt-0.5 text-xl font-medium text-ink">
            Developing Stories
          </h1>
        </div>
        <div className="flex items-center gap-2 text-[13px] text-ink-2">
          <BellOff className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-300" />
          Duplicate Telegram alerts automatically suppressed per cluster
        </div>
      </div>

      {loading ? (
        <div className="py-16 text-center text-[13px] text-ink-2">
          Loading developing story clusters...
        </div>
      ) : developingList.length === 0 ? (
        <div className="rounded-lg border border-line bg-surface p-10 text-center text-[13px] text-ink-2">
          No multi-source story clusters yet. Click &ldquo;Collect Live Feeds&rdquo; to ingest and automatically group related coverage.
        </div>
      ) : (
        <div className="space-y-4">
          {developingList.map((story) => (
            <section
              key={story.id}
              className="rounded-lg border border-line bg-surface p-5"
            >
              {/* Story Header */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <PriorityBadge priority={story.priority} />
                  <VerificationBadge status={story.verification_status} />
                  <OriginBadge origin={story.origin} />
                  <span className="inline-flex items-center gap-1 rounded-lg border border-cyan-200 dark:border-cyan-800/50 bg-cyan-50 dark:bg-cyan-950/30 px-2 py-0.5 text-xs text-cyan-700 dark:text-cyan-300">
                    <Layers className="h-3 w-3" />
                    {story.source_count} Linked Sources ({story.independent_source_count} independent newsrooms)
                  </span>
                </div>

                {story.telegram_notified_priority && (
                  <span className="inline-flex items-center gap-1 text-xs text-emerald-700 dark:text-emerald-300">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Telegram Notified ({story.telegram_notified_priority}) — Dedup Active
                  </span>
                )}
              </div>

              <div className="mt-3">
                <button
                  onClick={() => openStoryInvestigation(story.id)}
                  className="text-left text-[17px] font-medium text-ink hover:text-blue-700 dark:hover:text-blue-300"
                >
                  {story.headline}
                </button>
                <p className="mt-1.5 text-[13px] leading-relaxed text-ink-2">
                  {story.summary}
                </p>
              </div>

              <div className="mt-2.5 flex flex-wrap items-center gap-4 text-xs text-ink-2">
                <span className="inline-flex items-center gap-1 text-ink">
                  <MapPin className="h-3.5 w-3.5 text-cyan-700 dark:text-cyan-300" />
                  {story.location_name || "Maldives"}
                </span>
                <span>Category: {story.category}</span>
                <span>First Report: {formatMvtDateTime(story.first_reported_at)}</span>
                <span>Latest Update: {formatMvtDateTime(story.last_updated_at)}</span>
              </div>

              {/* Chronological Evolution Timeline */}
              <div className="mt-4 rounded-lg border border-line bg-sunken p-4">
                <div className="mb-3 flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-cyan-700 dark:text-cyan-300">
                    <GitBranch className="h-3.5 w-3.5" />
                    Story Evolution Timeline
                  </div>
                  <button
                    onClick={() => openStoryInvestigation(story.id)}
                    className="text-[13px] text-blue-700 dark:text-blue-300 hover:underline"
                  >
                    Compare Full Source Texts →
                  </button>
                </div>

                <ol className="relative ml-2 border-l border-line space-y-3 pl-4">
                  {story.timeline.map((entry, idx) => (
                    <li
                      key={`${entry.timestamp}-${idx}`}
                      className="relative flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <span className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full border border-cyan-400 bg-sunken" />
                      <div className="space-y-0.5 pr-4">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="font-medium text-cyan-700 dark:text-cyan-300">
                            {formatMvtDateTime(entry.timestamp)}
                          </span>
                          <SourceKindBadge kind={entry.source_kind} />
                          <span className="font-medium text-ink">
                            {entry.source_name}
                          </span>
                          {entry.verification_delta && (
                            <VerificationBadge
                              status={entry.verification_delta}
                              compact
                            />
                          )}
                        </div>
                        <p className="text-[13px] text-ink-2">{entry.label}</p>
                      </div>

                      <a
                        href={entry.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="shrink-0 inline-flex items-center gap-1 text-xs text-blue-700 dark:text-blue-300 hover:underline"
                      >
                        Source <ExternalLink className="h-3 w-3" />
                      </a>
                    </li>
                  ))}
                </ol>
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
