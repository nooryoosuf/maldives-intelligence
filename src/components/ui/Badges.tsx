"use client";

import React from "react";
import {
  AlertTriangle,
  CheckCircle2,
  FileText,
  Radio,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import type {
  DataOrigin,
  NotificationPriority,
  SourceDisplayKind,
  VerificationStatus,
} from "@/types/intelligence";

export function formatMvtShort(iso: string | null | undefined): string {
  if (!iso) return "—";
  try {
    return (
      new Date(iso).toLocaleTimeString("en-GB", {
        timeZone: "Indian/Maldives",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      }) + " MVT"
    );
  } catch {
    return iso;
  }
}

export function formatMvtDateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  try {
    return (
      new Date(iso).toLocaleString("en-GB", {
        timeZone: "Indian/Maldives",
        day: "2-digit",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      }) + " MVT"
    );
  } catch {
    return iso;
  }
}

export function formatRelativeAgo(iso: string | null | undefined): string {
  if (!iso) return "never";
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return `${diffSec}s ago`;
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

export function VerificationBadge({
  status,
  compact = false,
}: {
  status: VerificationStatus;
  compact?: boolean;
}) {
  const map: Record<
    VerificationStatus,
    { label: string; short: string; cls: string; Icon: React.ElementType }
  > = {
    officially_confirmed: {
      label: "Officially Confirmed",
      short: "Official",
      cls: "bg-emerald-950/60 text-emerald-300 border-emerald-700/60",
      Icon: ShieldCheck,
    },
    corroborated: {
      label: "Corroborated",
      short: "Corroborated",
      cls: "bg-cyan-950/60 text-cyan-300 border-cyan-700/60",
      Icon: CheckCircle2,
    },
    reported: {
      label: "Publisher Reported",
      short: "Reported",
      cls: "bg-blue-950/50 text-blue-300 border-blue-800/60",
      Icon: FileText,
    },
    unverified: {
      label: "Unverified Social Report",
      short: "Unverified",
      cls: "bg-amber-950/60 text-amber-300 border-amber-700/60",
      Icon: AlertTriangle,
    },
  };

  const item = map[status] || map.reported;
  const Icon = item.Icon;

  return (
    <span
      className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium tracking-tight border ${item.cls}`}
    >
      <Icon className="h-3 w-3 shrink-0" />
      {compact ? item.short : item.label}
    </span>
  );
}

export function SourceKindBadge({ kind }: { kind: SourceDisplayKind }) {
  const styles: Record<SourceDisplayKind, string> = {
    Official: "bg-emerald-950/40 text-emerald-300 border-emerald-800/60",
    News: "bg-slate-800/80 text-slate-200 border-slate-700",
    Reddit: "bg-orange-950/40 text-orange-300 border-orange-800/50",
    X: "bg-sky-950/40 text-sky-300 border-sky-800/50",
    Facebook: "bg-indigo-950/40 text-indigo-300 border-indigo-800/50",
    YouTube: "bg-rose-950/40 text-rose-300 border-rose-800/50",
  };
  return (
    <span
      className={`inline-flex items-center rounded px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider border ${
        styles[kind] || styles.News
      }`}
    >
      {kind}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: NotificationPriority }) {
  if (priority === "CRITICAL") {
    return (
      <span className="inline-flex items-center gap-1 rounded bg-orange-600/20 border border-orange-500/60 px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-orange-300">
        <Radio className="h-2.5 w-2.5 animate-pulse text-orange-400" />
        Critical
      </span>
    );
  }
  if (priority === "IMPORTANT") {
    return (
      <span className="inline-flex items-center rounded bg-blue-600/15 border border-blue-500/40 px-1.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider text-blue-300">
        Important
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded bg-slate-800/70 border border-slate-700 px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-slate-400">
      General
    </span>
  );
}

export function OriginBadge({ origin }: { origin: DataOrigin }) {
  if (origin === "live") {
    return (
      <span
        title="Collected from live online RSS/API feed"
        className="inline-flex items-center gap-1 rounded bg-cyan-950/50 border border-cyan-800/60 px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-cyan-300"
      >
        <span className="h-1.5 w-1.5 rounded-full bg-cyan-400" />
        Live
      </span>
    );
  }
  return (
    <span
      title="Reference baseline example — click 'Collect Live Feeds' or clear demo items in Settings"
      className="inline-flex items-center gap-1 rounded bg-slate-900 border border-slate-700/80 px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-slate-400"
    >
      <Sparkles className="h-2.5 w-2.5 text-slate-500" />
      Demo Seed
    </span>
  );
}
