"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bookmark,
  ChevronDown,
  Compass,
  FileText,
  Flame,
  GitBranch,
  Home,
  Languages,
  Menu,
  Moon,
  Newspaper,
  Radar,
  RefreshCw,
  Rss,
  Search,
  Settings,
  Sun,
  User,
  X,
} from "lucide-react";
import { useIntelligence } from "@/context/IntelligenceContext";
import { StoryInvestigationDrawer } from "@/components/story/StoryInvestigationDrawer";
import { UI_TEXT } from "@/lib/i18n/translations";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    lang,
    setLang,
    translatingNews,
    collecting,
    triggerLiveCollection,
    notice,
    clearNotice,
    incidents,
    savedStories,
  } = useIntelligence();

  const t = UI_TEXT[lang];

  const PRIMARY = [
    { href: "/", label: t.navToday, icon: Home },
    { href: "/feed", label: t.navFeed, icon: Newspaper },
    { href: "/developing", label: t.navDeveloping, icon: GitBranch },
    { href: "/incidents", label: t.navIncidents, icon: Flame },
    { href: "/briefings", label: t.navBriefings, icon: FileText },
    { href: "/saved", label: t.navSaved, icon: Bookmark },
  ];

  const MORE = [
    { href: "/topics", label: t.navTopics, icon: Radar },
    { href: "/sources", label: t.navSources, icon: Rss },
    { href: "/settings", label: t.navSettings, icon: Settings },
    { href: "/login", label: t.navAccount, icon: User },
  ];

  const [mobileOpen, setMobileOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [dark, setDark] = useState(false);
  const [query, setQuery] = useState("");
  const moreRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setDark(document.documentElement.classList.contains("dark"));
  }, []);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) {
        setMoreOpen(false);
      }
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setMoreOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!notice || notice.tone === "info") return;
    const timer = setTimeout(clearNotice, 5000);
    return () => clearTimeout(timer);
  }, [notice, clearNotice]);

  const toggleTheme = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem("theme", next ? "dark" : "light");
    } catch {
      /* ignore */
    }
  };

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      router.push(`/feed?q=${encodeURIComponent(query.trim())}`);
    }
  };

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);
  const moreActive = MORE.some((m) => isActive(m.href));

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <header className="sticky top-0 z-30 border-b border-line bg-surface/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 sm:px-6">
          {/* Brand */}
          <Link href="/" className="flex shrink-0 items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-ink text-canvas shadow-xs">
              <Compass className="h-4 w-4" />
            </span>
            <div className="leading-tight">
              <div className="dv-headline text-[15px] font-semibold tracking-tight text-ink">
                {t.brandTitle}
              </div>
              <div className="text-[11px] text-ink-3">{t.brandSub}</div>
            </div>
          </Link>

          {/* Primary Navigation */}
          <nav className="ms-2 hidden items-center gap-1 lg:flex">
            {PRIMARY.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);
              const badge =
                item.href === "/incidents" && incidents.length > 0
                  ? incidents.length
                  : item.href === "/saved" && savedStories.length > 0
                  ? savedStories.length
                  : null;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] transition ${
                    active
                      ? "bg-ink font-medium text-canvas shadow-xs"
                      : "text-ink-2 hover:bg-raised hover:text-ink"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{item.label}</span>
                  {badge !== null && (
                    <span
                      className={`rounded-full px-1.5 text-[10px] font-semibold ${
                        active ? "bg-canvas/20 text-canvas" : "bg-raised text-ink-2"
                      }`}
                    >
                      {badge}
                    </span>
                  )}
                </Link>
              );
            })}

            {/* More Dropdown */}
            <div className="relative" ref={moreRef}>
              <button
                onClick={() => setMoreOpen((v) => !v)}
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[13px] transition ${
                  moreActive
                    ? "bg-raised font-medium text-ink"
                    : "text-ink-2 hover:bg-raised hover:text-ink"
                }`}
              >
                {t.navMore} <ChevronDown className="h-3.5 w-3.5" />
              </button>
              {moreOpen && (
                <div className="rise absolute start-0 top-full mt-2 w-56 rounded-2xl border border-line bg-surface p-1.5 shadow-lg">
                  {MORE.map((m) => {
                    const Icon = m.icon;
                    return (
                      <Link
                        key={m.href}
                        href={m.href}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] text-ink-2 hover:bg-raised hover:text-ink"
                      >
                        <Icon className="h-4 w-4 text-ink-3" />
                        <span>{m.label}</span>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          </nav>

          {/* Right Utilities */}
          <div className="ms-auto flex items-center gap-2">
            {/* Search */}
            <form onSubmit={submitSearch} className="relative hidden xl:block">
              <Search className="pointer-events-none absolute start-3 top-2.5 h-3.5 w-3.5 text-ink-3" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t.searchPlaceholder}
                className="w-36 rounded-full border border-line bg-canvas py-1.5 ps-9 pe-3 text-[13px] placeholder:text-ink-3 focus:w-48 focus:bg-surface"
                style={{ transition: "width 0.2s ease, background-color 0.15s ease" }}
              />
            </form>

            {/* Bilingual EN / ދިވެހި Radio Switcher */}
            <div
              role="radiogroup"
              aria-label="Site language"
              className="inline-flex items-center rounded-full border border-line bg-canvas p-0.5 text-xs"
            >
              <button
                type="button"
                role="radio"
                aria-checked={lang === "en"}
                onClick={() => setLang("en")}
                className={`rounded-full px-2.5 py-1 font-medium transition ${
                  lang === "en"
                    ? "bg-ink text-canvas shadow-2xs"
                    : "text-ink-2 hover:text-ink"
                }`}
              >
                EN
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={lang === "dv"}
                onClick={() => setLang("dv")}
                className={`rounded-full px-2.5 py-1 font-medium transition ${
                  lang === "dv"
                    ? "bg-ink text-canvas shadow-2xs"
                    : "text-ink-2 hover:text-ink"
                }`}
              >
                ދިވެހި
              </button>
            </div>

            {/* Refresh */}
            <button
              onClick={() => void triggerLiveCollection()}
              disabled={collecting}
              title={t.refresh}
              className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1.5 text-[13px] font-medium text-ink shadow-2xs hover:bg-raised disabled:opacity-50"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 text-accent ${collecting ? "animate-spin" : ""}`}
              />
              <span className="hidden sm:inline">
                {collecting ? t.syncing : t.refresh}
              </span>
            </button>

            {/* Theme Toggle */}
            <button
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="rounded-full border border-line bg-surface p-2 text-ink-2 hover:bg-raised hover:text-ink"
            >
              {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {/* Mobile Menu */}
            <button
              onClick={() => setMobileOpen(true)}
              aria-label="Menu"
              className="rounded-full border border-line bg-surface p-2 text-ink-2 hover:bg-raised lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="absolute inset-0 bg-black/30 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
          />
          <div className="rise absolute end-0 top-0 h-full w-72 overflow-y-auto border-s border-line bg-surface p-5 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <span className="text-[15px] font-semibold">{t.brandTitle}</span>
              <button
                onClick={() => setMobileOpen(false)}
                aria-label="Close"
                className="rounded-full p-2 hover:bg-raised"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={submitSearch} className="mb-4">
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t.searchPlaceholder}
                className="w-full rounded-full border border-line bg-canvas px-4 py-2 text-[13px]"
              />
            </form>
            <div className="space-y-1">
              {[...PRIMARY, ...MORE].map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-[14px] ${
                      isActive(item.href)
                        ? "bg-ink font-medium text-canvas"
                        : "text-ink-2 hover:bg-raised hover:text-ink"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      )}

      <main className="mx-auto max-w-6xl px-4 py-7 sm:px-6 sm:py-9">{children}</main>

      {/* Translating Live News Indicator */}
      {translatingNews && (
        <div className="rise fixed bottom-5 start-1/2 z-40 -translate-x-1/2 px-4">
          <div className="flex items-center gap-2.5 rounded-full border border-accent/40 bg-surface px-4 py-2 text-xs font-medium text-ink shadow-lg">
            <Languages className="h-4 w-4 animate-pulse text-accent" />
            <span>{t.translating}</span>
          </div>
        </div>
      )}

      {/* Floating Status Toast */}
      {notice && !translatingNews && (
        <div className="rise fixed bottom-5 start-1/2 z-40 -translate-x-1/2 px-4">
          <div
            className={`flex max-w-md items-center gap-3 rounded-full border bg-surface py-2 ps-4 pe-2 text-[13px] shadow-lg ${
              notice.tone === "error"
                ? "border-rose-300 dark:border-rose-800"
                : "border-line"
            }`}
          >
            <span
              className={
                notice.tone === "error"
                  ? "text-rose-700 dark:text-rose-300"
                  : "text-ink-2"
              }
            >
              {notice.message}
            </span>
            <button
              onClick={clearNotice}
              aria-label="Dismiss"
              className="rounded-full p-1.5 text-ink-3 hover:bg-raised"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      <StoryInvestigationDrawer />
    </div>
  );
}
