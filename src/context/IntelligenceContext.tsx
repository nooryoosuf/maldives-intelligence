"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import type {
  Article,
  Briefing,
  Incident,
  MaldivesLocation,
  MonitoringTopic,
  NotificationPreferences,
  ProcessingLog,
  SavedStory,
  Source,
  Story,
  SystemConnectionStatus,
  TelegramSubscriber,
} from "@/types/intelligence";
import type { AppLang } from "@/lib/i18n/translations";

interface CollectionNotice {
  message: string;
  tone: "info" | "success" | "error";
}

interface IntelligenceContextValue {
  lang: AppLang;
  setLang: (lang: AppLang) => void;
  translatingNews: boolean;
  loading: boolean;
  collecting: boolean;
  originFilter: "all" | "live" | "demo";
  setOriginFilter: (val: "all" | "live" | "demo") => void;
  stories: Story[];
  articles: Article[];
  incidents: Incident[];
  sources: Source[];
  topics: MonitoringTopic[];
  savedStories: SavedStory[];
  briefings: Briefing[];
  logs: ProcessingLog[];
  locations: MaldivesLocation[];
  preferences: NotificationPreferences | null;
  subscribers: TelegramSubscriber[];
  systemStatus: SystemConnectionStatus | null;
  activeStoryId: string | null;
  openStoryInvestigation: (storyId: string) => void;
  closeStoryInvestigation: () => void;
  refreshAll: () => Promise<void>;
  triggerLiveCollection: (sourceId?: string) => Promise<void>;
  toggleBookmark: (storyId: string, collectionName?: string) => Promise<void>;
  dismissStory: (storyId: string) => Promise<void>;
  dismissArticle: (articleId: string, storyId: string) => Promise<void>;
  notice: CollectionNotice | null;
  clearNotice: () => void;
}

const IntelligenceContext = createContext<IntelligenceContextValue | null>(null);

