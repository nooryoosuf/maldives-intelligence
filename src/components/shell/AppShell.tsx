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

const PRIMARY = [
  { href: "/", label: "Today", icon: Home },
  { href: "/feed", label: "Feed", icon: Newspaper },
  { href: "/developing", label: "Developing", icon: GitBranch },
  { href: "/incidents", label: "Incidents", icon: Flame },
  { href: "/briefings", label: "Briefings", icon: FileText },
  { href: "/saved", label: "Saved", icon: Bookmark },
];

const MORE = [
  { href: "/topics", label: "Topics & Keywords", icon: Radar },
  { href: "/sources", label: "Sources", icon: Rss },
  { href: "/settings", label: "Telegram & Settings", icon: Settings },
  { href: "/login", label: "Account", icon: User },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    collecting,
    triggerLiveCollection,
    notice,
    clearNotice,
    incidents,
    savedStories,
  } = useIntelligence();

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
    const t = setTimeout(clearNotice, 5000);
    return () => clearTimeout(t);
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
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4 sm:px-6">
          {/* Brand */}
          <Link href="/" className="flex shrink-0 items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-ink text-canvas shadow-xs">
              <Compass className="h-4 w-4" />
            </span>
            <div className="leading-tight">
              <div className="text-[14px] font-semibold tracking-tight text-ink">
                Maldives Intel
              </div>
              <div className="text-[11px] text-ink-3">Newsroom Desk</div>
            </div>
          </Link>

          {/* Primary Navigation */}
          <nav className="ml-3 hidden items-center gap-1 lg:flex">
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
                      className={`ml-0.5 rounded-full px-1.5 py-0.2 text-[10px] font-semibold ${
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
                More <ChevronDown className="h-3.5 w-3.5" />
              </button>
              {moreOpen && (
                <div className="rise absolute left-0 top-full mt-2 w-56 rounded-2xl border border-line bg-surface p-1.5 shadow-lg">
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
          <div className="ml-auto flex items-center gap-2">
            <form onSubmit={submitSearch} className="relative hidden md:block">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-ink-3" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search news..."
                className="w-40 rounded-full border border-line bg-canvas py-1.5 pl-9 pr-3 text-[13px] placeholder:text-ink-3 focus:w-56 focus:bg-surface"
                style={{ transition: "width 0.2s ease, background-color 0.15s ease" }}
              />
            </form>

            <button
              onClick={() => void triggerLiveCollection()}
              disabled={collecting}
              title="Collect latest live stories from active sources"
              className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3.5 py-1.5 text-[13px] font-medium text-ink shadow-2xs hover:bg-raised disabled:opacity-50"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 text-accent ${collecting ? "animate-spin" : ""}`}
              />
              <span className="hidden sm:inline">
                {collecting ? "Syncing…" : "Refresh"}
              </span>
            </button>

            <button
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="rounded-full border border-line bg-surface p-2 text-ink-2 hover:bg-raised hover:text-ink"
            >
              {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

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
          <div className="rise absolute right-0 top-0 h-full w-72 overflow-y-auto border-l border-line bg-surface p-5 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <span className="text-[15px] font-semibold">Navigation</span>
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
                placeholder="Search stories..."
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

      {/* Floating Status Toast */}
      {notice && (
        <div className="rise fixed bottom-5 left-1/2 z-40 -translate-x-1/2 px-4">
          <div
            className={`flex max-w-md items-center gap-3 rounded-full border bg-surface py-2 pl-4 pr-2 text-[13px] shadow-lg ${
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
