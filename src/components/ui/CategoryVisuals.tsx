"use client";

import React from "react";
import {
  AlertTriangle,
  Building2,
  Compass,
  Fish,
  Globe2,
  GraduationCap,
  HeartPulse,
  Landmark,
  Newspaper,
  Plane,
  Shield,
  ShieldAlert,
  TrendingUp,
  Waves,
} from "lucide-react";
import type { StoryCategory } from "@/types/intelligence";
import { useIntelligence } from "@/context/IntelligenceContext";
import { getCategoryLabel } from "@/lib/i18n/translations";

export interface CategoryTheme {
  icon: React.ElementType;
  pillBg: string;
  pillText: string;
  pillBorder: string;
  accentBar: string;
  softWash: string;
  iconBg: string;
}

const DEFAULT_THEME: CategoryTheme = {
  icon: Newspaper,
  pillBg: "bg-stone-100 dark:bg-stone-800/70",
  pillText: "text-stone-700 dark:text-stone-300",
  pillBorder: "border-stone-200/80 dark:border-stone-700/70",
  accentBar: "bg-stone-400 dark:bg-stone-500",
  softWash: "from-stone-100/80 to-transparent dark:from-stone-800/30",
  iconBg: "bg-stone-100 text-stone-600 dark:bg-stone-800 dark:text-stone-300",
};

