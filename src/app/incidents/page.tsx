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
  marine_incident: { label: "Marine Incidents", Icon: Anchor, color: "text-cyan-700 dark:text-cyan-300" },
  fire: { label: "Fires", Icon: Flame, color: "text-orange-700 dark:text-orange-300" },
  accident: { label: "Accidents", Icon: AlertOctagon, color: "text-rose-700 dark:text-rose-300" },
  missing_person: { label: "Missing Persons", Icon: UserX, color: "text-amber-700 dark:text-amber-300" },
  weather_emergency: {
    label: "Weather Emergencies",
    Icon: CloudLightning,
    color: "text-sky-700 dark:text-sky-300",
  },
  public_safety_alert: {
    label: "Public Safety Alerts",
    Icon: ShieldAlert,
    color: "text-orange-700 dark:text-orange-300",
  },
  transport_disruption: {
    label: "Transport Disruptions",
    Icon: Train,
    color: "text-blue-700 dark:text-blue-300",
  },
  protest: { label: "Protests", Icon: Megaphone, color: "text-purple-700 dark:text-purple-300" },
  environmental_incident: {
    label: "Environmental Incidents",
    Icon: Waves,
    color: "text-emerald-700 dark:text-emerald-300",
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
      <div className="flex flex-col justify-between gap-2 border-b border-line pb-3 sm:flex-row sm:items-end">
        <div>
          <div className="text-xs text-orange-700 dark:text-orange-300">
            Archipelago Emergency & Safety Watch
          </div>
          <h1 className="mt-0.5 text-xl font-medium text-ink">
            Incident Monitor
          </h1>
        </div>
        <select
          value={verificationFilter}
          onChange={(e) => setVerificationFilter(e.target.value)}
          className="rounded-lg border border-line bg-surface px-3 py-1.5 text-[13px] text-ink focus:border-blue-200 dark:border-blue-500 focus:outline-none"
        >
          <option value="all">Verification: All Statuses</option>
          <option value="officially_confirmed">Officially Confirmed Only</option>
          <option value="corroborated">Corroborated</option>
          <option value="reported">Single Publisher Reported</option>
          <option value="unverified">Unverified Social Reports</option>
        </select>
      </div>

      {/* Journalistic Verification Rule Notice */}
      <div className="flex items-start gap-3 rounded-lg border border-line bg-surface p-3.5 text-[13px] text-ink-2">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-300" />
        <div>
          <span className="font-medium text-ink">
            Newsroom Verification Standard:
          </span>{" "}
          Unverified social media posts are strictly segregated and flagged in amber until corroborated by independent journalists or confirmed by official agencies (MNDF, Maldives Police Service, NDMA, MMS, STELCO).
        </div>
      </div>

      {/* 9-Category Incident Selector Strip */}
      <div className="flex flex-wrap gap-1.5">
        <button
          onClick={() => setSelectedType("all")}
          className={`rounded-lg border px-2.5 py-1.5 text-[13px] font-medium transition ${
            selectedType === "all"
              ? "border-blue-200 dark:border-blue-500 bg-accent/10 text-accent"
              : "border-line bg-surface text-ink-2 hover:text-ink"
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
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[13px] font-medium transition ${
                selectedType === key
                  ? "border-blue-200 dark:border-blue-500 bg-accent/10 text-accent"
                  : "border-line bg-surface text-ink-2 hover:text-ink"
              }`}
            >
              <Icon className={`h-3.5 w-3.5 ${meta.color}`} />
              {meta.label}
              {count > 0 && (
                <span className="text-xs text-ink-2">({count})</span>
              )}
            </button>
          );
        })}
      </div>

      {/* Incident Cards */}
      {loading ? (
        <div className="py-16 text-center text-[13px] text-ink-2">
          Loading active incidents...
        </div>
      ) : filteredIncidents.length === 0 ? (
        <div className="rounded-lg border border-line bg-surface p-10 text-center text-[13px] text-ink-2">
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
                className={`flex flex-col justify-between rounded-lg border bg-surface p-4 ${
                  isUnverified
                    ? "border-amber-200 dark:border-amber-700/50"
                    : inc.severity === "critical" || inc.severity === "high"
                    ? "border-orange-200 dark:border-orange-700/50"
                    : "border-line"
                }`}
              >
                <div className="space-y-3">
                  {/* Top Badges */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="inline-flex items-center gap-1 rounded-lg border border-line bg-raised px-2 py-0.5 text-[13px] font-medium text-ink">
                        <Icon className={`h-3.5 w-3.5 ${meta.color}`} />
                        {meta.label}
                      </span>
                      <VerificationBadge status={inc.verification_status} />
                      <OriginBadge origin={inc.origin} />
                    </div>
                    <span className="text-xs text-ink-2">
                      Severity:{" "}
                      <strong
                        className={
                          inc.severity === "critical" || inc.severity === "high"
                            ? "text-orange-700 dark:text-orange-300"
                            : "text-ink"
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
                      className="text-left text-[15px] font-medium text-ink hover:text-blue-700 dark:hover:text-blue-300"
                    >
                      {inc.title}
                    </button>
                    <p className="mt-1 text-[13px] leading-relaxed text-ink-2">
                      {inc.summary}
                    </p>
                  </div>

                  {/* Epistemic Verification Note */}
                  <div
                    className={`rounded-lg border p-2.5 text-xs ${
                      isUnverified
                        ? "border-amber-200 dark:border-amber-800/60 bg-amber-50 dark:bg-amber-950/25 text-amber-700 dark:text-amber-300"
                        : "border-line bg-surface text-ink-2"
                    }`}
                  >
                    {inc.verification_note}
                  </div>

                  {/* Location & Timestamps */}
                  <div className="flex flex-wrap items-center gap-4 text-xs text-ink-2">
                    <span className="inline-flex items-center gap-1 text-cyan-700 dark:text-cyan-300">
                      <MapPin className="h-3.5 w-3.5" />
                      {inc.location_name}
                      {inc.atoll_name ? ` • ${inc.atoll_name}` : ""}
                    </span>
                    <span>Reported: {formatMvtDateTime(inc.reported_at)}</span>
                    {inc.official_agency && (
                      <span className="text-emerald-700 dark:text-emerald-300">
                        Agency: {inc.official_agency}
                      </span>
                    )}
                  </div>

                  {/* Compact Timeline */}
                  {inc.timeline.length > 0 && (
                    <div className="border-t border-line pt-2.5">
                      <div className="mb-1.5 text-xs text-ink-3">
                        Incident Chronology
                      </div>
                      <ul className="space-y-1.5">
                        {inc.timeline.slice(-3).map((t, idx) => (
                          <li
                            key={`${t.timestamp}-${idx}`}
                            className="flex items-start gap-2 text-xs"
                          >
                            <span className="shrink-0 text-ink-3">
                              {formatMvtDateTime(t.timestamp).split(",")[1]?.trim() ||
                                formatMvtDateTime(t.timestamp)}
                            </span>
                            <SourceKindBadge kind={t.source_kind} />
                            <span className="line-clamp-1 text-ink-2">{t.label}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                {/* Source Links & Investigate Button */}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
                  <div className="flex flex-wrap gap-2">
                    {inc.source_links.slice(0, 3).map((link, idx) => (
                      <a
                        key={`${link.url}-${idx}`}
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg border border-line bg-raised px-2 py-0.5 text-xs text-blue-700 dark:text-blue-300 hover:border-blue-200 dark:border-blue-500/50"
                      >
                        {link.source_name}
                        <ExternalLink className="h-2.5 w-2.5" />
                      </a>
                    ))}
                  </div>
                  <button
                    onClick={() => openStoryInvestigation(inc.story_id)}
                    className="text-[13px] text-cyan-700 dark:text-cyan-300 hover:underline"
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
