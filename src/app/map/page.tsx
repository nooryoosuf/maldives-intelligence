"use client";

import React, { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { Compass, MapPin } from "lucide-react";
import { useIntelligence } from "@/context/IntelligenceContext";
import {
  formatMvtShort,
  OriginBadge,
  VerificationBadge,
} from "@/components/ui/Badges";

const MaldivesIntelMap = dynamic(
  () => import("@/components/map/MaldivesIntelMap"),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[560px] items-center justify-center rounded border border-[#1c273d] bg-[#080c14] font-mono text-xs text-slate-400">
        Initializing MapLibre Archipelago & Atoll Telemetry...
      </div>
    ),
  }
);

export default function MaldivesMapPage() {
  const { stories, locations, openStoryInvestigation } = useIntelligence();

  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [dateFilter, setDateFilter] = useState<"all" | "24h" | "7d">("all");
  const [incidentsOnly, setIncidentsOnly] = useState(false);
  const [focusPreset, setFocusPreset] = useState<
    "archipelago" | "male" | "north" | "south" | "indian_ocean"
  >("archipelago");

  const geoStories = useMemo(() => {
    const now = Date.now();
    return stories.filter((s) => {
      if (s.latitude === null || s.longitude === null) return false;
      if (incidentsOnly && s.content_kind !== "incident" && s.category !== "Incidents") {
        return false;
      }
      if (categoryFilter !== "all" && s.category !== categoryFilter) {
        return false;
      }
      if (dateFilter === "24h" && now - new Date(s.last_updated_at).getTime() > 24 * 3600_000) {
        return false;
      }
      if (dateFilter === "7d" && now - new Date(s.last_updated_at).getTime() > 7 * 24 * 3600_000) {
        return false;
      }
      return true;
    });
  }, [stories, categoryFilter, dateFilter, incidentsOnly]);

  const categories = useMemo(
    () => Array.from(new Set(stories.map((s) => s.category))).sort(),
    [stories]
  );

  return (
    <div className="space-y-4">
      {/* Header & Theater Controls */}
      <div className="flex flex-col justify-between gap-3 border-b border-[#1c273d] pb-3 lg:flex-row lg:items-end">
        <div>
          <div className="font-mono text-[11px] uppercase tracking-widest text-cyan-400">
            Geospatial OSINT & Atoll Clustering
          </div>
          <h1 className="mt-0.5 text-xl font-semibold text-slate-100">
            Maldives Intelligence Map
          </h1>
        </div>

        {/* Quick Theater Jump Buttons */}
        <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px]">
          {(
            [
              ["archipelago", "Full Maldives"],
              ["male", "Greater Malé"],
              ["north", "Northern Atolls"],
              ["south", "Addu / Huvadhoo"],
              ["indian_ocean", "Indian Ocean"],
            ] as const
          ).map(([preset, label]) => (
            <button
              key={preset}
              onClick={() => setFocusPreset(preset)}
              className={`rounded border px-2.5 py-1 transition ${
                focusPreset === preset
                  ? "border-cyan-500/70 bg-cyan-950/50 text-cyan-200"
                  : "border-[#1f2d47] bg-[#0d1320] text-slate-400 hover:text-slate-200"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Filter Strip & Legend */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded border border-[#1c273d] bg-[#0d1320] p-3 text-xs">
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded border border-[#22304d] bg-[#080c14] px-2.5 py-1.5 text-xs text-slate-200"
          >
            <option value="all">Category: All ({stories.length})</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <select
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value as "all" | "24h" | "7d")}
            className="rounded border border-[#22304d] bg-[#080c14] px-2.5 py-1.5 text-xs text-slate-200"
          >
            <option value="all">Date: All Active</option>
            <option value="24h">Last 24 Hours</option>
            <option value="7d">Last 7 Days</option>
          </select>

          <label className="inline-flex cursor-pointer items-center gap-2 rounded border border-[#22304d] bg-[#080c14] px-2.5 py-1.5 text-xs text-slate-200">
            <input
              type="checkbox"
              checked={incidentsOnly}
              onChange={(e) => setIncidentsOnly(e.target.checked)}
              className="accent-orange-500"
            />
            Incidents Only
          </label>
        </div>

        {/* Color Legend */}
        <div className="flex flex-wrap items-center gap-3 font-mono text-[10px] text-slate-300">
          <span className="flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-orange-500" /> Critical / Incident
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" /> Official Confirmed
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-cyan-400" /> Corroborated / News
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-500" /> Unverified Social
          </span>
        </div>
      </div>

      {/* Interactive Map + Geo Story Index */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-4">
        <div className="xl:col-span-3">
          <MaldivesIntelMap
            stories={geoStories}
            locations={locations}
            onSelectStory={openStoryInvestigation}
            focusPreset={focusPreset}
          />
        </div>

        {/* Right Geo-Story List */}
        <div className="flex h-[560px] flex-col rounded border border-[#1c273d] bg-[#0d1320]">
          <div className="flex items-center justify-between border-b border-[#1c273d] px-3.5 py-2.5">
            <div className="flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-slate-200">
              <Compass className="h-3.5 w-3.5 text-cyan-400" />
              Plotted Events ({geoStories.length})
            </div>
          </div>

          <div className="flex-1 divide-y divide-[#182236] overflow-y-auto">
            {geoStories.map((story) => (
              <button
                key={story.id}
                onClick={() => openStoryInvestigation(story.id)}
                className="block w-full p-3 text-left transition hover:bg-[#121b2e]"
              >
                <div className="flex items-center justify-between gap-1 font-mono text-[10px] text-cyan-300">
                  <span className="inline-flex items-center gap-1 truncate">
                    <MapPin className="h-2.5 w-2.5 shrink-0" />
                    {story.location_name || "Maldives"}
                  </span>
                  <span className="text-slate-500">
                    {formatMvtShort(story.last_updated_at)}
                  </span>
                </div>
                <div className="mt-1 line-clamp-2 text-xs font-medium text-slate-100">
                  {story.headline}
                </div>
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                  <VerificationBadge status={story.verification_status} compact />
                  <OriginBadge origin={story.origin} />
                  {story.source_count > 1 && (
                    <span className="font-mono text-[10px] text-slate-400">
                      {story.source_count} sources
                    </span>
                  )}
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
