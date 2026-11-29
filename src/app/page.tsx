"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { useIntelligence } from "@/context/IntelligenceContext";
import {
  formatMvtShort,
  formatRelativeAgo,
  OriginBadge,
  PriorityBadge,
  VerificationBadge,
} from "@/components/ui/Badges";

function Stat({ value, label, tone }: { value: number; label: string; tone?: string }) {
  return (
    <div>
      <div className={`text-3xl font-semibold tracking-tight ${tone ?? "text-ink"}`}>{value}</div>
      <div className="mt-0.5 text-xs text-ink-3">{label}</div>
    </div>
  );
}

export default function TodayPage() {
  const { loading, stories, articles, sources, openStoryInvestigation, triggerLiveCollection, collecting } =
    useIntelligence();

  const m = useMemo(
    () => ({
      total: stories.length,
      breaking: stories.filter((s) => s.is_breaking || s.priority === "CRITICAL").length,
      developing: stories.filter((s) => s.is_developing).length,
      unverified: stories.filter((s) => s.verification_status === "unverified").length,
      official: stories.filter((s) => s.verification_status === "officially_confirmed").length,
      live: stories.filter((s) => s.origin === "live").length,
    }),
    [stories]
  );

  const attention = useMemo(
    () =>
      stories
        .filter((s) => s.is_breaking || s.is_developing || s.priority === "CRITICAL")
        .slice(0, 4),
    [stories]
  );

  const hours = useMemo(() => {
    const b = Array.from({ length: 24 }, () => 0);
    for (const a of articles) {
      const h = Number(
        new Date(a.published_at).toLocaleString("en-US", {
          timeZone: "Indian/Maldives",
          hour: "numeric",
          hour12: false,
        })
      );
      b[h % 24] += 1;
    }
    return { b, max: Math.max(1, ...b) };
  }, [articles]);

  const places = useMemo(() => {
    const c = new Map<string, number>();
    for (const s of stories) {
      if (!s.location_name || s.location_name.startsWith("Maldives (")) continue;
      c.set(s.location_name, (c.get(s.location_name) ?? 0) + 1);
    }
    return [...c.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);
  }, [stories]);

  const greeting = useMemo(() => {
    const h = Number(
      new Date().toLocaleString("en-US", { timeZone: "Indian/Maldives", hour: "numeric", hour12: false })
    );
    return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
  }, []);

  if (loading) {
    return <div className="py-24 text-center text-ink-3">Loading…</div>;
  }

  return (
    <div className="rise space-y-12">
      <section>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{greeting}.</h1>
        <p className="mt-2 max-w-xl text-[17px] text-ink-2">
          {m.total === 0
            ? "Nothing collected yet."
            : `${m.total} stories tracked${m.breaking ? `, ${m.breaking} breaking` : ""}${
                m.developing ? `, ${m.developing} still developing` : ""
              }.`}
        </p>
        {m.live === 0 && (
          <button
            onClick={() => void triggerLiveCollection()}
            disabled={collecting}
            className="mt-5 rounded-full bg-ink px-5 py-2.5 text-[13px] font-medium text-canvas hover:opacity-85 disabled:opacity-50"
          >
            {collecting ? "Fetching…" : "Fetch live news"}
          </button>
        )}
      </section>

      <section className="grid grid-cols-2 gap-x-6 gap-y-6 sm:grid-cols-4">
        <Stat value={m.breaking} label="Breaking" tone={m.breaking ? "text-alert" : undefined} />
        <Stat value={m.developing} label="Developing" />
        <Stat value={m.official} label="Officially confirmed" />
        <Stat value={m.unverified} label="Unverified" />
      </section>

      {attention.length > 0 && (
        <section>
          <h2 className="mb-4 text-xs font-medium text-ink-3">Needs your attention</h2>
          <div className="divide-y divide-line">
            {attention.map((s) => (
              <button
                key={s.id}
                onClick={() => openStoryInvestigation(s.id)}
                className="group block w-full py-5 text-left first:pt-0"
              >
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <PriorityBadge priority={s.priority} />
                  <VerificationBadge status={s.verification_status} compact />
                  <OriginBadge origin={s.origin} />
                  <span className="text-xs text-ink-3">
                    {s.source_count} {s.source_count === 1 ? "source" : "sources"} · {formatMvtShort(s.last_updated_at)}
                  </span>
                </div>
                <h3 className="mt-2 text-xl font-medium leading-snug tracking-tight group-hover:text-accent">
                  {s.headline}
                </h3>
                <p className="mt-1.5 line-clamp-2 text-ink-2">{s.summary}</p>
                <p className="mt-2 text-xs text-ink-3">
                  {s.location_name || "Maldives"} · {s.category}
                </p>
              </button>
            ))}
          </div>
        </section>
      )}

      <section>
        <div className="mb-4 flex items-baseline justify-between">
          <h2 className="text-xs font-medium text-ink-3">Latest</h2>
          <Link href="/feed" className="inline-flex items-center gap-1 text-[13px] text-accent hover:underline">
            Full feed <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="divide-y divide-line">
          {articles.slice(0, 8).map((a) => (
            <button
              key={a.id}
              onClick={() => openStoryInvestigation(a.story_id)}
              className="group flex w-full items-start gap-4 py-3.5 text-left first:pt-0"
            >
              <span className="w-11 shrink-0 pt-0.5 text-xs tabular-nums text-ink-3">
                {formatMvtShort(a.published_at)}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-medium leading-snug group-hover:text-accent">{a.ai_headline}</span>
                <span className="mt-1 flex flex-wrap items-center gap-x-2.5 text-xs text-ink-3">
                  <span>{a.source_name}</span>
                  <VerificationBadge status={a.verification_status} compact />
                  <OriginBadge origin={a.origin} />
                </span>
              </span>
            </button>
          ))}
          {articles.length === 0 && <p className="py-6 text-ink-3">No stories yet.</p>}
        </div>
      </section>

      <section className="grid gap-10 sm:grid-cols-2">
        <div>
          <h2 className="mb-4 text-xs font-medium text-ink-3">Activity today (MVT)</h2>
          <div className="flex h-20 items-end gap-[3px]">
            {hours.b.map((n, h) => (
              <div
                key={h}
                title={`${String(h).padStart(2, "0")}:00 · ${n}`}
                style={{ height: `${Math.max(4, (n / hours.max) * 100)}%` }}
                className={`flex-1 rounded-full ${n ? "bg-accent/70" : "bg-raised"}`}
              />
            ))}
          </div>
          <div className="mt-1.5 flex justify-between text-xs text-ink-3">
            <span>00</span>
            <span>12</span>
            <span>24</span>
          </div>
        </div>

        <div>
          <h2 className="mb-4 text-xs font-medium text-ink-3">Active places</h2>
          {places.length === 0 ? (
            <p className="text-ink-3">No located stories yet.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {places.map(([name, count]) => (
                <Link
                  key={name}
                  href={`/feed?location=${encodeURIComponent(name)}`}
                  className="rounded-full bg-raised px-3 py-1.5 text-[13px] text-ink-2 hover:text-ink"
                >
                  {name.split(" (")[0]} <span className="text-ink-3">{count}</span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      <p className="text-xs text-ink-3">
        {sources.filter((s) => s.enabled).length} sources enabled ·{" "}
        <Link href="/sources" className="hover:underline">
          manage
        </Link>
      </p>
    </div>
  );
}