export function IntelligenceProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<AppLang>("en");
  const [translatingNews, setTranslatingNews] = useState(false);
  const [loading, setLoading] = useState(true);
  const [collecting, setCollecting] = useState(false);
  const [originFilter, setOriginFilter] = useState<"all" | "live" | "demo">("live");
  const [autoCollectedOnce, setAutoCollectedOnce] = useState(false);
  const [stories, setStories] = useState<Story[]>([]);
  const [articles, setArticles] = useState<Article[]>([]);
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [sources, setSources] = useState<Source[]>([]);
  const [topics, setTopics] = useState<MonitoringTopic[]>([]);
  const [savedStories, setSavedStories] = useState<SavedStory[]>([]);
  const [briefings, setBriefings] = useState<Briefing[]>([]);
  const [logs, setLogs] = useState<ProcessingLog[]>([]);
  const [locations, setLocations] = useState<MaldivesLocation[]>([]);
  const [preferences, setPreferences] = useState<NotificationPreferences | null>(null);
  const [subscribers, setSubscribers] = useState<TelegramSubscriber[]>([]);
  const [systemStatus, setSystemStatus] = useState<SystemConnectionStatus | null>(null);
  const [activeStoryId, setActiveStoryId] = useState<string | null>(null);
  const [notice, setNotice] = useState<CollectionNotice | null>(null);

  const isStaticPages = process.env.NEXT_PUBLIC_STATIC_PAGES === "true";
  const basePath = isStaticPages ? "/maldives-intelligence" : "";

  const refreshAll = useCallback(async () => {
    try {
      let data: Record<string, unknown> | null = null;
      if (!isStaticPages) {
        const res = await fetch(`/api/intelligence?origin=${originFilter}`, {
          cache: "no-store",
        });
        if (res.ok) {
          data = await res.json();
        }
      }
      if (!data) {
        const snapRes = await fetch(`${basePath}/snapshot.json`, {
          cache: "no-store",
        });
        if (!snapRes.ok) return;
        data = await snapRes.json();
      }
      const d = data as {
        stories?: Story[];
        articles?: Article[];
        incidents?: Incident[];
        sources?: Source[];
        topics?: MonitoringTopic[];
        savedStories?: SavedStory[];
        briefings?: Briefing[];
        logs?: ProcessingLog[];
        locations?: MaldivesLocation[];
        preferences?: NotificationPreferences | null;
        subscribers?: TelegramSubscriber[];
        systemStatus?: SystemConnectionStatus | null;
      };

      // In static Pages mode, merge locally saved bookmarks from localStorage
      let mergedSaved = d.savedStories ?? [];
      if (isStaticPages && typeof window !== "undefined") {
        try {
          const localRaw = localStorage.getItem("mv_intel_saved");
          if (localRaw) mergedSaved = JSON.parse(localRaw) as SavedStory[];
        } catch {
          /* ignore */
        }
      }
      const savedSet = new Set(mergedSaved.map((s) => s.story_id));
      const loadedStories = d.stories ?? [];
      const storyById = new Map(loadedStories.map((st) => [st.id, st]));

      setStories(loadedStories);
      setArticles(
        (d.articles ?? []).map((a) => {
          const parent = storyById.get(a.story_id);
          return {
            ...a,
            headline_dv: a.headline_dv ?? parent?.headline_dv ?? null,
            summary_dv: a.summary_dv ?? parent?.summary_dv ?? null,
            is_bookmarked: a.is_bookmarked || savedSet.has(a.story_id),
          };
        })
      );
      setIncidents(d.incidents ?? []);
      setSources(d.sources ?? []);
      setTopics(d.topics ?? []);
      setSavedStories(mergedSaved);
      setBriefings(d.briefings ?? []);
      setLogs(d.logs ?? []);
      setLocations(d.locations ?? []);
      setPreferences(d.preferences ?? null);
      setSubscribers(d.subscribers ?? []);
      setSystemStatus(d.systemStatus ?? null);
    } finally {
      setLoading(false);
    }
  }, [originFilter, isStaticPages, basePath]);

  useEffect(() => {
    try {
      const savedLang = localStorage.getItem("mv_intel_lang");
      if (savedLang === "dv" || savedLang === "en") {
        setLangState(savedLang);
      }
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    if (typeof document === "undefined") return;
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "dv" ? "rtl" : "ltr";
    try {
      localStorage.setItem("mv_intel_lang", lang);
    } catch {
      /* ignore */
    }
  }, [lang]);

  const setLang = useCallback((nextLang: AppLang) => {
    setLangState(nextLang);
  }, []);

  // When switching to Dhivehi in server mode, translate any untranslated live stories
  useEffect(() => {
    if (lang !== "dv" || isStaticPages || loading || translatingNews) return;
    const needsTranslation = stories.some((s) => !s.headline_dv);
    if (!needsTranslation || stories.length === 0) return;

    let cancelled = false;
    setTranslatingNews(true);
    fetch("/api/translate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ limit: 35 }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then(async (res) => {
        if (!cancelled && res?.translatedCount > 0) {
          await refreshAll();
        }
      })
      .finally(() => {
        if (!cancelled) setTranslatingNews(false);
      });
    return () => {
      cancelled = true;
    };
  }, [lang, isStaticPages, loading, translatingNews, stories, refreshAll]);

  useEffect(() => {
    void refreshAll();
  }, [refreshAll]);

  const triggerLiveCollection = useCallback(
    async (sourceId?: string) => {
      if (collecting) return;
      if (isStaticPages) {
        setNotice({
          message:
            "GitHub Pages auto-refreshes live feeds every 30 min via GitHub Actions. Reloading latest snapshot…",
          tone: "info",
        });
        await refreshAll();
        return;
      }
      setCollecting(true);
      setNotice({
        message: sourceId
          ? "Fetching live feed..."
          : "Collecting latest news from active sources...",
        tone: "info",
      });
      try {
        const res = await fetch("/api/collect", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sourceId, maxItemsPerSource: 8 }),
        });
        const data = await res.json();
        await refreshAll();
        if (data.ok && data.summary) {
          const s = data.summary;
          setNotice({
            message: `Updated from ${s.sourcesSucceeded}/${s.sourcesChecked} feeds · +${s.newArticlesSaved} new stories`,
            tone: "success",
          });
        } else {
          setNotice({
            message: data.error || "Collection finished with warnings.",
            tone: "error",
          });
        }
      } catch (err) {
        setNotice({
          message: err instanceof Error ? err.message : "Network error during collection",
          tone: "error",
        });
      } finally {
        setCollecting(false);
      }
    },
    [collecting, refreshAll]
  );

  // Auto-collect live news on first load if the store is empty (server mode only)
  useEffect(() => {
    if (!isStaticPages && !loading && !collecting && !autoCollectedOnce && stories.length === 0) {
      setAutoCollectedOnce(true);
      void triggerLiveCollection();
    }
  }, [isStaticPages, loading, collecting, autoCollectedOnce, stories.length, triggerLiveCollection]);

  const toggleBookmark = useCallback(
    async (storyId: string, collectionName?: string) => {
      if (isStaticPages && typeof window !== "undefined") {
        const exists = savedStories.some((s) => s.story_id === storyId);
        const next: SavedStory[] = exists
          ? savedStories.filter((s) => s.story_id !== storyId)
          : [
              {
                id: `saved-${Date.now()}`,
                story_id: storyId,
                collection_name: collectionName || "General Desk",
                tags: [],
                saved_at: new Date().toISOString(),
                notes: [],
              },
              ...savedStories,
            ];
        try {
          localStorage.setItem("mv_intel_saved", JSON.stringify(next));
        } catch {
          /* ignore */
        }
        setSavedStories(next);
        const setIds = new Set(next.map((s) => s.story_id));
        setArticles((prev) =>
          prev.map((a) => ({ ...a, is_bookmarked: setIds.has(a.story_id) }))
        );
        return;
      }
      await fetch("/api/saved", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "toggle",
          storyId,
          collectionName,
        }),
      });
      await refreshAll();
    },
    [refreshAll, isStaticPages, savedStories]
  );

  const dismissStory = useCallback(
    async (storyId: string) => {
      await fetch(`/api/stories/${encodeURIComponent(storyId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "dismiss" }),
      });
      await refreshAll();
    },
    [refreshAll]
  );

  const dismissArticle = useCallback(
    async (articleId: string, storyId: string) => {
      await fetch(`/api/stories/${encodeURIComponent(storyId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "dismiss_article", articleId }),
      });
      await refreshAll();
    },
    [refreshAll]
  );

  return (
    <IntelligenceContext.Provider
      value={{
        lang,
        setLang,
        translatingNews,
        loading,
        collecting,
        originFilter,
        setOriginFilter,
        stories,
        articles,
        incidents,
        sources,
        topics,
        savedStories,
        briefings,
        logs,
        locations,
        preferences,
        subscribers,
        systemStatus,
        activeStoryId,
        openStoryInvestigation: (id) => setActiveStoryId(id),
        closeStoryInvestigation: () => setActiveStoryId(null),
        refreshAll,
        triggerLiveCollection,
        toggleBookmark,
        dismissStory,
        dismissArticle,
        notice,
        clearNotice: () => setNotice(null),
      }}
    >
      {children}
    </IntelligenceContext.Provider>
  );
}

export function useIntelligence() {
  const ctx = useContext(IntelligenceContext);
  if (!ctx) {
    throw new Error("useIntelligence must be used inside IntelligenceProvider");
  }
  return ctx;
}
