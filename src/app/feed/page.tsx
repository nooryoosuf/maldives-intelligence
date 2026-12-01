"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  LayoutGrid,
  List,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { useIntelligence } from "@/context/IntelligenceContext";
import { StoryCard } from "@/components/story/StoryCard";
import { getCategoryLabel, UI_TEXT } from "@/lib/i18n/translations";

const CATEGORIES = [
  "All",
  "Politics",
  "Incidents",
  "Economy",
  "Tourism",
  "Environment",
  "Aviation & Transport",
  "Police & Safety",
  "Fisheries",
  "Infrastructure",
  "Health",
  "Education",
  "International Relations",
  "Regional Security",
  "General News",
];

const selectCls =
  "rounded-full border border-line bg-surface px-3.5 py-1.5 text-xs font-medium text-ink-2 focus:border-accent";

function FeedContent() {
  const params = useSearchParams();
  const {
    lang,
    loading,
    articles,
    sources,
    locations,
    openStoryInvestigation,
    toggleBookmark,
    dismissArticle,
  } = useIntelligence();

  const t = UI_TEXT[lang];

  const [scope, setScope] = useState<"all" | "national" | "international">("all");
  const [category, setCategory] = useState("All");
  const [source, setSource] = useState("all");
  const [location, setLocation] = useState("all");
  const [verification, setVerification] = useState("all");
  const [window_, setWindow] = useState<"all" | "24h" | "7d">("all");
  const [q, setQ] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");

  useEffect(() => {
    const pq = params.get("q");
    const pc = params.get("category");
    const pl = params.get("location");
    const ps = params.get("story");
    if (pq) setQ(pq);
    if (pc) {
      setCategory(pc);
      setShowFilters(true);
    }
    if (pl) {
      setLocation(pl);
      setShowFilters(true);
    }
    if (ps) openStoryInvestigation(ps);
  }, [params, openStoryInvestigation]);

  const items = useMemo(() => {
    const now = Date.now();
    const needle = q.trim().toLowerCase();
    return articles.filter((a) => {
      if (scope !== "all" && a.scope !== scope) return false;
      if (category !== "All" && a.category !== category) return false;
      if (source !== "all" && a.source_id !== source) return false;
      if (verification !== "all" && a.verification_status !== verification) {
        return false;
      }
      if (location !== "all") {
        const l = location.toLowerCase();
        if (
          !(
            a.location_id === location ||
            (a.location_name || "").toLowerCase().includes(l) ||
            (a.atoll_name || "").toLowerCase().includes(l)
          )
        ) {
          return false;
        }
      }
      const age = now - new Date(a.published_at).getTime();
      if (window_ === "24h" && age > 864e5) return false;
      if (window_ === "7d" && age > 6048e5) return false;
      if (needle) {
        const hay = `${a.ai_headline} ${a.ai_summary} ${a.original_title} ${a.source_name} ${a.location_name || ""} ${a.atoll_name || ""} ${a.organizations.join(" ")}`.toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return true;
    });
  }, [articles, scope, category, source, verification, location, window_, q]);

  const activeFilters = [
    category !== "All",
    source !== "all",
    location !== "all",
    verification !== "all",
    window_ !== "all",
  ].filter(Boolean).length;

  const reset = () => {
    setScope("all");
    setCategory("All");
    setSource("all");
    setLocation("all");
    setVerification("all");
    setWindow("all");
    setQ("");
  };

  return (
    <div className="rise space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-ink">
            {t.feedTitle}
          </h1>
          <p className="mt-1 text-sm text-ink-2">
            {items.length} / {articles.length} {t.statLiveStories}
          </p>
        </div>

        {/* Grid / List Toggle */}
        <div className="inline-flex self-start rounded-full border border-line bg-surface p-0.5">
          <button
            onClick={() => setViewMode("grid")}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium ${
              viewMode === "grid"
                ? "bg-ink text-canvas"
                : "text-ink-2 hover:text-ink"
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" /> {t.cardsView}
          </button>
          <button
            onClick={() => setViewMode("list")}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium ${
              viewMode === "list"
                ? "bg-ink text-canvas"
                : "text-ink-2 hover:text-ink"
            }`}
          >
            <List className="h-3.5 w-3.5" /> {t.compactView}
          </button>
        </div>
      </div>

      {/* Filter Bar Card */}
      <div className="rounded-2xl border border-line bg-surface p-3.5 shadow-2xs space-y-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex rounded-full border border-line bg-canvas p-0.5 text-xs">
            {(
              [
                ["all", t.scopeAll],
                ["national", t.scopeNational],
                ["international", t.scopeInternational],
              ] as const
            ).map(([v, l]) => (
              <button
                key={v}
                onClick={() => setScope(v)}
                className={`rounded-full px-3.5 py-1.5 font-medium transition ${
                  scope === v
                    ? "bg-surface text-ink shadow-2xs"
                    : "text-ink-2 hover:text-ink"
                }`}
              >
                {l}
              </button>
            ))}
          </div>

          <div className="relative min-w-[200px] flex-1">
            <Search className="pointer-events-none absolute start-3.5 top-2.5 h-3.5 w-3.5 text-ink-3" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="w-full rounded-full border border-line bg-canvas py-1.5 ps-9 pe-4 text-xs placeholder:text-ink-3 focus:bg-surface"
            />
          </div>

          <button
            onClick={() => setShowFilters((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
              showFilters || activeFilters > 0
                ? "border-accent/50 bg-accent/10 text-accent"
                : "border-line bg-canvas text-ink-2 hover:text-ink"
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            {t.filters}{activeFilters > 0 ? ` (${activeFilters})` : ""}
          </button>
        </div>

        {showFilters && (
          <div className="flex flex-wrap items-center gap-2 border-t border-line pt-3">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className={selectCls}
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c === "All" ? t.anyCategory : getCategoryLabel(c, lang)}
                </option>
              ))}
            </select>

            <select
              value={source}
              onChange={(e) => setSource(e.target.value)}
              className={selectCls}
            >
              <option value="all">Any source</option>
              {sources.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>

            <select
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className={selectCls}
            >
              <option value="all">Any island or atoll</option>
              {locations.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>

            <select
              value={verification}
              onChange={(e) => setVerification(e.target.value)}
              className={selectCls}
            >
              <option value="all">Any verification</option>
              <option value="officially_confirmed">Officially confirmed</option>
              <option value="corroborated">Corroborated</option>
              <option value="reported">Reported</option>
              <option value="unverified">Unverified</option>
            </select>

            <select
              value={window_}
              onChange={(e) =>
                setWindow(e.target.value as "all" | "24h" | "7d")
              }
              className={selectCls}
            >
              <option value="all">Any date</option>
              <option value="24h">Last 24 hours</option>
              <option value="7d">Last 7 days</option>
            </select>

            {(activeFilters > 0 || q || scope !== "all") && (
              <button
                onClick={reset}
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs text-ink-3 hover:bg-raised hover:text-ink"
              >
                <X className="h-3.5 w-3.5" /> Reset
              </button>
            )}
          </div>
        )}
      </div>

      {/* Results */}
      {loading ? (
        <p className="py-20 text-center text-sm text-ink-3">Loading live feed…</p>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-line bg-surface py-16 text-center">
          <p className="text-base font-semibold text-ink">No matching stories</p>
          <p className="mt-1 text-sm text-ink-2">
            Try clearing your filters or refreshing live feeds.
          </p>
          <button
            onClick={reset}
            className="mt-4 rounded-full border border-line bg-canvas px-4 py-2 text-xs font-medium hover:bg-raised"
          >
            Clear filters
          </button>
        </div>
      ) : viewMode === "grid" ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {items.map((a) => (
            <StoryCard
              key={a.id}
              article={a}
              variant="card"
              isBookmarked={Boolean(a.is_bookmarked)}
              onInvestigate={openStoryInvestigation}
              onBookmark={(id) => void toggleBookmark(id)}
              onDismiss={() => void dismissArticle(a.id, a.story_id)}
            />
          ))}
        </div>
      ) : (
        <div className="space-y-2.5">
          {items.map((a) => (
            <StoryCard
              key={a.id}
              article={a}
              variant="compact"
              isBookmarked={Boolean(a.is_bookmarked)}
              onInvestigate={openStoryInvestigation}
              onBookmark={(id) => void toggleBookmark(id)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default function FeedPage() {
  return (
    <Suspense
      fallback={<p className="py-20 text-center text-sm text-ink-3">Loading…</p>}
    >
      <FeedContent />
    </Suspense>
  );
}
