"use client";

import React, { useMemo, useState } from "react";
import {
  AlertOctagon,
  AlertTriangle,
  Anchor,
  CloudLightning,
  ExternalLink,
  Flame,
  MapPin,
  Megaphone,
  ShieldAlert,
  Train,
  UserX,
  Waves,
} from "lucide-react";
import type { IncidentType } from "@/types/intelligence";
import { useIntelligence } from "@/context/IntelligenceContext";
import {
  formatMvtDateTime,
  OriginBadge,
  SourceKindBadge,
  VerificationBadge,
} from "@/components/ui/Badges";

const INCIDENT_TYPE_META: Record<
  IncidentType,
  { label: string; Icon: React.ElementType; color: string }
> = {
  marine_incident: { label: "Marine Incidents", Icon: Anchor, color: "text-cyan-400" },
  fire: { label: "Fires", Icon: Flame, color: "text-orange-400" },
  accident: { label: "Accidents", Icon: AlertOctagon, color: "text-rose-400" },
  missing_person: { label: "Missing Persons", Icon: UserX, color: "text-amber-400" },
  weather_emergency: {
    label: "Weather Emergencies",
    Icon: CloudLightning,
    color: "text-sky-400",
  },
  public_safety_alert: {
    label: "Public Safety Alerts",
    Icon: ShieldAlert,
    color: "text-orange-300",
  },
  transport_disruption: {
    label: "Transport Disruptions",
    Icon: Train,
    color: "text-blue-400",
  },
  protest: { label: "Protests", Icon: Megaphone, color: "text-purple-300" },
  environmental_incident: {
    label: "Environmental Incidents",
    Icon: Waves,
    color: "text-emerald-400",
  },
};

