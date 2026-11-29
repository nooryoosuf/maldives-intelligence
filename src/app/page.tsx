"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import {
  Activity,
  AlertOctagon,
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  ExternalLink,
  GitBranch,
  MapPin,
  Radar,
  Radio,
  Rss,
  ShieldCheck,
} from "lucide-react";
import { useIntelligence } from "@/context/IntelligenceContext";
import {
  formatMvtShort,
  formatRelativeAgo,
  OriginBadge,
  PriorityBadge,
  SourceKindBadge,
  VerificationBadge,
} from "@/components/ui/Badges";

export default function OverviewDashboardPage() {
  const {
    loading,
    stories,
    articles,
    sources,
    topics,
    logs,
    openStoryInvestigation,
    triggerLiveCollection,
    collecting,
  } = useIntelligence();

  // Compute KPI metrics
  const metrics = useMemo(() => {
    const startOfDayMs = Date.now() - 24 * 3600_000;
    const todayStories = stories.filter(
      (s) => new Date(s.last_updated_at).getTime() >= startOfDayMs
    );
    return {
      totalToday: todayStories.length || stories.length,
      breaking: stories.filter((s) => s.is_breaking || s.priority === "CRITICAL").length,
      developing: stories.filter((s) => s.is_developing || s.source_count >= 2).length,
      unverified: stories.filter((s) => s.verification_status === "unverified").length,
      confirmed: stories.filter(
        (s) => s.verification_status === "officially_confirmed"
      ).length,
      liveCollected: stories.filter((s) => s.origin === "live").length,
    };
  }, [stories]);

  // 24-hour Intraday News Activity Timeline (bucketed in 2-hour MVT slots)
  const intradaySlots = useMemo(() => {
    const buckets = Array.from({ length: 12 }, (_, idx) => ({
      label: `${String(idx * 2).padStart(2, "0")}:00`,
      general: 0,
      incident: 0,
    }));

    for (const art of articles) {
      const hourStr = new Date(art.published_at).toLocaleString("en-US", {
        timeZone: "Indian/Maldives",
        hour: "numeric",
        hour12: false,
      });
      const hour = Number(hourStr) % 24;
      const slotIdx = Math.min(11, Math.max(0, Math.floor(hour / 2)));
      if (art.content_kind === "incident" || art.category === "Incidents") {
        buckets[slotIdx].incident += 1;
      } else {
        buckets[slotIdx].general += 1;
      }
    }
    const maxCount = Math.max(
      1,
      ...buckets.map((b) => b.general + b.incident)
    );
    return { buckets, maxCount };
  }, [articles]);

  // Most Active Locations
  const activeLocations = useMemo(() => {
    const counts = new Map<
      string,
      { name: string; atoll: string | null; count: number; incidents: number }
    >();
    for (const s of stories) {
      const key = s.location_name || "Maldives (National)";
      const prev = counts.get(key) || {
        name: key,
        atoll: s.atoll_name,
        count: 0,
        incidents: 0,
      };
      prev.count += 1;
      if (s.content_kind === "incident" || s.category === "Incidents") {
        prev.incidents += 1;
      }
      counts.set(key, prev);
    }
    return Array.from(counts.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 7);
  }, [stories]);

  // Trending Topics / Categories
  const trendingCategories = useMemo(() => {
    const catMap = new Map<string, number>();
    for (const s of stories) {
      catMap.set(s.category, (catMap.get(s.category) ?? 0) + 1);
    }
    return Array.from(catMap.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 7);
  }, [stories]);

  const breakingAndDeveloping = useMemo(
    () =>
      stories
        .filter((s) => s.is_breaking || s.is_developing || s.priority === "CRITICAL")
        .slice(0, 5),
    [stories]
  );

  if (loading) {
    return (
      <div className="flex h-72 items-center justify-center font-mono text-xs text-slate-400">
        Initializing Maldives Intelligence Command Center...
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Top Masthead & Live Collection Prompt */}
      <div className="flex flex-col justify-between gap-3 border-b border-[#1c273d] pb-4 sm:flex-row sm:items-end">
        <div>
          <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-widest text-cyan-400">
            <span>Command Desk</span>
            <span className="text-slate-600">/</span>
            <span>Maldives & Indian Ocean Situation Room</span>
          </div>
          <h1 className="mt-1 text-xl font-semibold tracking-tight text-slate-100">
            Newsroom Intelligence Overview
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          {metrics.liveCollected === 0 && (
            <button
              onClick={() => void triggerLiveCollection()}
              disabled={collecting}
              className="inline-flex items-center gap-1.5 rounded border border-cyan-600/60 bg-cyan-950/50 px-3 py-1.5 font-mono text-[11px] text-cyan-200 hover:bg-cyan-900/50"
            >
              <Rss className="h-3.5 w-3.5 text-cyan-400" />
              {collecting
                ? "Fetching Live RSS Feeds..."
                : "No Live Feeds Collected Yet — Click to Fetch Real News"}
            </button>
          )}
          <Link
            href="/briefings"
            className="inline-flex items-center gap-1 rounded border border-[#243454] bg-[#0e1525] px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-blue-500/50"
          >
            Open Morning Briefing <ArrowUpRight className="h-3.5 w-3.5 text-blue-400" />
          </Link>
        </div>
      </div>

      {/* 5-Column Intelligence KPI Strip */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <div className="rounded border border-[#1c273d] bg-[#0d1320] p-3.5">
          <div className="flex items-center justify-between text-[11px] font-medium uppercase tracking-wider text-slate-400">
            <span>Stories (24h)</span>
            <Activity className="h-3.5 w-3.5 text-blue-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-bold text-slate-100">
              {metrics.totalToday}
            </span>
            <span className="font-mono text-[11px] text-cyan-400">
              {metrics.liveCollected} live
            </span>
          </div>
        </div>

        <div className="rounded border border-orange-900/50 bg-[#0d1320] p-3.5">
          <div className="flex items-center justify-between text-[11px] font-medium uppercase tracking-wider text-orange-300/90">
            <span>Breaking Alerts</span>
            <Radio className="h-3.5 w-3.5 text-orange-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-bold text-orange-300">
              {metrics.breaking}
            </span>
            <span className="font-mono text-[11px] text-slate-400">critical watch</span>
          </div>
        </div>

        <div className="rounded border border-[#1c273d] bg-[#0d1320] p-3.5">
          <div className="flex items-center justify-between text-[11px] font-medium uppercase tracking-wider text-slate-400">
            <span>Developing Stories</span>
            <GitBranch className="h-3.5 w-3.5 text-cyan-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-bold text-slate-100">
              {metrics.developing}
            </span>
            <span className="font-mono text-[11px] text-slate-400">multi-source</span>
          </div>
        </div>

        <div className="rounded border border-[#1c273d] bg-[#0d1320] p-3.5">
          <div className="flex items-center justify-between text-[11px] font-medium uppercase tracking-wider text-amber-300/90">
            <span>Unverified Reports</span>
            <AlertTriangle className="h-3.5 w-3.5 text-amber-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-bold text-amber-300">
              {metrics.unverified}
            </span>
            <span className="font-mono text-[11px] text-slate-400">hold / verify</span>
          </div>
        </div>

        <div className="col-span-2 rounded border border-[#1c273d] bg-[#0d1320] p-3.5 lg:col-span-1">
          <div className="flex items-center justify-between text-[11px] font-medium uppercase tracking-wider text-emerald-300/90">
            <span>Official Confirmed</span>
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-bold text-emerald-300">
              {metrics.confirmed}
            </span>
            <span className="font-mono text-[11px] text-slate-400">gov / agency</span>
          </div>
        </div>
      </section>

      {/* Intraday News Velocity Timeline + Most Active Locations */}
      <section className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        {/* Intraday Activity Timeline */}
        <div className="rounded border border-[#1c273d] bg-[#0d1320] p-4 xl:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1c273d] pb-2.5">
            <div>
              <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-slate-200">
                Intraday Discovery Velocity (MVT • UTC+5)
              </h2>
              <p className="text-[11px] text-slate-400">
                2-hour distribution of collected articles and reported incidents across sources
              </p>
            </div>
            <div className="flex items-center gap-3 font-mono text-[10px]">
              <span className="flex items-center gap-1 text-blue-300">
                <span className="h-2 w-2 rounded-xs bg-blue-500" /> News & Policy
              </span>
              <span className="flex items-center gap-1 text-orange-300">
                <span className="h-2 w-2 rounded-xs bg-orange-500" /> Incidents
              </span>
            </div>
          </div>

          <div className="mt-4 grid h-36 grid-cols-12 items-end gap-2 pt-2">
            {intradaySlots.buckets.map((slot) => {
              const total = slot.general + slot.incident;
              const totalHeightPct = Math.max(
                total > 0 ? 12 : 3,
                Math.round((total / intradaySlots.maxCount) * 100)
              );
              const incRatio = total > 0 ? Math.round((slot.incident / total) * 100) : 0;

              return (
                <div key={slot.label} className="flex h-full flex-col items-center justify-end gap-1.5">
                  <span className="font-mono text-[10px] text-slate-400">
                    {total > 0 ? total : ""}
                  </span>
                  <div className="flex w-full flex-1 items-end justify-center">
                    <div
                      style={{ height: `${totalHeightPct}%` }}
                      className="flex w-full max-w-[26px] flex-col overflow-hidden rounded-t bg-[#162238] border border-[#243659]"
                      title={`${slot.label} MVT — ${slot.general} news, ${slot.incident} incidents`}
                    >
                      {slot.incident > 0 && (
                        <div
                          style={{ height: `${Math.max(25, incRatio)}%` }}
                          className="w-full bg-orange-500/85"
                        />
                      )}
                      {slot.general > 0 && (
                        <div className="w-full flex-1 bg-blue-500/75" />
                      )}
                    </div>
                  </div>
                  <span className="font-mono text-[9px] text-slate-500">
                    {slot.label.slice(0, 2)}h
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Most Active Locations */}
        <div className="rounded border border-[#1c273d] bg-[#0d1320] p-4">
          <div className="flex items-center justify-between border-b border-[#1c273d] pb-2.5">
            <div className="flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-cyan-400" />
              <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-slate-200">
                Most Active Locations
              </h2>
            </div>
            <Link
              href="/map"
              className="font-mono text-[11px] text-blue-400 hover:underline"
            >
              Geo Map →
            </Link>
          </div>

          <ul className="mt-3 divide-y divide-[#162033]">
            {activeLocations.map((loc) => (
              <li
                key={loc.name}
                className="flex items-center justify-between py-2 text-xs"
              >
                <div className="min-w-0 pr-2">
                  <Link
                    href={`/feed?location=${encodeURIComponent(loc.name)}`}
                    className="truncate font-medium text-slate-200 hover:text-cyan-300"
                  >
                    {loc.name}
                  </Link>
                  {loc.atoll && (
                    <div className="truncate text-[10px] text-slate-500">
                      {loc.atoll}
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-1.5 shrink-0 font-mono text-[11px]">
                  {loc.incidents > 0 && (
                    <span className="rounded bg-orange-950/60 border border-orange-800/50 px-1.5 py-0.5 text-[10px] text-orange-300">
                      {loc.incidents} inc
                    </span>
                  )}
                  <span className="rounded bg-[#141e33] px-2 py-0.5 text-slate-300">
                    {loc.count}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Main Two-Column Intelligence Grid: Breaking/Developing + Latest Feed & Right Telemetry */}
      <section className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        {/* Left 2 Columns: Breaking/Developing Desk + Latest Discovered Feed */}
        <div className="space-y-4 xl:col-span-2">
          {/* Breaking & Developing Stories */}
          <div className="rounded border border-[#1c273d] bg-[#0d1320]">
            <div className="flex items-center justify-between border-b border-[#1c273d] px-4 py-3">
              <div className="flex items-center gap-2">
                <AlertOctagon className="h-4 w-4 text-orange-400" />
                <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-slate-100">
                  Breaking & Developing Story Clusters
                </h2>
              </div>
              <Link
                href="/developing"
                className="font-mono text-[11px] text-blue-400 hover:underline"
              >
                All Clusters →
              </Link>
            </div>

            <div className="divide-y divide-[#182236]">
              {breakingAndDeveloping.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-400">
                  No breaking or multi-source developing stories in current filter.
                </div>
              ) : (
                breakingAndDeveloping.map((story) => (
                  <div
                    key={story.id}
                    className="p-4 transition hover:bg-[#11192b]"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <PriorityBadge priority={story.priority} />
                        <VerificationBadge status={story.verification_status} compact />
                        <OriginBadge origin={story.origin} />
                        <span className="rounded bg-[#152036] px-1.5 py-0.5 font-mono text-[10px] text-cyan-300">
                          {story.source_count} {story.source_count === 1 ? "source" : "sources"}
                        </span>
                      </div>
                      <span className="font-mono text-[11px] text-slate-400">
                        {formatMvtShort(story.last_updated_at)}
                      </span>
                    </div>

                    <button
                      onClick={() => openStoryInvestigation(story.id)}
                      className="mt-2 text-left text-sm font-semibold text-slate-100 hover:text-blue-300"
                    >
                      {story.headline}
                    </button>
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-400">
                      {story.summary}
                    </p>

                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                      <div className="flex items-center gap-3">
                        <span className="inline-flex items-center gap-1 text-slate-300">
                          <MapPin className="h-3 w-3 text-cyan-400" />
                          {story.location_name || "Maldives"}
                        </span>
                        <span>{story.category}</span>
                      </div>
                      <button
                        onClick={() => openStoryInvestigation(story.id)}
                        className="font-mono text-[11px] text-blue-400 hover:underline"
                      >
                        Investigate Timeline ({story.timeline.length}) →
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Latest Intelligence Wire */}
          <div className="rounded border border-[#1c273d] bg-[#0d1320]">
            <div className="flex items-center justify-between border-b border-[#1c273d] px-4 py-3">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-blue-400" />
                <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-slate-100">
                  Latest Intelligence Wire
                </h2>
              </div>
              <Link
                href="/feed"
                className="font-mono text-[11px] text-blue-400 hover:underline"
              >
                Full Feed ({articles.length}) →
              </Link>
            </div>

            <div className="divide-y divide-[#182236]">
              {articles.slice(0, 8).map((art) => (
                <div
                  key={art.id}
                  className="flex flex-col gap-1.5 px-4 py-3 transition hover:bg-[#11192b]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <SourceKindBadge kind={art.source_kind} />
                      <span className="text-xs font-medium text-slate-300">
                        {art.source_name}
                      </span>
                      <VerificationBadge status={art.verification_status} compact />
                      <OriginBadge origin={art.origin} />
                    </div>
                    <span className="font-mono text-[11px] text-slate-500">
                      {formatMvtShort(art.published_at)} • {formatRelativeAgo(art.published_at)}
                    </span>
                  </div>

                  <button
                    onClick={() => openStoryInvestigation(art.story_id)}
                    className="text-left text-xs font-semibold text-slate-100 hover:text-blue-300"
                  >
                    {art.ai_headline}
                  </button>
                  <p className="line-clamp-2 text-xs text-slate-400">
                    {art.ai_summary}
                  </p>

                  <div className="flex items-center justify-between pt-0.5 text-[11px] text-slate-500">
                    <span>
                      {art.location_name || "Maldives"} • {art.category}
                    </span>
                    <a
                      href={art.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-mono text-blue-400 hover:underline"
                    >
                      Source <ExternalLink className="h-2.5 w-2.5" />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Trending Topics + Recent Source Health & Processing Logs */}
        <div className="space-y-4">
          {/* Trending Topics */}
          <div className="rounded border border-[#1c273d] bg-[#0d1320] p-4">
            <div className="flex items-center justify-between border-b border-[#1c273d] pb-2.5">
              <div className="flex items-center gap-1.5">
                <Radar className="h-3.5 w-3.5 text-blue-400" />
                <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-slate-200">
                  Trending Desks & Topics
                </h2>
              </div>
              <Link
                href="/topics"
                className="font-mono text-[11px] text-blue-400 hover:underline"
              >
                Manage ({topics.length})
              </Link>
            </div>

            <div className="mt-3 space-y-2">
              {trendingCategories.map((cat) => (
                <Link
                  key={cat.name}
                  href={`/feed?category=${encodeURIComponent(cat.name)}`}
                  className="flex items-center justify-between rounded border border-[#172238] bg-[#101829] px-3 py-2 text-xs hover:border-blue-500/40"
                >
                  <span className="font-medium text-slate-200">{cat.name}</span>
                  <span className="font-mono text-[11px] text-cyan-300">
                    {cat.count} stories
                  </span>
                </Link>
              ))}
            </div>
          </div>

          {/* Recent Source Activity */}
          <div className="rounded border border-[#1c273d] bg-[#0d1320] p-4">
            <div className="flex items-center justify-between border-b border-[#1c273d] pb-2.5">
              <div className="flex items-center gap-1.5">
                <Rss className="h-3.5 w-3.5 text-emerald-400" />
                <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-slate-200">
                  Source Health & Activity
                </h2>
              </div>
              <Link
                href="/sources"
                className="font-mono text-[11px] text-blue-400 hover:underline"
              >
                Sources →
              </Link>
            </div>

            <ul className="mt-3 divide-y divide-[#162033]">
              {sources.slice(0, 7).map((src) => (
                <li
                  key={src.id}
                  className="flex items-center justify-between py-2 text-xs"
                >
                  <div className="min-w-0 pr-2">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`h-2 w-2 rounded-full ${
                          !src.enabled
                            ? "bg-slate-600"
                            : src.health_status === "healthy"
                            ? "bg-emerald-400"
                            : src.health_status === "error"
                            ? "bg-rose-500"
                            : "bg-blue-400"
                        }`}
                      />
                      <span className="truncate font-medium text-slate-200">
                        {src.name}
                      </span>
                    </div>
                    <div className="pl-3.5 font-mono text-[10px] text-slate-500">
                      {src.last_success_at
                        ? `Last OK: ${formatRelativeAgo(src.last_success_at)}`
                        : src.enabled
                        ? "Ready to poll"
                        : "Disabled"}
                    </div>
                  </div>
                  <span className="font-mono text-[11px] text-slate-400">
                    {src.stories_contributed} items
                  </span>
                </li>
              ))}
            </ul>
          </div>

          {/* Recent Engine Activity Logs */}
          <div className="rounded border border-[#1c273d] bg-[#0d1320] p-4">
            <div className="flex items-center gap-1.5 border-b border-[#1c273d] pb-2.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-cyan-400" />
              <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-slate-200">
                Pipeline Telemetry Log
              </h2>
            </div>

            <ul className="mt-3 space-y-2.5 max-h-60 overflow-y-auto pr-1">
              {logs.slice(0, 8).map((log) => (
                <li
                  key={log.id}
                  className="rounded border border-[#162033] bg-[#0a0f1a] p-2 text-[11px]"
                >
                  <div className="flex items-center justify-between font-mono text-[10px] text-slate-500">
                    <span className="uppercase text-cyan-400">{log.stage}</span>
                    <span>{formatMvtShort(log.created_at)}</span>
                  </div>
                  <p className="mt-1 text-slate-300">{log.message}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
}
