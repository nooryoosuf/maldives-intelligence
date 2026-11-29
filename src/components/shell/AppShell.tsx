"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  AlertOctagon,
  Bookmark,
  Compass,
  Database,
  FileSpreadsheet,
  GitBranch,
  Globe2,
  KeyRound,
  LayoutDashboard,
  Map as MapIcon,
  Menu,
  Newspaper,
  Radar,
  RefreshCw,
  Rss,
  Search,
  Send,
  Settings,
  X,
} from "lucide-react";
import { useIntelligence } from "@/context/IntelligenceContext";
import { StoryInvestigationDrawer } from "@/components/story/StoryInvestigationDrawer";

const NAV_ITEMS = [
  { href: "/", label: "Overview Desk", icon: LayoutDashboard, section: "COMMAND" },
  { href: "/feed", label: "Live Intelligence Feed", icon: Newspaper, section: "COMMAND" },
  { href: "/incidents", label: "Incident Monitor", icon: AlertOctagon, section: "COMMAND" },
  { href: "/map", label: "Maldives Intel Map", icon: MapIcon, section: "COMMAND" },
  { href: "/developing", label: "Developing Stories", icon: GitBranch, section: "ANALYSIS" },
  { href: "/briefings", label: "Daily Briefings", icon: FileSpreadsheet, section: "ANALYSIS" },
  { href: "/saved", label: "Saved & Research", icon: Bookmark, section: "ANALYSIS" },
  { href: "/topics", label: "Topics & Monitoring", icon: Radar, section: "COLLECTION" },
  { href: "/sources", label: "Sources Management", icon: Rss, section: "COLLECTION" },
  { href: "/settings", label: "Telegram & API Status", icon: Settings, section: "SYSTEM" },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    collecting,
    triggerLiveCollection,
    originFilter,
    setOriginFilter,
    stories,
    incidents,
    savedStories,
    systemStatus,
    notice,
    clearNotice,
  } = useIntelligence();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [mvtClock, setMvtClock] = useState("");
  const [quickSearch, setQuickSearch] = useState("");

  useEffect(() => {
    const updateClock = () => {
      setMvtClock(
        new Date().toLocaleTimeString("en-GB", {
          timeZone: "Indian/Maldives",
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: false,
        })
      );
    };
    updateClock();
    const timer = setInterval(updateClock, 1000);
    return () => clearInterval(timer);
  }, []);

  const handleQuickSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickSearch.trim()) return;
    router.push(`/feed?q=${encodeURIComponent(quickSearch.trim())}`);
  };

  const breakingCount = stories.filter((s) => s.is_breaking || s.priority === "CRITICAL").length;
  const developingCount = stories.filter((s) => s.is_developing).length;
  const liveStoryCount = stories.filter((s) => s.origin === "live").length;

  const sections = ["COMMAND", "ANALYSIS", "COLLECTION", "SYSTEM"] as const;

  return (
    <div className="flex min-h-screen bg-[#080c14] text-[#e6edf7]">
      {/* Mobile Sidebar Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Left Newsroom Navigation Rail */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-60 flex-col border-r border-[#1c273d] bg-[#0b101c] transition-transform lg:static lg:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Brand Masthead */}
        <div className="flex h-14 items-center justify-between border-b border-[#1c273d] px-4">
          <Link href="/" className="flex items-center gap-2.5" onClick={() => setMobileOpen(false)}>
            <div className="flex h-7 w-7 items-center justify-center rounded border border-cyan-500/40 bg-cyan-950/50 text-cyan-400">
              <Compass className="h-4 w-4" />
            </div>
            <div className="leading-tight">
              <div className="text-xs font-bold tracking-wide text-slate-100 uppercase">
                Maldives Intel
              </div>
              <div className="font-mono text-[10px] text-slate-400">
                OSINT & News Desk
              </div>
            </div>
          </Link>
          <button
            onClick={() => setMobileOpen(false)}
            className="rounded p-1 text-slate-400 hover:text-white lg:hidden"
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-4">
          {sections.map((section) => (
            <div key={section}>
              <div className="px-2 pb-1.5 font-mono text-[10px] font-semibold tracking-widest text-slate-500">
                {section}
              </div>
              <ul className="space-y-0.5">
                {NAV_ITEMS.filter((item) => item.section === section).map((item) => {
                  const Icon = item.icon;
                  const active =
                    item.href === "/"
                      ? pathname === "/"
                      : pathname.startsWith(item.href);

                  let countBadge: number | null = null;
                  if (item.href === "/incidents") countBadge = incidents.length;
                  if (item.href === "/developing") countBadge = developingCount;
                  if (item.href === "/saved") countBadge = savedStories.length;

                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={() => setMobileOpen(false)}
                        className={`flex items-center justify-between rounded px-2.5 py-1.5 text-xs font-medium transition ${
                          active
                            ? "bg-[#15223a] text-white border border-[#2a3f66]"
                            : "text-slate-400 hover:bg-[#11192a] hover:text-slate-200 border border-transparent"
                        }`}
                      >
                        <span className="flex items-center gap-2.5">
                          <Icon
                            className={`h-3.5 w-3.5 ${
                              active ? "text-cyan-400" : "text-slate-500"
                            }`}
                          />
                          {item.label}
                        </span>
                        {countBadge !== null && countBadge > 0 && (
                          <span className="rounded bg-[#1a2640] px-1.5 py-0.5 font-mono text-[10px] text-slate-300">
                            {countBadge}
                          </span>
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        {/* Bottom Honest Connection Telemetry Box */}
        <div className="border-t border-[#1c273d] bg-[#090e19] p-3 space-y-2">
          <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-slate-400">
            <span>System Telemetry</span>
            <Link href="/settings" className="text-blue-400 hover:underline">
              Configure
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-1.5 font-mono text-[10px]">
            <div
              title={systemStatus?.supabase.detail}
              className="flex items-center gap-1.5 rounded border border-[#1c273d] bg-[#0d1320] px-2 py-1"
            >
              <Database
                className={`h-3 w-3 ${
                  systemStatus?.supabase.connected ? "text-emerald-400" : "text-amber-400"
                }`}
              />
              <span className="truncate text-slate-300">
                {systemStatus?.supabase.connected ? "Supabase" : "Local DB"}
              </span>
            </div>

            <div
              title={systemStatus?.openai.detail}
              className="flex items-center gap-1.5 rounded border border-[#1c273d] bg-[#0d1320] px-2 py-1"
            >
              <Activity
                className={`h-3 w-3 ${
                  systemStatus?.openai.connected ? "text-emerald-400" : "text-cyan-400"
                }`}
              />
              <span className="truncate text-slate-300">
                {systemStatus?.openai.connected ? "OpenAI" : "NLP Local"}
              </span>
            </div>

            <div
              title={systemStatus?.telegram.detail}
              className="flex items-center gap-1.5 rounded border border-[#1c273d] bg-[#0d1320] px-2 py-1"
            >
              <Send
                className={`h-3 w-3 ${
                  systemStatus?.telegram.connected ? "text-emerald-400" : "text-slate-500"
                }`}
              />
              <span className="truncate text-slate-300">
                {systemStatus?.telegram.connected ? "TG Live" : "TG Sim"}
              </span>
            </div>

            <Link
              href="/login"
              className="flex items-center gap-1.5 rounded border border-[#1c273d] bg-[#0d1320] px-2 py-1 hover:border-blue-500/50"
            >
              <KeyRound className="h-3 w-3 text-blue-400" />
              <span className="truncate text-slate-300">Auth Desk</span>
            </Link>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Command Header */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-[#1c273d] bg-[#0b101c]/95 px-4 backdrop-blur">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="rounded border border-[#22304d] p-1.5 text-slate-300 lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-4 w-4" />
            </button>

            {/* Breaking Ticker Pill */}
            {breakingCount > 0 && (
              <Link
                href="/incidents"
                className="hidden items-center gap-1.5 rounded border border-orange-500/50 bg-orange-950/40 px-2.5 py-1 font-mono text-[11px] text-orange-300 sm:inline-flex"
              >
                <span className="h-2 w-2 rounded-full bg-orange-500 animate-pulse" />
                {breakingCount} ACTIVE BREAKING
              </Link>
            )}

            {/* Quick Global Search */}
            <form onSubmit={handleQuickSearch} className="relative hidden md:block">
              <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-500" />
              <input
                type="text"
                value={quickSearch}
                onChange={(e) => setQuickSearch(e.target.value)}
                placeholder="Search Malé, Addu, Majlis, MNDF, tourism..."
                className="w-64 rounded border border-[#1f2d47] bg-[#080c14] py-1 pl-8 pr-3 text-xs text-slate-200 placeholder-slate-500 focus:border-blue-500 focus:outline-none xl:w-80"
              />
            </form>
          </div>

          {/* Right Controls: Origin Switcher, MVT Clock, Live RSS Trigger */}
          <div className="flex items-center gap-2.5">
            {/* Live vs Demo Origin Filter */}
            <div
              className="hidden items-center rounded border border-[#1f2d47] bg-[#080c14] p-0.5 font-mono text-[10px] sm:flex"
              title="Filter between live RSS-collected data and baseline demo examples"
            >
              {(["all", "live", "demo"] as const).map((mode) => (
                <button
                  key={mode}
                  onClick={() => setOriginFilter(mode)}
                  className={`rounded px-2 py-0.5 uppercase transition ${
                    originFilter === mode
                      ? "bg-[#192845] text-cyan-300 font-semibold"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {mode === "all"
                    ? "All"
                    : mode === "live"
                    ? `Live (${liveStoryCount})`
                    : "Demo"}
                </button>
              ))}
            </div>

            {/* Maldives Local Clock */}
            <div className="hidden items-center gap-1.5 rounded border border-[#1c273d] bg-[#0d1320] px-2.5 py-1 font-mono text-[11px] text-slate-300 xl:flex">
              <Globe2 className="h-3 w-3 text-cyan-400" />
              <span>{mvtClock || "--:--:--"}</span>
              <span className="text-slate-500">MVT</span>
            </div>

            {/* Live Collection Trigger */}
            <button
              onClick={() => void triggerLiveCollection()}
              disabled={collecting}
              className="inline-flex items-center gap-1.5 rounded bg-blue-600 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-blue-500 disabled:opacity-60"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${collecting ? "animate-spin" : ""}`}
              />
              <span>{collecting ? "Collecting..." : "Collect Live Feeds"}</span>
            </button>
          </div>
        </header>

        {/* Live Collection Toast Banner */}
        {notice && (
          <div
            className={`flex items-center justify-between border-b px-4 py-2 text-xs ${
              notice.tone === "success"
                ? "border-emerald-800/60 bg-emerald-950/40 text-emerald-200"
                : notice.tone === "error"
                ? "border-rose-800/60 bg-rose-950/40 text-rose-200"
                : "border-blue-800/60 bg-blue-950/40 text-blue-200"
            }`}
          >
            <span className="font-mono text-[11px]">{notice.message}</span>
            <button
              onClick={clearNotice}
              className="text-slate-400 hover:text-white"
              aria-label="Dismiss notification"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Workspace Content */}
        <main className="flex-1 p-4 md:p-6">{children}</main>
      </div>

      {/* Global Slide-over Multi-Source Story Investigation Drawer */}
      <StoryInvestigationDrawer />
    </div>
  );
}