export default function IncidentMonitorPage() {
  const { loading, incidents, openStoryInvestigation } = useIntelligence();
  const [selectedType, setSelectedType] = useState<string>("all");
  const [verificationFilter, setVerificationFilter] = useState<string>("all");

  const filteredIncidents = useMemo(() => {
    return incidents.filter((inc) => {
      if (selectedType !== "all" && inc.incident_type !== selectedType) return false;
      if (
        verificationFilter !== "all" &&
        inc.verification_status !== verificationFilter
      ) {
        return false;
      }
      return true;
    });
  }, [incidents, selectedType, verificationFilter]);

  return (
    <div className="space-y-5">
      {/* Masthead */}
      <div className="flex flex-col justify-between gap-2 border-b border-[#1c273d] pb-3 sm:flex-row sm:items-end">
        <div>
          <div className="font-mono text-[11px] uppercase tracking-widest text-orange-400">
            Archipelago Emergency & Safety Watch
          </div>
          <h1 className="mt-0.5 text-xl font-semibold text-slate-100">
            Incident Monitor
          </h1>
        </div>
        <select
          value={verificationFilter}
          onChange={(e) => setVerificationFilter(e.target.value)}
          className="rounded border border-[#22304d] bg-[#0d1320] px-3 py-1.5 text-xs text-slate-200 focus:border-blue-500 focus:outline-none"
        >
          <option value="all">Verification: All Statuses</option>
          <option value="officially_confirmed">Officially Confirmed Only</option>
          <option value="corroborated">Corroborated</option>
          <option value="reported">Single Publisher Reported</option>
          <option value="unverified">Unverified Social Reports</option>
        </select>
      </div>

      {/* Journalistic Verification Rule Notice */}
      <div className="flex items-start gap-3 rounded border border-[#253655] bg-[#0d1424] p-3.5 text-xs text-slate-300">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
        <div>
          <span className="font-semibold text-slate-100">
            Newsroom Verification Standard:
          </span>{" "}
          Unverified social media posts are strictly segregated and flagged in amber until corroborated by independent journalists or confirmed by official agencies (MNDF, Maldives Police Service, NDMA, MMS, STELCO).
        </div>
      </div>

      {/* 9-Category Incident Selector Strip */}
      <div className="flex flex-wrap gap-1.5">
        <button
          onClick={() => setSelectedType("all")}
          className={`rounded border px-2.5 py-1.5 text-xs font-medium transition ${
            selectedType === "all"
              ? "border-blue-500 bg-blue-600/20 text-white"
              : "border-[#1c273d] bg-[#0d1320] text-slate-400 hover:text-slate-200"
          }`}
        >
          All Incidents ({incidents.length})
        </button>
        {(Object.keys(INCIDENT_TYPE_META) as IncidentType[]).map((key) => {
          const meta = INCIDENT_TYPE_META[key];
          const Icon = meta.Icon;
          const count = incidents.filter((i) => i.incident_type === key).length;
          return (
            <button
              key={key}
              onClick={() => setSelectedType(key)}
              className={`inline-flex items-center gap-1.5 rounded border px-2.5 py-1.5 text-xs font-medium transition ${
                selectedType === key
                  ? "border-blue-500 bg-blue-600/20 text-white"
                  : "border-[#1c273d] bg-[#0d1320] text-slate-400 hover:text-slate-200"
              }`}
            >
              <Icon className={`h-3.5 w-3.5 ${meta.color}`} />
              {meta.label}
              {count > 0 && (
                <span className="font-mono text-[10px] text-slate-300">({count})</span>
              )}
            </button>
          );
        })}
      </div>

      {/* Incident Cards */}
      {loading ? (
        <div className="py-16 text-center font-mono text-xs text-slate-400">
          Loading active incidents...
        </div>
      ) : filteredIncidents.length === 0 ? (
        <div className="rounded border border-[#1c273d] bg-[#0d1320] p-10 text-center text-xs text-slate-400">
          No incidents recorded for the selected category and verification filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {filteredIncidents.map((inc) => {
            const meta =
              INCIDENT_TYPE_META[inc.incident_type] ||
              INCIDENT_TYPE_META.public_safety_alert;
            const Icon = meta.Icon;
            const isUnverified = inc.verification_status === "unverified";

            return (
              <div
                key={inc.id}
                className={`flex flex-col justify-between rounded border bg-[#0d1320] p-4 ${
                  isUnverified
                    ? "border-amber-700/50"
                    : inc.severity === "critical" || inc.severity === "high"
                    ? "border-orange-700/50"
                    : "border-[#1c273d]"
                }`}
              >
                <div className="space-y-3">
                  {/* Top Badges */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="inline-flex items-center gap-1 rounded border border-[#243454] bg-[#11192b] px-2 py-0.5 text-xs font-medium text-slate-200">
                        <Icon className={`h-3.5 w-3.5 ${meta.color}`} />
                        {meta.label}
                      </span>
                      <VerificationBadge status={inc.verification_status} />
                      <OriginBadge origin={inc.origin} />
                    </div>
                    <span className="font-mono text-[11px] uppercase text-slate-400">
                      Severity:{" "}
                      <strong
                        className={
                          inc.severity === "critical" || inc.severity === "high"
                            ? "text-orange-400"
                            : "text-slate-200"
                        }
                      >
                        {inc.severity}
                      </strong>
                    </span>
                  </div>

                  {/* Title & Summary */}
                  <div>
                    <button
                      onClick={() => openStoryInvestigation(inc.story_id)}
                      className="text-left text-sm font-semibold text-slate-100 hover:text-blue-300"
                    >
                      {inc.title}
                    </button>
                    <p className="mt-1 text-xs leading-relaxed text-slate-300">
                      {inc.summary}
                    </p>
                  </div>

                  {/* Epistemic Verification Note */}
                  <div
                    className={`rounded border p-2.5 text-[11px] ${
                      isUnverified
                        ? "border-amber-800/60 bg-amber-950/25 text-amber-200"
                        : "border-[#1e2c47] bg-[#0a0f1a] text-slate-300"
                    }`}
                  >
                    {inc.verification_note}
                  </div>

                  {/* Location & Timestamps */}
                  <div className="flex flex-wrap items-center gap-4 font-mono text-[11px] text-slate-400">
                    <span className="inline-flex items-center gap-1 text-cyan-300">
                      <MapPin className="h-3.5 w-3.5" />
                      {inc.location_name}
                      {inc.atoll_name ? ` • ${inc.atoll_name}` : ""}
                    </span>
                    <span>Reported: {formatMvtDateTime(inc.reported_at)}</span>
                    {inc.official_agency && (
                      <span className="text-emerald-300">
                        Agency: {inc.official_agency}
                      </span>
                    )}
                  </div>

                  {/* Compact Timeline */}
                  {inc.timeline.length > 0 && (
                    <div className="border-t border-[#182236] pt-2.5">
                      <div className="mb-1.5 font-mono text-[10px] uppercase tracking-wider text-slate-500">
                        Incident Chronology
                      </div>
                      <ul className="space-y-1.5">
                        {inc.timeline.slice(-3).map((t, idx) => (
                          <li
                            key={`${t.timestamp}-${idx}`}
                            className="flex items-start gap-2 text-[11px]"
                          >
                            <span className="shrink-0 font-mono text-slate-500">
                              {formatMvtDateTime(t.timestamp).split(",")[1]?.trim() ||
                                formatMvtDateTime(t.timestamp)}
                            </span>
                            <SourceKindBadge kind={t.source_kind} />
                            <span className="line-clamp-1 text-slate-300">{t.label}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                {/* Source Links & Investigate Button */}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#182236] pt-3">
                  <div className="flex flex-wrap gap-2">
                    {inc.source_links.slice(0, 3).map((link, idx) => (
                      <a
                        key={`${link.url}-${idx}`}
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded border border-[#22304d] bg-[#101829] px-2 py-0.5 font-mono text-[10px] text-blue-300 hover:border-blue-500/50"
                      >
                        {link.source_name}
                        <ExternalLink className="h-2.5 w-2.5" />
                      </a>
                    ))}
                  </div>
                  <button
                    onClick={() => openStoryInvestigation(inc.story_id)}
                    className="font-mono text-xs text-cyan-400 hover:underline"
                  >
                    Full Investigation →
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
