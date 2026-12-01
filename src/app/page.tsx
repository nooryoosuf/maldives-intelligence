"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Flame,
  GitBranch,
  Globe2,
  MapPin,
  Newspaper,
  RefreshCw,
  Rss,
  ShieldCheck,
} from "lucide-react";
import { useIntelligence } from "@/context/IntelligenceContext";
import { StoryCard } from "@/components/story/StoryCard";
import { getCategoryTheme } from "@/components/ui/CategoryVisuals";
import {
  formatRelativeTimeLocalized,
  getCategoryLabel,
  UI_TEXT,
} from "@/lib/i18n/translations";

export default function TodayPage() {
  const {
    lang,
    loading,
    collecting,
    stories,
    articles,
    incidents,
    sources,
    savedStories,
    openStoryInvestigation,
    toggleBookmark,
    triggerLiveCollection,
  } = useIntelligence();

  const t = UI_TEXT[lang];

  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [scopeFilter, setScopeFilter] = useState<"all" | "national" | "international">("all");

  const savedIds = useMemo(
    () => new Set(savedStories.map((s) => s.story_id)),
    [savedStories]
  );

  const greeting = useMemo(() => {
    const h = Number(
      new Date().toLocaleString("en-US", {
        timeZone: "Indian/Maldives",
        hour: "numeric",
        hour12: false,
      })
    );
    return h < 12 ? t.goodMorning : h < 18 ? t.goodAfternoon : t.goodEvening;
  }, [t]);

  const mvtDateLabel = useMemo(
    () =>
      new Date().toLocaleDateString("en-GB", {
        timeZone: "Indian/Maldives",
        weekday: "long",
        day: "numeric",
        month: "long",
      }),
    []
  );

  const metrics = useMemo(
    () => ({
      total: stories.length,
      developing: stories.filter((s) => s.is_developing || s.source_count >= 2).length,
      official: stories.filter((s) => s.verification_status === "officially_confirmed")
        .length,
      incidents: incidents.length,
      healthySources: sources.filter((s) => s.enabled && s.health_status === "healthy")
        .length,
      enabledSources: sources.filter((s) => s.enabled).length,
    }),
    [stories, incidents, sources]
  );

  const categoryCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const s of stories) {
      counts.set(s.category, (counts.get(s.category) ?? 0) + 1);
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1]);
  }, [stories]);

  const filteredStories = useMemo(() => {
    return stories.filter((s) => {
      if (scopeFilter !== "all" && s.scope !== scopeFilter) return false;
      if (selectedCategory !== "All" && s.category !== selectedCategory) return false;
      return true;
    });
  }, [stories, scopeFilter, selectedCategory]);

  // Pick lead story (prefer a story with an image or official/breaking status)
  const { leadStory, gridStories } = useMemo(() => {
    if (filteredStories.length === 0) {
      return { leadStory: null, gridStories: [] };
    }
    const leadIdx = filteredStories.findIndex(
      (s) => Boolean(s.image_url) || s.is_breaking || s.is_developing
    );
    const chosenIdx = leadIdx >= 0 ? leadIdx : 0;
    const lead = filteredStories[chosenIdx];
    const rest = filteredStories.filter((_, idx) => idx !== chosenIdx);
    return { leadStory: lead, gridStories: rest };
  }, [filteredStories]);

  const activePlaces = useMemo(() => {
    const counts = new Map<string, number>();
    for (const s of stories) {
      if (!s.location_name || s.location_name.startsWith("Maldives (")) continue;
      counts.set(s.location_name, (counts.get(s.location_name) ?? 0) + 1);
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);
  }, [stories]);

  if (loading && stories.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-28 text-center">
        <RefreshCw className="h-6 w-6 animate-spin text-accent" />
        <p className="mt-3 text-sm text-ink-2">Loading live newsroom desk…</p>
      </div>
    );
  }

  return (
    <div className="rise space-y-8">
      {/* Editorial Masthead */}
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-medium text-ink-3">
            <span>{mvtDateLabel}</span>
            <span>·</span>
            <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              {metrics.healthySources || metrics.enabledSources} {t.liveFeedsActive}
            </span>
          </div>
          <h1 className="mt-1.5 text-3xl font-semibold tracking-tight text-ink sm:text-[34px]">
            {greeting}
          </h1>
          <p className="mt-1 text-[15px] text-ink-2">
            {stories.length > 0
              ? `${t.trackingPrefix} ${stories.length} ${t.trackingSuffix}`
              : collecting
              ? t.syncing
              : t.noMatches}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/briefings"
            className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-4 py-2 text-xs font-medium text-ink shadow-2xs hover:bg-raised"
          >
            {t.morningBriefing} <ArrowRight className="h-3.5 w-3.5 text-ink-3" />
          </Link>
        </div>
      </section>

      {/* 4 Visual Metric Cards with Icon Badges */}
      <section className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <Link
          href="/feed"
          className="group flex items-center gap-3.5 rounded-2xl border border-line bg-surface p-4 shadow-2xs transition hover:border-ink-3/50 hover:shadow-sm"
        >
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-300">
            <Newspaper className="h-5 w-5" />
          </span>
          <div>
            <div className="text-2xl font-semibold tracking-tight text-ink">
              {metrics.total}
            </div>
            <div className="text-xs text-ink-3">{t.statLiveStories}</div>
          </div>
        </Link>

        <Link
          href="/developing"
          className="group flex items-center gap-3.5 rounded-2xl border border-line bg-surface p-4 shadow-2xs transition hover:border-ink-3/50 hover:shadow-sm"
        >
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-300">
            <GitBranch className="h-5 w-5" />
          </span>
          <div>
            <div className="text-2xl font-semibold tracking-tight text-ink">
              {metrics.developing}
            </div>
            <div className="text-xs text-ink-3">{t.statDeveloping}</div>
          </div>
        </Link>

        <Link
          href="/feed"
          className="group flex items-center gap-3.5 rounded-2xl border border-line bg-surface p-4 shadow-2xs transition hover:border-ink-3/50 hover:shadow-sm"
        >
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-300">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <div>
            <div className="text-2xl font-semibold tracking-tight text-ink">
              {metrics.official}
            </div>
            <div className="text-xs text-ink-3">{t.statOfficial}</div>
          </div>
        </Link>

        <Link
          href="/incidents"
          className="group flex items-center gap-3.5 rounded-2xl border border-line bg-surface p-4 shadow-2xs transition hover:border-ink-3/50 hover:shadow-sm"
        >
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-orange-600 dark:bg-orange-950/60 dark:text-orange-300">
            <Flame className="h-5 w-5" />
          </span>
          <div>
            <div className="text-2xl font-semibold tracking-tight text-ink">
              {metrics.incidents}
            </div>
            <div className="text-xs text-ink-3">{t.statIncidents}</div>
          </div>
        </Link>
      </section>

      {/* Scope & Visual Category Filter Bar */}
      <section className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            onClick={() => setSelectedCategory("All")}
            className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
              selectedCategory === "All"
                ? "border-ink bg-ink text-canvas"
                : "border-line bg-surface text-ink-2 hover:bg-raised hover:text-ink"
            }`}
          >
            {t.scopeAll} ({stories.length})
          </button>
          {categoryCounts.slice(0, 7).map(([cat, count]) => {
            const theme = getCategoryTheme(cat);
            const Icon = theme.icon;
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                  active
                    ? "border-ink bg-ink text-canvas"
                    : "border-line bg-surface text-ink-2 hover:bg-raised hover:text-ink"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{getCategoryLabel(cat, lang)}</span>
                <span className={active ? "opacity-75" : "text-ink-3"}>{count}</span>
              </button>
            );
          })}
        </div>

        <div className="inline-flex rounded-full border border-line bg-surface p-0.5 text-xs">
          {(
            [
              ["all", t.scopeAll],
              ["national", t.scopeNational],
              ["international", t.scopeInternational],
            ] as const
          ).map(([val, label]) => (
            <button
              key={val}
              onClick={() => setScopeFilter(val)}
              className={`rounded-full px-3 py-1 font-medium transition ${
                scopeFilter === val
                  ? "bg-raised text-ink shadow-2xs"
                  : "text-ink-3 hover:text-ink"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </section>

      {/* Empty State */}
      {filteredStories.length === 0 ? (
        <div className="rounded-2xl border border-line bg-surface p-12 text-center">
          <Globe2 className="mx-auto h-8 w-8 text-ink-3" />
          <h2 className="mt-3 text-lg font-semibold text-ink">
            {collecting ? "Fetching live news…" : "No matching stories yet"}
          </h2>
          <p className="mt-1 text-sm text-ink-2">
            {collecting
              ? "Pulling latest articles from Maldivian and Indian Ocean publishers."
              : "Try another category or refresh to collect the latest live articles."}
          </p>
          {!collecting && (
            <button
              onClick={() => void triggerLiveCollection()}
              className="mt-5 inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-xs font-medium text-canvas hover:opacity-90"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Collect Live News
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Lead Hero Story Card */}
          {leadStory && (
            <section>
              <StoryCard
                story={leadStory}
                variant="hero"
                isBookmarked={savedIds.has(leadStory.id)}
                onInvestigate={openStoryInvestigation}
                onBookmark={(id) => void toggleBookmark(id)}
              />
            </section>
          )}

          {/* Visual 3-Column Bento Story Grid */}
          {gridStories.length > 0 && (
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-ink">
                  {t.latestCoverage}
                </h2>
                <Link
                  href="/feed"
                  className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline"
                >
                  {t.viewAllArticles} ({articles.length}) <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                {gridStories.slice(0, 9).map((story) => (
                  <StoryCard
                    key={story.id}
                    story={story}
                    variant="card"
                    isBookmarked={savedIds.has(story.id)}
                    onInvestigate={openStoryInvestigation}
                    onBookmark={(id) => void toggleBookmark(id)}
                  />
                ))}
              </div>
            </section>
          )}
        </>
      )}

      {/* Bottom Visual Context Cards: Active Places + Live Sources */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Active Places Card */}
        <div className="rounded-2xl border border-line bg-surface p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-cyan-50 text-cyan-600 dark:bg-cyan-950/60 dark:text-cyan-300">
                <MapPin className="h-4 w-4" />
              </span>
              <div>
                <h3 className="text-sm font-semibold text-ink">{t.activePlaces}</h3>
                <p className="text-xs text-ink-3">{t.activePlacesSub}</p>
              </div>
            </div>
          </div>

          {activePlaces.length === 0 ? (
            <p className="mt-4 text-xs text-ink-3">
              No specific islands or regional hubs tagged yet.
            </p>
          ) : (
            <div className="mt-4 flex flex-wrap gap-2">
              {activePlaces.map(([name, count]) => (
                <Link
                  key={name}
                  href={`/feed?location=${encodeURIComponent(name)}`}
                  className="inline-flex items-center gap-2 rounded-full border border-line bg-canvas px-3 py-1.5 text-xs font-medium text-ink transition hover:border-accent/50 hover:text-accent"
                >
                  <span>{name.split(" (")[0]}</span>
                  <span className="rounded-full bg-raised px-1.5 py-0.5 text-[10px] text-ink-3">
                    {count}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Source Status Card */}
        <div className="rounded-2xl border border-line bg-surface p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-300">
                <Rss className="h-4 w-4" />
              </span>
              <div>
                <h3 className="text-sm font-semibold text-ink">{t.activeSources}</h3>
                <p className="text-xs text-ink-3">{t.activeSourcesSub}</p>
              </div>
            </div>
            <Link
              href="/sources"
              className="text-xs font-medium text-accent hover:underline"
            >
              {t.manage} →
            </Link>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {sources
              .filter((s) => s.enabled)
              .slice(0, 6)
              .map((src) => (
                <div
                  key={src.id}
                  className="flex items-center justify-between rounded-xl border border-line bg-canvas px-3 py-2 text-xs"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      className={`h-2 w-2 shrink-0 rounded-full ${
                        src.health_status === "healthy"
                          ? "bg-emerald-500"
                          : src.health_status === "error"
                          ? "bg-rose-500"
                          : "bg-slate-400"
                      }`}
                    />
                    <span className="truncate font-medium text-ink">{src.name}</span>
                  </div>
                  <span className="shrink-0 text-[11px] text-ink-3">
                    {src.last_success_at ? formatRelativeTimeLocalized(src.last_success_at, lang) : "—"}
                  </span>
                </div>
              ))}
          </div>
        </div>
      </section>
    </div>
  );
}
