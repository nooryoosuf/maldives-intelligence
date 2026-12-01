"use client";

import React from "react";
import {
  ArrowUpRight,
  Bookmark,
  BookmarkCheck,
  Clock,
  ExternalLink,
  Layers,
  MapPin,
  X,
} from "lucide-react";
import type { Article, Story } from "@/types/intelligence";
import {
  PriorityBadge,
  VerificationBadge,
} from "@/components/ui/Badges";
import {
  CategoryTag,
  getCategoryTheme,
  SourceAvatar,
} from "@/components/ui/CategoryVisuals";
import { useIntelligence } from "@/context/IntelligenceContext";
import {
  formatRelativeTimeLocalized,
  getCategoryLabel,
  UI_TEXT,
} from "@/lib/i18n/translations";

interface StoryCardProps {
  story?: Story;
  article?: Article;
  variant?: "hero" | "card" | "compact";
  isBookmarked?: boolean;
  onInvestigate: (storyId: string) => void;
  onBookmark?: (storyId: string) => void;
  onDismiss?: () => void;
}

export function StoryCard({
  story,
  article,
  variant = "card",
  isBookmarked = false,
  onInvestigate,
  onBookmark,
  onDismiss,
}: StoryCardProps) {
  const { lang } = useIntelligence();
  const t = UI_TEXT[lang];

  const storyId = article?.story_id ?? story?.id ?? "";
  const headlineEn = article?.ai_headline ?? story?.headline ?? "";
  const summaryEn = article?.ai_summary ?? story?.summary ?? "";
  const headline =
    lang === "dv"
      ? article?.headline_dv || story?.headline_dv || headlineEn
      : headlineEn;
  const summary =
    lang === "dv"
      ? article?.summary_dv || story?.summary_dv || summaryEn
      : summaryEn;
  const category = article?.category ?? story?.category ?? "General News";
  const verification =
    article?.verification_status ?? story?.verification_status ?? "reported";
  const priority = article?.priority ?? story?.priority ?? "GENERAL";
  const imageUrl = article?.image_url ?? story?.image_url ?? null;
  const locationName = article?.location_name ?? story?.location_name ?? null;
  const timestamp = article?.published_at ?? story?.last_updated_at ?? "";
  const sourceName =
    article?.source_name ??
    story?.timeline.at(-1)?.source_name ??
    "Live Feed";
  const sourceUrl = article?.url ?? story?.timeline.at(-1)?.url ?? null;
  const sourceCount = story?.source_count ?? 1;
  const isDv = article?.language === "dv";

  const theme = getCategoryTheme(category);
  const CatIcon = theme.icon;

  if (variant === "hero") {
    return (
      <article className="group relative overflow-hidden rounded-2xl border border-line bg-surface shadow-[0_1px_3px_rgba(0,0,0,0.03)] transition-all duration-200 hover:border-ink-3/50 hover:shadow-md">
        <div className="grid grid-cols-1 lg:grid-cols-12">
          {/* Visual Media / Editorial Banner */}
          <div className="relative min-h-[220px] lg:col-span-5 lg:min-h-[290px] overflow-hidden bg-raised">
            {imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={imageUrl}
                alt={headline}
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
              />
            ) : (
              <div
                className={`flex h-full w-full flex-col justify-between bg-gradient-to-br ${theme.softWash} p-6`}
              >
                <div className={`inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-line/70 ${theme.iconBg} shadow-xs`}>
                  <CatIcon className="h-6 w-6" />
                </div>
                <div className="space-y-1">
                  <div className="text-xs font-medium text-ink-3">{t.leadStory}</div>
                  <div className="text-sm font-medium text-ink-2">{sourceName}</div>
                </div>
              </div>
            )}
            <div className={`absolute inset-x-0 top-0 h-1 ${theme.accentBar}`} />
          </div>

          {/* Editorial Content */}
          <div className="flex flex-col justify-between p-6 sm:p-7 lg:col-span-7">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <CategoryTag category={category} />
                <PriorityBadge priority={priority} />
                <VerificationBadge status={verification} compact />
                {sourceCount > 1 && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-line bg-raised px-2.5 py-0.5 text-xs font-medium text-ink-2">
                    <Layers className="h-3 w-3 text-accent" />
                    {sourceCount} sources
                  </span>
                )}
              </div>

              <h2 className="mt-4 text-2xl font-semibold leading-snug tracking-tight text-ink sm:text-[26px]">
                <button
                  onClick={() => onInvestigate(storyId)}
                  className="text-left hover:text-accent"
                >
                  {headline}
                </button>
              </h2>

              <p className="mt-3 line-clamp-3 text-[15px] leading-relaxed text-ink-2">
                {summary}
              </p>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
              <div className="flex flex-wrap items-center gap-3 text-xs text-ink-2">
                <span className="inline-flex items-center gap-2 font-medium text-ink">
                  <SourceAvatar name={sourceName} />
                  {sourceName}
                </span>
                {locationName && !locationName.startsWith("Maldives (") && (
                  <span className="inline-flex items-center gap-1 text-ink-3">
                    <MapPin className="h-3.5 w-3.5" />
                    {locationName}
                  </span>
                )}
                <span className="inline-flex items-center gap-1 text-ink-3">
                  <Clock className="h-3.5 w-3.5" />
                  {formatRelativeTimeLocalized(timestamp, lang)}
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                {onBookmark && (
                  <button
                    onClick={() => onBookmark(storyId)}
                    aria-label={isBookmarked ? "Remove bookmark" : "Save story"}
                    className={`rounded-full border p-2 transition ${
                      isBookmarked
                        ? "border-accent/40 bg-accent/10 text-accent"
                        : "border-line bg-surface text-ink-3 hover:border-ink-3/40 hover:text-ink"
                    }`}
                  >
                    {isBookmarked ? (
                      <BookmarkCheck className="h-4 w-4" />
                    ) : (
                      <Bookmark className="h-4 w-4" />
                    )}
                  </button>
                )}
                {sourceUrl && (
                  <a
                    href={sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Open original source"
                    className="rounded-full border border-line bg-surface p-2 text-ink-3 hover:border-ink-3/40 hover:text-ink"
                  >
                    <ExternalLink className="h-4 w-4" />
                  </a>
                )}
                <button
                  onClick={() => onInvestigate(storyId)}
                  className="inline-flex items-center gap-1 rounded-full bg-ink px-4 py-2 text-xs font-medium text-canvas hover:opacity-90"
                >
                  {t.inspect} <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </article>
    );
  }

  if (variant === "compact") {
    return (
      <article className="group flex items-start gap-3.5 rounded-xl border border-line bg-surface p-3.5 transition-all hover:border-ink-3/50 hover:shadow-sm">
        <div
          className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-line/60 ${theme.iconBg}`}
        >
          <CatIcon className="h-4 w-4" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 text-[11px] text-ink-3">
            <span className="font-medium text-ink-2">{sourceName}</span>
            <span>·</span>
            <span>{formatRelativeTimeLocalized(timestamp, lang)}</span>
            <VerificationBadge status={verification} compact />
          </div>
          <h3 className="mt-1 line-clamp-2 text-[14px] font-medium leading-snug text-ink">
            <button
              onClick={() => onInvestigate(storyId)}
              className="text-left group-hover:text-accent"
            >
              {headline}
            </button>
          </h3>
        </div>
      </article>
    );
  }

  // Default: rich editorial visual card
  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-[0_1px_2px_rgba(0,0,0,0.025)] transition-all duration-200 hover:-translate-y-0.5 hover:border-ink-3/50 hover:shadow-md">
      {/* Top Visual Media or Accent Strip */}
      {imageUrl ? (
        <div className="relative h-44 w-full overflow-hidden bg-raised">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={imageUrl}
            alt={headline}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
          <div className="absolute left-3 top-3 flex items-center gap-1.5">
            <span className="rounded-full bg-surface/92 px-2.5 py-0.5 text-[11px] font-medium text-ink shadow-xs backdrop-blur-sm">
              {getCategoryLabel(category, lang)}
            </span>
          </div>
        </div>
      ) : (
        <div className={`h-1.5 w-full ${theme.accentBar} opacity-80`} />
      )}

      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          {/* Tags Row */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {!imageUrl && <CategoryTag category={category} size="xs" />}
              <PriorityBadge priority={priority} />
              <VerificationBadge status={verification} compact />
              {isDv && (
                <span className="rounded-full border border-line bg-raised px-2 py-0.5 text-[11px] text-ink-2">
                  Dhivehi
                </span>
              )}
            </div>

            {onDismiss && (
              <button
                onClick={onDismiss}
                aria-label="Dismiss story"
                className="rounded-full p-1 text-ink-3 opacity-0 transition hover:bg-raised hover:text-ink group-hover:opacity-100"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Headline & Summary */}
          <h3 className="mt-3 text-[16px] font-semibold leading-snug tracking-tight text-ink">
            <button
              onClick={() => onInvestigate(storyId)}
              className="text-left hover:text-accent"
            >
              {headline}
            </button>
          </h3>

          <p className="mt-2 line-clamp-2 text-[13.5px] leading-relaxed text-ink-2">
            {summary}
          </p>
        </div>

        {/* Footer Attribution & Quick Actions */}
        <div className="mt-5 flex items-center justify-between gap-2 border-t border-line/80 pt-3.5">
          <div className="flex min-w-0 items-center gap-2 text-xs text-ink-3">
            <SourceAvatar name={sourceName} />
            <div className="min-w-0">
              <div className="truncate font-medium text-ink-2">{sourceName}</div>
              <div className="flex items-center gap-1.5 text-[11px] text-ink-3">
                <span>{formatRelativeTimeLocalized(timestamp, lang)}</span>
                {locationName && !locationName.startsWith("Maldives (") && (
                  <>
                    <span>·</span>
                    <span className="truncate">{locationName.split(" (")[0]}</span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            {sourceCount > 1 && (
              <span
                title={`${sourceCount} linked sources`}
                className="inline-flex items-center gap-1 rounded-full bg-raised px-2 py-1 text-[11px] font-medium text-ink-2"
              >
                <Layers className="h-3 w-3 text-accent" />
                {sourceCount}
              </span>
            )}
            {onBookmark && (
              <button
                onClick={() => onBookmark(storyId)}
                aria-label={isBookmarked ? "Remove bookmark" : "Save story"}
                className={`rounded-full p-1.5 transition ${
                  isBookmarked
                    ? "bg-accent/10 text-accent"
                    : "text-ink-3 hover:bg-raised hover:text-ink"
                }`}
              >
                {isBookmarked ? (
                  <BookmarkCheck className="h-4 w-4" />
                ) : (
                  <Bookmark className="h-4 w-4" />
                )}
              </button>
            )}
            {sourceUrl && (
              <a
                href={sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Open original source"
                className="rounded-full p-1.5 text-ink-3 hover:bg-raised hover:text-ink"
              >
                <ExternalLink className="h-4 w-4" />
              </a>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
