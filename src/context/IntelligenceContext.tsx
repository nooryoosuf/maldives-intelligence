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

interface CollectionNotice {
  message: string;
  tone: "info" | "success" | "error";
}

interface IntelligenceContextValue {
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

  const refreshAll = useCallback(async () => {
    try {
      const res = await fetch(`/api/intelligence?origin=${originFilter}`, {
        cache: "no-store",
      });
      if (!res.ok) return;
      const data = await res.json();
      setStories(data.stories ?? []);
      setArticles(data.articles ?? []);
      setIncidents(data.incidents ?? []);
      setSources(data.sources ?? []);
      setTopics(data.topics ?? []);
      setSavedStories(data.savedStories ?? []);
      setBriefings(data.briefings ?? []);
      setLogs(data.logs ?? []);
      setLocations(data.locations ?? []);
      setPreferences(data.preferences ?? null);
      setSubscribers(data.subscribers ?? []);
      setSystemStatus(data.systemStatus ?? null);
    } finally {
      setLoading(false);
    }
  }, [originFilter]);

  useEffect(() => {
    void refreshAll();
  }, [refreshAll]);

  const triggerLiveCollection = useCallback(
    async (sourceId?: string) => {
      if (collecting) return;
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

  // Auto-collect live news on first load if the store is empty
  useEffect(() => {
    if (!loading && !collecting && !autoCollectedOnce && stories.length === 0) {
      setAutoCollectedOnce(true);
      void triggerLiveCollection();
    }
  }, [loading, collecting, autoCollectedOnce, stories.length, triggerLiveCollection]);

  const toggleBookmark = useCallback(
    async (storyId: string, collectionName?: string) => {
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
    [refreshAll]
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
