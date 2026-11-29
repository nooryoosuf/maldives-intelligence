"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ChevronDown,
  Menu,
  Moon,
  RefreshCw,
  Search,
  Sun,
  X,
} from "lucide-react";
import { useIntelligence } from "@/context/IntelligenceContext";
import { StoryInvestigationDrawer } from "@/components/story/StoryInvestigationDrawer";

const PRIMARY = [
  { href: "/", label: "Today" },
  { href: "/feed", label: "Feed" },
  { href: "/developing", label: "Developing" },
  { href: "/incidents", label: "Incidents" },
  { href: "/map", label: "Map" },
  { href: "/briefings", label: "Briefings" },
  { href: "/saved", label: "Saved" },
];

const MORE = [
  { href: "/topics", label: "Topics" },
  { href: "/sources", label: "Sources" },
  { href: "/settings", label: "Telegram & settings" },
  { href: "/login", label: "Account" },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    collecting,
    triggerLiveCollection,
    originFilter,
    setOriginFilter,
    notice,
    clearNotice,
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
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) setMoreOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setMoreOpen(false);
  }, [pathname]);

  // Auto-dismiss notices
  useEffect(() => {
    if (!notice || notice.tone === "info") return;
    const t = setTimeout(clearNotice, 6000);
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
    if (query.trim()) router.push(`/feed?q=${encodeURIComponent(query.trim())}`);
  };

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));
  const moreActive = MORE.some((m) => isActive(m.href));

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <header className="sticky top-0 z-30 border-b border-line/70 bg-canvas/85 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-5xl items-center gap-4 px-4 sm:px-6">
          <Link href="/" className="shrink-0 text-[15px] font-semibold tracking-tight">
            Maldives <span className="text-ink-3">Intelligence</span>
          </Link>

          <nav className="ml-2 hidden items-center gap-0.5 lg:flex">
            {PRIMARY.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-full px-3 py-1.5 text-[13px] ${
                  isActive(item.href)
                    ? "bg-raised font-medium text-ink"
                    : "text-ink-2 hover:text-ink"
                }`}
              >
                {item.label}
              </Link>
            ))}
            <div className="relative" ref={moreRef}>
              <button
                onClick={() => setMoreOpen((v) => !v)}
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[13px] ${
                  moreActive ? "bg-raised font-medium text-ink" : "text-ink-2 hover:text-ink"
                }`}
              >
                More <ChevronDown className="h-3 w-3" />
              </button>
              {moreOpen && (
                <div className="rise absolute left-0 top-full mt-2 w-52 rounded-2xl border border-line bg-surface p-1.5 shadow-lg">
                  {MORE.map((m) => (
                    <Link
                      key={m.href}
                      href={m.href}
                      className="block rounded-xl px-3 py-2 text-[13px] text-ink-2 hover:bg-raised hover:text-ink"
                    >
                      {m.label}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </nav>

          <div className="ml-auto flex items-center gap-1.5">
            <form onSubmit={submitSearch} className="relative hidden md:block">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-ink-3" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search"
                className="w-36 rounded-full border border-line py-1.5 pl-9 pr-3 text-[13px] placeholder:text-ink-3 focus:w-56"
                style={{ transition: "width 0.2s ease, border-color 0.15s, box-shadow 0.15s" }}
              />
            </form>

            <select
              value={originFilter}
              onChange={(e) => setOriginFilter(e.target.value as "all" | "live" | "demo")}
              aria-label="Data origin"
              className="hidden rounded-full border border-line py-1.5 pl-3 pr-2 text-[13px] text-ink-2 sm:block"
            >
              <option value="all">All data</option>
              <option value="live">Live only</option>
              <option value="demo">Demo only</option>
            </select>

            <button
              onClick={() => void triggerLiveCollection()}
              disabled={collecting}
              title="Fetch the latest from all enabled sources"
              className="inline-flex items-center gap-1.5 rounded-full bg-ink px-3.5 py-1.5 text-[13px] font-medium text-canvas hover:opacity-85 disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${collecting ? "animate-spin" : ""}`} />
              <span className="hidden sm:inline">{collecting ? "Fetching…" : "Refresh"}</span>
            </button>

            <button
              onClick={toggleTheme}
              aria-label="Toggle dark mode"
              className="rounded-full p-2 text-ink-2 hover:bg-raised hover:text-ink"
            >
              {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <button
              onClick={() => setMobileOpen(true)}
              aria-label="Menu"
              className="rounded-full p-2 text-ink-2 hover:bg-raised lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/30" onClick={() => setMobileOpen(false)} />
          <div className="rise absolute right-0 top-0 h-full w-72 overflow-y-auto bg-surface p-5 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <span className="text-[15px] font-semibold">Menu</span>
              <button onClick={() => setMobileOpen(false)} aria-label="Close" className="rounded-full p-2 hover:bg-raised">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={submitSearch} className="mb-4">
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search stories"
                className="w-full rounded-full border border-line px-4 py-2 text-[13px]"
              />
            </form>
            <div className="space-y-0.5">
              {[...PRIMARY, ...MORE].map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`block rounded-xl px-3 py-2.5 text-[15px] ${
                    isActive(item.href) ? "bg-raised font-medium" : "text-ink-2"
                  }`}
                >
                  {item.label}
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">{children}</main>

      {/* Floating status toast */}
      {notice && (
        <div className="rise fixed bottom-5 left-1/2 z-40 -translate-x-1/2 px-4">
          <div
            className={`flex max-w-md items-center gap-3 rounded-full border bg-surface py-2 pl-4 pr-2 text-[13px] shadow-lg ${
              notice.tone === "error" ? "border-rose-300 dark:border-rose-800" : "border-line"
            }`}
          >
            <span className={notice.tone === "error" ? "text-rose-700 dark:text-rose-300" : "text-ink-2"}>
              {notice.message}
            </span>
            <button onClick={clearNotice} aria-label="Dismiss" className="rounded-full p-1.5 text-ink-3 hover:bg-raised">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      <StoryInvestigationDrawer />
    </div>
  );
}
