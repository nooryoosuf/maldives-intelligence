"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Bookmark, BookmarkCheck, ExternalLink, SlidersHorizontal, X } from "lucide-react";
import { useIntelligence } from "@/context/IntelligenceContext";
import {
  formatMvtDateTime,
  OriginBadge,
  PriorityBadge,
  VerificationBadge,
} from "@/components/ui/Badges";

const CATEGORIES = [
  "All", "Politics", "Incidents", "Economy", "Tourism", "Environment", "Aviation & Transport",
  "Police & Safety", "Fisheries", "Infrastructure", "Health", "Education",
  "International Relations", "Regional Security", "General News",
];

const selectCls = "rounded-full border border-line px-3 py-1.5 text-[13px] text-ink-2";

function FeedContent() {
  const params = useSearchParams();
  const { loading, articles, sources, locations, openStoryInvestigation, toggleBookmark, dismissArticle } =
    useIntelligence();

  const [scope, setScope] = useState<"all" | "national" | "international">("all");
  const [category, setCategory] = useState("All");
  const [source, setSource] = useState("all");
  const [location, setLocation] = useState("all");
  const [verification, setVerification] = useState("all");
  const [window_, setWindow] = useState<"all" | "24h" | "7d">("all");
  const [q, setQ] = useState("");
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    const pq = params.get("q");
    const pc = params.get("category");
    const pl = params.get("location");
    const ps = params.get("story");
    if (pq) setQ(pq);
    if (pc) { setCategory(pc); setShowFilters(true); }
    if (pl) { setLocation(pl); setShowFilters(true); }
    if (ps) openStoryInvestigation(ps);
  }, [params, openStoryInvestigation]);

  const items = useMemo(() => {
    const now = Date.now();
    const needle = q.trim().toLowerCase();
    return articles.filter((a) => {
      if (scope !== "all" && a.scope !== scope) return false;
      if (category !== "All" && a.category !== category) return false;
      if (source !== "all" && a.source_id !== source) return false;
      if (verification !== "all" && a.verification_status !== verification) return false;
      if (location !== "all") {
        const l = location.toLowerCase();
        if (!(a.location_id === location || (a.location_name || "").toLowerCase().includes(l) || (a.atoll_name || "").toLowerCase().includes(l))) return false;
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

  const activeFilters = [category !== "All", source !== "all", location !== "all", verification !== "all", window_ !== "all"].filter(Boolean).length;
  const reset = () => { setScope("all"); setCategory("All"); setSource("all"); setLocation("all"); setVerification("all"); setWindow("all"); setQ(""); };

  return (
    <div className="rise">
      <h1 className="text-3xl font-semibold tracking-tight">Feed</h1>
      <p className="mt-1 text-ink-2">Everything discovered, newest first.</p>

      <div className="mt-6 flex flex-wrap items-center gap-2">
        <div className="flex rounded-full bg-raised p-0.5 text-[13px]">
          {([["all", "All"], ["national", "Maldives"], ["international", "World"]] as const).map(([v, l]) => (
            <button
              key={v}
              onClick={() => setScope(v)}
              className={`rounded-full px-3.5 py-1.5 ${scope === v ? "bg-surface font-medium text-ink shadow-sm" : "text-ink-2 hover:text-ink"}`}
            >
              {l}
            </button>
          ))}
        </div>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search headlines, islands, organisations"
          className="min-w-[200px] flex-1 rounded-full border border-line px-4 py-2 text-[13px] placeholder:text-ink-3"
        />
        <button
          onClick={() => setShowFilters((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-full border border-line px-3.5 py-2 text-[13px] text-ink-2 hover:text-ink"
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          Filters{activeFilters > 0 && <span className="text-accent">· {activeFilters}</span>}
        </button>
      </div>

      {showFilters && (
        <div className="rise mt-3 flex flex-wrap gap-2">
          <select value={category} onChange={(e) => setCategory(e.target.value)} className={selectCls}>
            {CATEGORIES.map((c) => <option key={c} value={c}>{c === "All" ? "Any category" : c}</option>)}
          </select>
          <select value={source} onChange={(e) => setSource(e.target.value)} className={selectCls}>
            <option value="all">Any source</option>
            {sources.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
          <select value={location} onChange={(e) => setLocation(e.target.value)} className={selectCls}>
            <option value="all">Any island or atoll</option>
            {locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
          </select>
          <select value={verification} onChange={(e) => setVerification(e.target.value)} className={selectCls}>
            <option value="all">Any verification</option>
            <option value="officially_confirmed">Officially confirmed</option>
            <option value="corroborated">Corroborated</option>
            <option value="reported">Reported</option>
            <option value="unverified">Unverified</option>
          </select>
          <select value={window_} onChange={(e) => setWindow(e.target.value as "all" | "24h" | "7d")} className={selectCls}>
            <option value="all">Any date</option>
            <option value="24h">Last 24 hours</option>
            <option value="7d">Last 7 days</option>
          </select>
          {(activeFilters > 0 || q || scope !== "all") && (
            <button onClick={reset} className="inline-flex items-center gap-1 px-2 text-[13px] text-ink-3 hover:text-ink">
              <X className="h-3.5 w-3.5" /> Clear
            </button>
          )}
        </div>
      )}

      <p className="mt-6 text-xs text-ink-3">{items.length} of {articles.length} stories</p>

      {loading ? (
        <p className="py-20 text-center text-ink-3">Loading…</p>
      ) : items.length === 0 ? (
        <div className="py-20 text-center">
          <p className="text-[17px] font-medium">Nothing matches</p>
          <p className="mt-1 text-ink-2">Try clearing filters, or refresh to fetch new stories.</p>
          <button onClick={reset} className="mt-4 rounded-full border border-line px-4 py-2 text-[13px] hover:bg-raised">Clear filters</button>
        </div>
      ) : (
        <div className="mt-2 divide-y divide-line">
          {items.map((a) => (
            <article key={a.id} className="group py-6">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-3">
                <PriorityBadge priority={a.priority} />
                <span className="font-medium text-ink-2">{a.source_name}</span>
                <span>{a.source_kind}</span>
                <span title={`Discovered ${formatMvtDateTime(a.discovered_at)}`}>{formatMvtDateTime(a.published_at)}</span>
                <OriginBadge origin={a.origin} />
                {a.language === "dv" && <span>Dhivehi</span>}
              </div>

              <h2 className="mt-2 text-xl font-medium leading-snug tracking-tight">
                <button onClick={() => openStoryInvestigation(a.story_id)} className="text-left hover:text-accent">
                  {a.ai_headline}
                </button>
              </h2>
              <p className="mt-1.5 text-ink-2">{a.ai_summary}</p>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-x-3 text-xs text-ink-3">
                  <VerificationBadge status={a.verification_status} />
                  <span>{a.location_name || "Maldives"}</span>
                  <span>{a.category}</span>
                </div>
                <div className="flex items-center gap-1 text-[13px]">
                  <button onClick={() => openStoryInvestigation(a.story_id)} className="rounded-full px-3 py-1.5 text-accent hover:bg-accent/10">
                    Investigate
                  </button>
                  <button
                    onClick={() => void toggleBookmark(a.story_id)}
                    aria-label={a.is_bookmarked ? "Remove from saved" : "Save"}
                    className="rounded-full p-2 text-ink-3 hover:bg-raised hover:text-ink"
                  >
                    {a.is_bookmarked ? <BookmarkCheck className="h-4 w-4 text-accent" /> : <Bookmark className="h-4 w-4" />}
                  </button>
                  <button onClick={() => void dismissArticle(a.id, a.story_id)} aria-label="Dismiss" className="rounded-full p-2 text-ink-3 hover:bg-raised hover:text-ink">
                    <X className="h-4 w-4" />
                  </button>
                  <a href={a.url} target="_blank" rel="noopener noreferrer" aria-label="Open original source" className="rounded-full p-2 text-ink-3 hover:bg-raised hover:text-ink">
                    <ExternalLink className="h-4 w-4" />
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

export default function FeedPage() {
  return (
    <Suspense fallback={<p className="py-20 text-center text-ink-3">Loading…</p>}>
      <FeedContent />
    </Suspense>
  );
}
