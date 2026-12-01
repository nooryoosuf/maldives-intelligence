"use client";

import React from "react";
import { AlertCircle, CheckCircle2, Flame, ShieldCheck } from "lucide-react";
import type {
  DataOrigin,
  NotificationPriority,
  SourceDisplayKind,
  VerificationStatus,
} from "@/types/intelligence";
import { useIntelligence } from "@/context/IntelligenceContext";
import { UI_TEXT } from "@/lib/i18n/translations";

export function formatMvtShort(iso: string | null | undefined): string {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleTimeString("en-GB", {
      timeZone: "Indian/Maldives",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
  } catch {
    return iso;
  }
}

export function formatMvtDateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString("en-GB", {
      timeZone: "Indian/Maldives",
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
  } catch {
    return iso;
  }
}

export function formatRelativeAgo(iso: string | null | undefined): string {
  if (!iso) return "just now";
  const diffSec = Math.max(
    0,
    Math.floor((Date.now() - new Date(iso).getTime()) / 1000)
  );
  if (diffSec < 60) return "just now";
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
  const { lang } = useIntelligence();
  const t = UI_TEXT[lang];

  if (status === "officially_confirmed") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:border-emerald-800/70 dark:bg-emerald-950/50 dark:text-emerald-300">
        <ShieldCheck className="h-3 w-3" />
        {compact ? t.officialShort : t.officialLong}
      </span>
    );
  }
  if (status === "corroborated") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-sky-200 bg-sky-50 px-2 py-0.5 text-[11px] font-medium text-sky-700 dark:border-sky-800/70 dark:bg-sky-950/50 dark:text-sky-300">
        <CheckCircle2 className="h-3 w-3" />
        {t.corroborated}
      </span>
    );
  }
  if (status === "unverified") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700 dark:border-amber-800/70 dark:bg-amber-950/50 dark:text-amber-300">
        <AlertCircle className="h-3 w-3" />
        {compact ? t.unverifiedShort : t.unverifiedLong}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-line bg-raised px-2 py-0.5 text-[11px] font-medium text-ink-2">
      <span className="h-1.5 w-1.5 rounded-full bg-ink-3" />
      {compact ? t.reportedShort : t.reportedLong}
    </span>
  );
}

export function SourceKindBadge({ kind }: { kind: SourceDisplayKind }) {
  return (
    <span className="rounded-full border border-line bg-raised px-2 py-0.5 text-[11px] font-medium text-ink-2">
      {kind}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: NotificationPriority }) {
  const { lang } = useIntelligence();
  if (priority === "CRITICAL") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-orange-200 bg-orange-50 px-2 py-0.5 text-[11px] font-semibold text-orange-700 dark:border-orange-800/70 dark:bg-orange-950/50 dark:text-orange-300">
        <Flame className="h-3 w-3" />
        {UI_TEXT[lang].breaking}
      </span>
    );
  }
  return null;
}

export function OriginBadge({ origin }: { origin: DataOrigin }) {
  void origin;
  return null;
}
