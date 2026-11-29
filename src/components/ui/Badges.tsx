"use client";

import React from "react";
import type {
  DataOrigin,
  NotificationPriority,
  SourceDisplayKind,
  VerificationStatus,
} from "@/types/intelligence";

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
  if (!iso) return "never";
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return "just now";
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

const VERIFICATION: Record<
  VerificationStatus,
  { label: string; short: string; dot: string; text: string }
> = {
  officially_confirmed: {
    label: "Officially confirmed",
    short: "Official",
    dot: "bg-emerald-500",
    text: "text-emerald-700 dark:text-emerald-400",
  },
  corroborated: {
    label: "Corroborated",
    short: "Corroborated",
    dot: "bg-sky-500",
    text: "text-sky-700 dark:text-sky-400",
  },
  reported: {
    label: "Reported by one publisher",
    short: "Reported",
    dot: "bg-ink-3",
    text: "text-ink-2",
  },
  unverified: {
    label: "Unverified social report",
    short: "Unverified",
    dot: "bg-amber-500",
    text: "text-amber-700 dark:text-amber-400",
  },
};

export function VerificationBadge({
  status,
  compact = false,
}: {
  status: VerificationStatus;
  compact?: boolean;
}) {
  const v = VERIFICATION[status] ?? VERIFICATION.reported;
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium ${v.text}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${v.dot}`} />
      {compact ? v.short : v.label}
    </span>
  );
}

export function SourceKindBadge({ kind }: { kind: SourceDisplayKind }) {
  return (
    <span className="rounded-full bg-raised px-2 py-0.5 text-xs text-ink-2">{kind}</span>
  );
}

export function PriorityBadge({ priority }: { priority: NotificationPriority }) {
  if (priority === "CRITICAL") {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-alert">
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-alert" />
        Breaking
      </span>
    );
  }
  if (priority === "IMPORTANT") {
    return <span className="text-xs font-medium text-accent">Important</span>;
  }
  return null;
}

export function OriginBadge({ origin }: { origin: DataOrigin }) {
  if (origin === "live") return null;
  return (
    <span
      title="Sample item, not collected from a live source. Remove in Settings."
      className="rounded-full border border-line px-2 py-0.5 text-xs text-ink-3"
    >
      Demo
    </span>
  );
}
