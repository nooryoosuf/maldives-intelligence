"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Bookmark,
  BookmarkCheck,
  ExternalLink,
  Eye,
  Filter,
  Languages,
  MapPin,
  Search,
  Trash2,
} from "lucide-react";
import { useIntelligence } from "@/context/IntelligenceContext";
import {
  formatMvtDateTime,
  OriginBadge,
  PriorityBadge,
  SourceKindBadge,
  VerificationBadge,
} from "@/components/ui/Badges";

const CATEGORY_FILTERS = [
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

function FeedContent() {
  const searchParams = useSearchParams();
  const {
    loading,
    articles,
    sources,
    locations,
    openStoryInvestigation,
    toggleBookmark,
    dismissArticle,
  } = useIntelligence();

  const [scope, setScope] = useState<"all" | "national" | "international">("all");
  const [category, setCategory] = useState<string>("All");
  const [sourceFilter, setSourceFilter] = useState<string>("all");
  const [locationFilter, setLocationFilter] = useState<string>("all");
  const [verificationFilter, setVerificationFilter] = useState<string>("all");
  const [dateWindow, setDateWindow] = useState<"all" | "24h" | "7d">("all");
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Sync deep-link query params (?q=, ?category=, ?location=, ?story=)
  useEffect(() => {
    const q = searchParams.get("q");
    const cat = searchParams.get("category");
    const loc = searchParams.get("location");
    const storyId = searchParams.get("story");

    if (q) setSearchQuery(q);
    if (cat) setCategory(cat);
    if (loc) setLocationFilter(loc);
    if (storyId) openStoryInvestigation(storyId);
  }, [searchParams, openStoryInvestigation]);

  const filteredArticles = useMemo(() => {
    const now = Date.now();
    return articles.filter((art) => {
      if (scope !== "all" && art.scope !== scope) return false;
      if (category !== "All" && art.category !== category) return false;
      if (sourceFilter !== "all" && art.source_id !== sourceFilter) return false;
      if (
        verificationFilter !== "all" &&
        art.verification_status !== verificationFilter
      ) {
        return false;
      }
      if (locationFilter !== "all") {
        const locMatch =
          art.location_id === locationFilter ||
          (art.location_name || "").toLowerCase().includes(locationFilter.toLowerCase()) ||
          (art.atoll_name || "").toLowerCase().includes(locationFilter.toLowerCase());
        if (!locMatch) return false;
      }
      if (dateWindow === "24h") {
        if (now - new Date(art.published_at).getTime() > 24 * 3600_000) return false;
      } else if (dateWindow === "7d") {
        if (now - new Date(art.published_at).getTime() > 7 * 24 * 3600_000) return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const hay = `${art.ai_headline} ${art.ai_summary} ${art.original_title} ${art.source_name} ${art.location_name || ""} ${art.atoll_name || ""} ${art.organizations.join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    articles,
    scope,
    category,
    sourceFilter,
    verificationFilter,
    locationFilter,
    dateWindow,
    searchQuery,
  ]);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col justify-between gap-2 border-b border-[#1c273d] pb-3 sm:flex-row sm:items-end">
        <div>
          <div className="font-mono text-[11px] uppercase tracking-widest text-cyan-400">
            Centralized Wire
          </div>
          <h1 className="mt-0.5 text-xl font-semibold text-slate-100">
            Live Intelligence Feed
          </h1>
        </div>
        <div className="font-mono text-xs text-slate-400">
          Showing <span className="text-slate-100 font-semibold">{filteredArticles.length}</span> of{" "}
          {articles.length} discovered reports
        </div>
      </div>

      {/* Multi-Facet Newsroom Filter Bar */}
      <div className="rounded border border-[#1c273d] bg-[#0d1320] p-3.5 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          {/* Scope Tabs */}
          <div className="inline-flex rounded border border-[#22304d] bg-[#080c14] p-0.5 text-xs">
            {(
              [
                ["all", "All Scope"],
                ["national", "National (Maldives)"],
                ["international", "International"],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                onClick={() => setScope(val)}
                className={`rounded px-2.5 py-1 text-xs font-medium transition ${
                  scope === val
                    ? "bg-blue-600 text-white"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Search Input */}
          <div className="relative flex-1 min-w-[210px]">
            <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter headlines, Dhivehi terms, islands, organizations..."
              className="w-full rounded border border-[#22304d] bg-[#080c14] py-1.5 pl-8 pr-3 text-xs text-slate-100 placeholder-slate-500 focus:border-blue-500 focus:outline-none"
            />
          </div>
        </div>

        {/* Dropdown Selectors */}
        <div className="grid grid-cols-2 gap-2 md:grid-cols-5">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="rounded border border-[#22304d] bg-[#080c14] px-2.5 py-1.5 text-xs text-slate-200 focus:border-blue-500 focus:outline-none"
          >
            {CATEGORY_FILTERS.map((cat) => (
              <option key={cat} value={cat}>
                {cat === "All" ? "Category: All" : cat}
              </option>
            ))}
          </select>

          <select
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value)}
            className="rounded border border-[#22304d] bg-[#080c14] px-2.5 py-1.5 text-xs text-slate-200 focus:border-blue-500 focus:outline-none"
          >
            <option value="all">Source: All ({sources.length})</option>
            {sources.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.display_kind})
              </option>
            ))}
          </select>

          <select
            value={locationFilter}
            onChange={(e) => setLocationFilter(e.target.value)}
            className="rounded border border-[#22304d] bg-[#080c14] px-2.5 py-1.5 text-xs text-slate-200 focus:border-blue-500 focus:outline-none"
          >
            <option value="all">Island / Atoll: All</option>
            {locations.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name} — {l.atoll_code}
              </option>
            ))}
          </select>

          <select
            value={verificationFilter}
            onChange={(e) => setVerificationFilter(e.target.value)}
            className="rounded border border-[#22304d] bg-[#080c14] px-2.5 py-1.5 text-xs text-slate-200 focus:border-blue-500 focus:outline-none"
          >
            <option value="all">Verification: All</option>
            <option value="officially_confirmed">Officially Confirmed</option>
            <option value="corroborated">Corroborated (Multi-Source)</option>
            <option value="reported">Publisher Reported</option>
            <option value="unverified">Unverified Social Report</option>
          </select>

          <select
            value={dateWindow}
            onChange={(e) => setDateWindow(e.target.value as "all" | "24h" | "7d")}
            className="col-span-2 rounded border border-[#22304d] bg-[#080c14] px-2.5 py-1.5 text-xs text-slate-200 focus:border-blue-500 focus:outline-none md:col-span-1"
          >
            <option value="all">Date: All Collected</option>
            <option value="24h">Last 24 Hours</option>
            <option value="7d">Last 7 Days</option>
          </select>
        </div>
      </div>

      {/* Feed List */}
      {loading ? (
        <div className="py-16 text-center font-mono text-xs text-slate-400">
          Loading intelligence feed...
        </div>
      ) : filteredArticles.length === 0 ? (
        <div className="rounded border border-[#1c273d] bg-[#0d1320] p-10 text-center space-y-2">
          <Filter className="mx-auto h-6 w-6 text-slate-500" />
          <div className="text-sm font-medium text-slate-200">
            No discovered items match your active filters
          </div>
          <p className="text-xs text-slate-400">
            Reset filters or click &ldquo;Collect Live Feeds&rdquo; in the top header to poll live RSS sources.
          </p>
          <button
            onClick={() => {
              setScope("all");
              setCategory("All");
              setSourceFilter("all");
              setLocationFilter("all");
              setVerificationFilter("all");
              setDateWindow("all");
              setSearchQuery("");
            }}
            className="mt-2 rounded border border-[#283756] bg-[#121a2b] px-3 py-1.5 text-xs text-slate-200 hover:bg-[#172136]"
          >
            Reset All Filters
          </button>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filteredArticles.map((art) => (
            <article
              key={art.id}
              className="rounded border border-[#1c273d] bg-[#0d1320] p-4 transition hover:border-[#2c3f66]"
            >
              {/* Top Metadata Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <PriorityBadge priority={art.priority} />
                  <SourceKindBadge kind={art.source_kind} />
                  <span className="text-xs font-semibold text-slate-200">
                    {art.source_name}
                  </span>
                  <VerificationBadge status={art.verification_status} />
                  <OriginBadge origin={art.origin} />
                  {art.language === "dv" && (
                    <span className="inline-flex items-center gap-1 rounded border border-cyan-800/60 bg-cyan-950/40 px-1.5 py-0.5 font-mono text-[10px] text-cyan-300">
                      <Languages className="h-2.5 w-2.5" />
                      DV→EN
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-3 font-mono text-[11px] text-slate-400">
                  <span title="Published timestamp">
                    Pub: {formatMvtDateTime(art.published_at)}
                  </span>
                  <span className="hidden text-slate-600 sm:inline">|</span>
                  <span className="hidden sm:inline" title="System discovery timestamp">
                    Disc: {formatMvtDateTime(art.discovered_at)}
                  </span>
                </div>
              </div>

              {/* Headline & AI Summary */}
              <h2 className="mt-2 text-sm font-semibold leading-snug text-slate-100">
                <button
                  onClick={() => openStoryInvestigation(art.story_id)}
                  className="text-left hover:text-blue-300"
                >
                  {art.ai_headline}
                </button>
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-300">
                {art.ai_summary}
              </p>

              {/* Footer: Geo, Category, Actions */}
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-[#162033] pt-2.5 text-xs">
                <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
                  <span className="inline-flex items-center gap-1 text-slate-300">
                    <MapPin className="h-3 w-3 text-cyan-400" />
                    {art.location_name || "Maldives"}
                    {art.atoll_name ? ` (${art.atoll_name})` : ""}
                  </span>
                  <span className="rounded bg-[#131d31] px-2 py-0.5 text-slate-300">
                    {art.category}
                  </span>
                  <span className="font-mono uppercase text-[10px] text-slate-500">
                    {art.scope}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => openStoryInvestigation(art.story_id)}
                    className="inline-flex items-center gap-1 rounded border border-[#283756] bg-[#121a2b] px-2.5 py-1 text-xs font-medium text-slate-200 hover:border-blue-500/50 hover:text-white"
                  >
                    <Eye className="h-3 w-3 text-cyan-400" />
                    Investigate
                  </button>

                  <button
                    onClick={() => void toggleBookmark(art.story_id)}
                    className={`inline-flex items-center gap-1 rounded border px-2 py-1 text-xs transition ${
                      art.is_bookmarked
                        ? "border-blue-500/60 bg-blue-600/20 text-blue-200"
                        : "border-[#22304d] bg-[#0b101c] text-slate-400 hover:text-slate-200"
                    }`}
                    title="Save to Research Desk"
                  >
                    {art.is_bookmarked ? (
                      <BookmarkCheck className="h-3.5 w-3.5 text-blue-400" />
                    ) : (
                      <Bookmark className="h-3.5 w-3.5" />
                    )}
                  </button>

                  <button
                    onClick={() => void dismissArticle(art.id, art.story_id)}
                    className="inline-flex items-center gap-1 rounded border border-[#22304d] bg-[#0b101c] px-2 py-1 text-xs text-slate-500 hover:border-rose-700/50 hover:text-rose-300"
                    title="Dismiss item from feed"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>

                  <a
                    href={art.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded border border-[#22304d] bg-[#0b101c] px-2.5 py-1 font-mono text-[11px] text-blue-400 hover:border-blue-500/50"
                  >
                    Source <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

export default function LiveFeedPage() {
  return (
    <Suspense
      fallback={
        <div className="py-16 text-center font-mono text-xs text-slate-400">
          Loading Live Intelligence Feed...
        </div>
      }
    >
      <FeedContent />
    </Suspense>
  );
}