export const CATEGORY_THEMES: Record<StoryCategory, CategoryTheme> = {
  Politics: {
    icon: Landmark,
    pillBg: "bg-indigo-50 dark:bg-indigo-950/50",
    pillText: "text-indigo-700 dark:text-indigo-300",
    pillBorder: "border-indigo-200/80 dark:border-indigo-800/60",
    accentBar: "bg-indigo-500",
    softWash: "from-indigo-50/90 to-transparent dark:from-indigo-950/35",
    iconBg: "bg-indigo-50 text-indigo-600 dark:bg-indigo-950/70 dark:text-indigo-300",
  },
  Incidents: {
    icon: ShieldAlert,
    pillBg: "bg-orange-50 dark:bg-orange-950/50",
    pillText: "text-orange-700 dark:text-orange-300",
    pillBorder: "border-orange-200/80 dark:border-orange-800/60",
    accentBar: "bg-orange-500",
    softWash: "from-orange-50/90 to-transparent dark:from-orange-950/35",
    iconBg: "bg-orange-50 text-orange-600 dark:bg-orange-950/70 dark:text-orange-300",
  },
  Economy: {
    icon: TrendingUp,
    pillBg: "bg-emerald-50 dark:bg-emerald-950/50",
    pillText: "text-emerald-700 dark:text-emerald-300",
    pillBorder: "border-emerald-200/80 dark:border-emerald-800/60",
    accentBar: "bg-emerald-500",
    softWash: "from-emerald-50/90 to-transparent dark:from-emerald-950/35",
    iconBg: "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/70 dark:text-emerald-300",
  },
  Tourism: {
    icon: Compass,
    pillBg: "bg-cyan-50 dark:bg-cyan-950/50",
    pillText: "text-cyan-700 dark:text-cyan-300",
    pillBorder: "border-cyan-200/80 dark:border-cyan-800/60",
    accentBar: "bg-cyan-500",
    softWash: "from-cyan-50/90 to-transparent dark:from-cyan-950/35",
    iconBg: "bg-cyan-50 text-cyan-600 dark:bg-cyan-950/70 dark:text-cyan-300",
  },
  Environment: {
    icon: Waves,
    pillBg: "bg-teal-50 dark:bg-teal-950/50",
    pillText: "text-teal-700 dark:text-teal-300",
    pillBorder: "border-teal-200/80 dark:border-teal-800/60",
    accentBar: "bg-teal-500",
    softWash: "from-teal-50/90 to-transparent dark:from-teal-950/35",
    iconBg: "bg-teal-50 text-teal-600 dark:bg-teal-950/70 dark:text-teal-300",
  },
  "Aviation & Transport": {
    icon: Plane,
    pillBg: "bg-sky-50 dark:bg-sky-950/50",
    pillText: "text-sky-700 dark:text-sky-300",
    pillBorder: "border-sky-200/80 dark:border-sky-800/60",
    accentBar: "bg-sky-500",
    softWash: "from-sky-50/90 to-transparent dark:from-sky-950/35",
    iconBg: "bg-sky-50 text-sky-600 dark:bg-sky-950/70 dark:text-sky-300",
  },
  "Police & Safety": {
    icon: AlertTriangle,
    pillBg: "bg-amber-50 dark:bg-amber-950/50",
    pillText: "text-amber-700 dark:text-amber-300",
    pillBorder: "border-amber-200/80 dark:border-amber-800/60",
    accentBar: "bg-amber-500",
    softWash: "from-amber-50/90 to-transparent dark:from-amber-950/35",
    iconBg: "bg-amber-50 text-amber-600 dark:bg-amber-950/70 dark:text-amber-300",
  },
  Health: {
    icon: HeartPulse,
    pillBg: "bg-rose-50 dark:bg-rose-950/50",
    pillText: "text-rose-700 dark:text-rose-300",
    pillBorder: "border-rose-200/80 dark:border-rose-800/60",
    accentBar: "bg-rose-500",
    softWash: "from-rose-50/90 to-transparent dark:from-rose-950/35",
    iconBg: "bg-rose-50 text-rose-600 dark:bg-rose-950/70 dark:text-rose-300",
  },
  Education: {
    icon: GraduationCap,
    pillBg: "bg-violet-50 dark:bg-violet-950/50",
    pillText: "text-violet-700 dark:text-violet-300",
    pillBorder: "border-violet-200/80 dark:border-violet-800/60",
    accentBar: "bg-violet-500",
    softWash: "from-violet-50/90 to-transparent dark:from-violet-950/35",
    iconBg: "bg-violet-50 text-violet-600 dark:bg-violet-950/70 dark:text-violet-300",
  },
  Fisheries: {
    icon: Fish,
    pillBg: "bg-blue-50 dark:bg-blue-950/50",
    pillText: "text-blue-700 dark:text-blue-300",
    pillBorder: "border-blue-200/80 dark:border-blue-800/60",
    accentBar: "bg-blue-500",
    softWash: "from-blue-50/90 to-transparent dark:from-blue-950/35",
    iconBg: "bg-blue-50 text-blue-600 dark:bg-blue-950/70 dark:text-blue-300",
  },
  Infrastructure: {
    icon: Building2,
    pillBg: "bg-slate-100 dark:bg-slate-800/70",
    pillText: "text-slate-700 dark:text-slate-300",
    pillBorder: "border-slate-200 dark:border-slate-700",
    accentBar: "bg-slate-500",
    softWash: "from-slate-100/80 to-transparent dark:from-slate-800/35",
    iconBg: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
  },
  "International Relations": {
    icon: Globe2,
    pillBg: "bg-blue-50 dark:bg-blue-950/50",
    pillText: "text-blue-700 dark:text-blue-300",
    pillBorder: "border-blue-200/80 dark:border-blue-800/60",
    accentBar: "bg-blue-500",
    softWash: "from-blue-50/90 to-transparent dark:from-blue-950/35",
    iconBg: "bg-blue-50 text-blue-600 dark:bg-blue-950/70 dark:text-blue-300",
  },
  "Regional Security": {
    icon: Shield,
    pillBg: "bg-red-50 dark:bg-red-950/50",
    pillText: "text-red-700 dark:text-red-300",
    pillBorder: "border-red-200/80 dark:border-red-800/60",
    accentBar: "bg-red-500",
    softWash: "from-red-50/90 to-transparent dark:from-red-950/35",
    iconBg: "bg-red-50 text-red-600 dark:bg-red-950/70 dark:text-red-300",
  },
  "General News": DEFAULT_THEME,
};

export function getCategoryTheme(category: string): CategoryTheme {
  return CATEGORY_THEMES[category as StoryCategory] ?? DEFAULT_THEME;
}

export function CategoryTag({
  category,
  size = "sm",
}: {
  category: string;
  size?: "xs" | "sm";
}) {
  const { lang } = useIntelligence();
  const theme = getCategoryTheme(category);
  const Icon = theme.icon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-medium ${theme.pillBg} ${theme.pillText} ${theme.pillBorder} ${
        size === "xs" ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-0.5 text-xs"
      }`}
    >
      <Icon className={size === "xs" ? "h-3 w-3" : "h-3.5 w-3.5"} />
      <span>{getCategoryLabel(category, lang)}</span>
    </span>
  );
}

export function SourceAvatar({ name }: { name: string }) {
  const letters = name
    .replace(/\(.*?\)/g, "")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || "")
    .join("");
  return (
    <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-line bg-raised text-[10px] font-semibold text-ink-2">
      {letters || "MV"}
    </span>
  );
}
