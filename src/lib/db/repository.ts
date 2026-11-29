import fs from "node:fs";
import path from "node:path";
import type {
  Article,
  Briefing,
  CollectedPost,
  Incident,
  MonitoringTopic,
  NotificationPreferences,
  ProcessingLog,
  ResearchNote,
  SavedStory,
  Source,
  Story,
  SystemConnectionStatus,
  TelegramSubscriber,
  TopicKeyword,
} from "@/types/intelligence";
import {
  buildInitialSnapshot,
  DEFAULT_NOTIFICATION_PREFS,
  INITIAL_SOURCES,
  INITIAL_TOPICS,
  type LocalStoreSnapshot,
} from "@/lib/db/initial-seed";
import { MALDIVES_LOCATIONS } from "@/lib/maldives-gazetteer";
import { createSupabaseAdminClient, getSupabaseConfigStatus } from "@/lib/supabase/server";

const DATA_DIR = path.join(process.cwd(), ".data");
const STORE_PATH = path.join(DATA_DIR, "maldives-intel-db.json");

let memoryCache: LocalStoreSnapshot | null = null;

function readLocalStore(): LocalStoreSnapshot {
  if (memoryCache) return memoryCache;
  try {
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, "utf8");
      const parsed = JSON.parse(raw) as LocalStoreSnapshot;
      if (parsed && Array.isArray(parsed.sources) && Array.isArray(parsed.stories)) {
        memoryCache = parsed;
        return parsed;
      }
    }
  } catch {
    // Reinitialize if corrupted
  }
  const initial = buildInitialSnapshot();
  writeLocalStore(initial);
  return initial;
}

function writeLocalStore(snapshot: LocalStoreSnapshot): void {
  memoryCache = snapshot;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const tmpPath = `${STORE_PATH}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(snapshot, null, 2), "utf8");
    fs.renameSync(tmpPath, STORE_PATH);
  } catch (err) {
    console.error(
      JSON.stringify({
        message: "Failed writing local store",
        error: err instanceof Error ? err.message : String(err),
      })
    );
  }
}

async function getActiveBackend(): Promise<{
  mode: "supabase" | "local";
  supabase: ReturnType<typeof createSupabaseAdminClient>;
}> {
  const cfg = getSupabaseConfigStatus();
  if (!cfg.readyForDb) {
    return { mode: "local", supabase: null };
  }
  const supabase = createSupabaseAdminClient();
  if (!supabase) return { mode: "local", supabase: null };

  try {
    const { error } = await supabase.from("sources").select("id").limit(1);
    if (error) {
      // Table not migrated yet or unreachable — fall back cleanly while logging
      return { mode: "local", supabase: null };
    }
    return { mode: "supabase", supabase };
  } catch {
    return { mode: "local", supabase: null };
  }
}

async function ensureSupabaseBootstrapped(
  supabase: NonNullable<ReturnType<typeof createSupabaseAdminClient>>
) {
  const { count } = await supabase
    .from("sources")
    .select("*", { count: "exact", head: true });
  if ((count ?? 0) > 0) return;

  await supabase.from("locations").upsert(
    MALDIVES_LOCATIONS.map((l) => ({
      id: l.id,
      name: l.name,
      dhivehi_name: l.dhivehi_name ?? null,
      atoll_code: l.atoll_code,
      atoll_name: l.atoll_name,
      island_type: l.island_type,
      latitude: l.latitude,
      longitude: l.longitude,
      aliases: l.aliases,
    }))
  );

  await supabase.from("sources").upsert(
    INITIAL_SOURCES.map((s) => ({
      id: s.id,
      name: s.name,
      url: s.url,
      feed_url: s.feed_url,
      source_type: s.source_type,
      display_kind: s.display_kind,
      scope: s.scope,
      is_official: s.is_official,
      is_independent_publisher: s.is_independent_publisher,
      language: s.language,
      enabled: s.enabled,
      fetch_interval_minutes: s.fetch_interval_minutes,
      health_status: s.health_status,
      stories_contributed: 0,
      credibility_tier: s.credibility_tier,
    }))
  );

  for (const t of INITIAL_TOPICS) {
    await supabase.from("topics").upsert({
      id: t.id,
      name: t.name,
      slug: t.slug,
      scope: t.scope,
      description: t.description,
      enabled: t.enabled,
      priority_boost: t.priority_boost,
      matched_story_count: 0,
    });
    if (t.keywords.length > 0) {
      await supabase.from("keywords").upsert(
        t.keywords.map((k) => ({
          id: k.id,
          topic_id: t.id,
          term: k.term,
          language: k.language,
          aliases: k.aliases,
        }))
      );
    }
  }
}

export const db = {
  async getMode(): Promise<"supabase" | "local"> {
    const { mode } = await getActiveBackend();
    return mode;
  },

  // ---------------- SOURCES ----------------
  async listSources(): Promise<Source[]> {
    const { mode, supabase } = await getActiveBackend();
    if (mode === "supabase" && supabase) {
      await ensureSupabaseBootstrapped(supabase);
      const { data } = await supabase
        .from("sources")
        .select("*")
        .order("credibility_tier", { ascending: true })
        .order("name", { ascending: true });
      return (data as Source[]) ?? [];
    }
    return [...readLocalStore().sources].sort(
      (a, b) => a.credibility_tier - b.credibility_tier || a.name.localeCompare(b.name)
    );
  },

  async upsertSource(input: Partial<Source> & { name: string; url: string }): Promise<Source> {
    const now = new Date().toISOString();
    const record: Source = {
      id: input.id || `src-${crypto.randomUUID().slice(0, 8)}`,
      name: input.name.trim(),
      url: input.url.trim(),
      feed_url: input.feed_url?.trim() || null,
      source_type: input.source_type || "rss",
      display_kind: input.display_kind || "News",
      scope: input.scope || "national",
      is_official: Boolean(input.is_official),
      is_independent_publisher: input.is_independent_publisher ?? !input.is_official,
      language: input.language || "en",
      enabled: input.enabled ?? true,
      fetch_interval_minutes: Number(input.fetch_interval_minutes) || 15,
      last_fetched_at: input.last_fetched_at ?? null,
      last_success_at: input.last_success_at ?? null,
      health_status: input.health_status || "idle",
      last_error: input.last_error ?? null,
      stories_contributed: input.stories_contributed ?? 0,
      credibility_tier: input.credibility_tier ?? (input.is_official ? 1 : 2),
      created_at: input.created_at || now,
    };

    const { mode, supabase } = await getActiveBackend();
    if (mode === "supabase" && supabase) {
      await supabase.from("sources").upsert(record);
      return record;
    }

    const store = readLocalStore();
    const idx = store.sources.findIndex((s) => s.id === record.id);
    if (idx >= 0) {
      store.sources[idx] = { ...store.sources[idx], ...record };
    } else {
      store.sources.push(record);
    }
    writeLocalStore(store);
    return record;
  },

  async updateSourcePatch(id: string, patch: Partial<Source>): Promise<Source | null> {
    const { mode, supabase } = await getActiveBackend();
    if (mode === "supabase" && supabase) {
      const { data } = await supabase
        .from("sources")
        .update(patch)
        .eq("id", id)
        .select("*")
        .single();
      return (data as Source) ?? null;
    }

    const store = readLocalStore();
    const idx = store.sources.findIndex((s) => s.id === id);
    if (idx < 0) return null;
    store.sources[idx] = { ...store.sources[idx], ...patch };
    writeLocalStore(store);
    return store.sources[idx];
  },

  async deleteSource(id: string): Promise<boolean> {
    const { mode, supabase } = await getActiveBackend();
    if (mode === "supabase" && supabase) {
      const { error } = await supabase.from("sources").delete().eq("id", id);
      return !error;
    }
    const store = readLocalStore();
    const prev = store.sources.length;
    store.sources = store.sources.filter((s) => s.id !== id);
    writeLocalStore(store);
    return store.sources.length < prev;
  },

  // ---------------- STORIES & ARTICLES ----------------
  async listStories(opts?: { includeDismissed?: boolean; originFilter?: "all" | "live" | "demo" }): Promise<Story[]> {
    const { mode, supabase } = await getActiveBackend();
    if (mode === "supabase" && supabase) {
      let query = supabase
        .from("stories")
        .select("*, story_sources(article_id)")
        .order("last_updated_at", { ascending: false })
        .limit(250);
      if (!opts?.includeDismissed) {
        query = query.eq("is_dismissed", false);
      }
      if (opts?.originFilter && opts.originFilter !== "all") {
        query = query.eq("origin", opts.originFilter);
      }
      const { data } = await query;
      return ((data ?? []) as Array<Record<string, unknown>>).map((row) => ({
        ...(row as unknown as Story),
        article_ids: Array.isArray(row.story_sources)
          ? (row.story_sources as Array<{ article_id: string }>).map((x) => x.article_id)
          : [],
      }));
    }

    const store = readLocalStore();
    return store.stories
      .filter((s) => (opts?.includeDismissed ? true : !s.is_dismissed))
      .filter((s) =>
        !opts?.originFilter || opts.originFilter === "all"
          ? true
          : s.origin === opts.originFilter
      )
      .sort(
        (a, b) =>
          new Date(b.last_updated_at).getTime() -
          new Date(a.last_updated_at).getTime()
      );
  },

  async getStoryWithArticles(storyId: string): Promise<{ story: Story; articles: Article[] } | null> {
    const { mode, supabase } = await getActiveBackend();
    if (mode === "supabase" && supabase) {
      const { data: storyRow } = await supabase
        .from("stories")
        .select("*")
        .eq("id", storyId)
        .single();
      if (!storyRow) return null;
      const { data: articleRows } = await supabase
        .from("articles")
        .select("*")
        .eq("story_id", storyId)
        .order("published_at", { ascending: true });
      const articles = (articleRows as Article[]) ?? [];
      return {
        story: {
          ...(storyRow as Story),
          article_ids: articles.map((a) => a.id),
        },
        articles,
      };
    }

    const store = readLocalStore();
    const story = store.stories.find((s) => s.id === storyId);
    if (!story) return null;
    const articles = store.articles
      .filter((a) => a.story_id === storyId)
      .sort(
        (a, b) =>
          new Date(a.published_at).getTime() - new Date(b.published_at).getTime()
      );
    return { story, articles };
  },

  async listArticles(opts?: { includeDismissed?: boolean; originFilter?: "all" | "live" | "demo" }): Promise<Article[]> {
    const savedIds = new Set((await this.listSavedStories()).map((s) => s.story_id));
    const { mode, supabase } = await getActiveBackend();
    if (mode === "supabase" && supabase) {
      let query = supabase
        .from("articles")
        .select("*")
        .order("published_at", { ascending: false })
        .limit(300);
      if (!opts?.includeDismissed) {
        query = query.eq("is_dismissed", false);
      }
      if (opts?.originFilter && opts.originFilter !== "all") {
        query = query.eq("origin", opts.originFilter);
      }
      const { data } = await query;
      return ((data as Article[]) ?? []).map((a) => ({
        ...a,
        is_bookmarked: savedIds.has(a.story_id),
      }));
    }

    const store = readLocalStore();
    return store.articles
      .filter((a) => (opts?.includeDismissed ? true : !a.is_dismissed))
      .filter((a) =>
        !opts?.originFilter || opts.originFilter === "all"
          ? true
          : a.origin === opts.originFilter
      )
      .map((a) => ({
        ...a,
        is_bookmarked: savedIds.has(a.story_id),
      }))
      .sort(
        (a, b) =>
          new Date(b.published_at).getTime() - new Date(a.published_at).getTime()
      );
  },

  async hasArticleUrl(url: string): Promise<boolean> {
    const normalized = url.trim();
    const { mode, supabase } = await getActiveBackend();
    if (mode === "supabase" && supabase) {
      const { data } = await supabase
        .from("articles")
        .select("id")
        .eq("url", normalized)
        .maybeSingle();
      return Boolean(data);
    }
    const store = readLocalStore();
    return store.articles.some((a) => a.url === normalized);
  },

  async saveIngestedBundle(params: {
    post: CollectedPost;
    article: Article;
    story: Story;
    isNewStory: boolean;
    incident?: Incident | null;
  }): Promise<void> {
    const { post, article, story, isNewStory, incident } = params;
    const { mode, supabase } = await getActiveBackend();

    if (mode === "supabase" && supabase) {
      await supabase.from("collected_posts").upsert(post);
      const { article_ids: _ignored, ...storyDb } = story;
      void _ignored;
      await supabase.from("stories").upsert(storyDb);
      const { is_bookmarked: _bm, ...articleDb } = article;
      void _bm;
      await supabase.from("articles").upsert(articleDb);
      await supabase.from("story_sources").upsert({
        id: `ss-${article.id}`,
        story_id: story.id,
        source_id: article.source_id,
        article_id: article.id,
        original_url: article.url,
        is_independent: true,
        is_official: article.is_official_source,
        reported_at: article.published_at,
      });
      if (incident) {
        await supabase.from("incidents").upsert(incident);
      }
      const { data: src } = await supabase
        .from("sources")
        .select("stories_contributed")
        .eq("id", article.source_id)
        .maybeSingle();
      await supabase
        .from("sources")
        .update({
          stories_contributed: ((src?.stories_contributed as number) ?? 0) + 1,
        })
        .eq("id", article.source_id);
      return;
    }

    const store = readLocalStore();
    store.collected_posts.unshift(post);
    if (store.collected_posts.length > 500) {
      store.collected_posts = store.collected_posts.slice(0, 500);
    }

    if (isNewStory) {
      store.stories.unshift(story);
    } else {
      const sIdx = store.stories.findIndex((s) => s.id === story.id);
      if (sIdx >= 0) {
        store.stories[sIdx] = story;
      } else {
        store.stories.unshift(story);
      }
    }

    store.articles.unshift(article);

    if (incident) {
      const iIdx = store.incidents.findIndex((inc) => inc.story_id === story.id);
      if (iIdx >= 0) {
        store.incidents[iIdx] = incident;
      } else {
        store.incidents.unshift(incident);
      }
    }

    const srcIdx = store.sources.findIndex((s) => s.id === article.source_id);
    if (srcIdx >= 0) {
      store.sources[srcIdx].stories_contributed += 1;
    }

    for (const tid of article.topic_ids) {
      const tIdx = store.topics.findIndex((t) => t.id === tid);
      if (tIdx >= 0) {
        store.topics[tIdx].matched_story_count += 1;
      }
    }

    writeLocalStore(store);
  },

  async dismissItem(target: { articleId?: string; storyId?: string; dismissed: boolean }): Promise<void> {
    const { mode, supabase } = await getActiveBackend();
    if (mode === "supabase" && supabase) {
      if (target.articleId) {
        await supabase
          .from("articles")
          .update({ is_dismissed: target.dismissed })
          .eq("id", target.articleId);
      }
      if (target.storyId) {
        await supabase
          .from("stories")
          .update({ is_dismissed: target.dismissed })
          .eq("id", target.storyId);
      }
      return;
    }

    const store = readLocalStore();
    if (target.articleId) {
      const a = store.articles.find((x) => x.id === target.articleId);
      if (a) a.is_dismissed = target.dismissed;
    }
    if (target.storyId) {
      const s = store.stories.find((x) => x.id === target.storyId);
      if (s) s.is_dismissed = target.dismissed;
    }
    writeLocalStore(store);
  },

  async updateStoryPatch(storyId: string, patch: Partial<Story>): Promise<void> {
    const { mode, supabase } = await getActiveBackend();
    if (mode === "supabase" && supabase) {
      const { article_ids: _ignored, ...clean } = patch;
      void _ignored;
      await supabase.from("stories").update(clean).eq("id", storyId);
      return;
    }
    const store = readLocalStore();
    const idx = store.stories.findIndex((s) => s.id === storyId);
    if (idx >= 0) {
      store.stories[idx] = { ...store.stories[idx], ...patch };
      writeLocalStore(store);
    }
  },

  // ---------------- INCIDENTS ----------------
  async listIncidents(originFilter?: "all" | "live" | "demo"): Promise<Incident[]> {
    const { mode, supabase } = await getActiveBackend();
    if (mode === "supabase" && supabase) {
      let query = supabase
        .from("incidents")
        .select("*")
        .order("updated_at", { ascending: false });
      if (originFilter && originFilter !== "all") {
        query = query.eq("origin", originFilter);
      }
      const { data } = await query;
      return (data as Incident[]) ?? [];
    }
    const store = readLocalStore();
    return store.incidents
      .filter((i) =>
        !originFilter || originFilter === "all" ? true : i.origin === originFilter
      )
      .sort(
        (a, b) =>
          new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()
      );
  },

  // ---------------- TOPICS & KEYWORDS ----------------
  async listTopics(): Promise<MonitoringTopic[]> {
    const { mode, supabase } = await getActiveBackend();
    if (mode === "supabase" && supabase) {
      await ensureSupabaseBootstrapped(supabase);
      const { data: topics } = await supabase
        .from("topics")
        .select("*, keywords(*)")
        .order("scope", { ascending: true })
        .order("name", { ascending: true });
      return ((topics ?? []) as Array<MonitoringTopic & { keywords: TopicKeyword[] }>);
    }
    return readLocalStore().topics;
  },

  async upsertTopic(input: {
    id?: string;
    name: string;
    scope: "national" | "international";
    description: string;
    enabled?: boolean;
    priority_boost?: boolean;
    keywords?: Array<{ term: string; language: "en" | "dv"; aliases?: string[] }>;
  }): Promise<MonitoringTopic> {
    const id = input.id || `top-${crypto.randomUUID().slice(0, 8)}`;
    const slug = input.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");

    const kws: TopicKeyword[] = (input.keywords ?? []).map((k) => ({
      id: `kw-${crypto.randomUUID().slice(0, 8)}`,
      topic_id: id,
      term: k.term.trim(),
      language: k.language,
      aliases: (k.aliases ?? []).map((x) => x.trim()).filter(Boolean),
    }));

    const topic: MonitoringTopic = {
      id,
      name: input.name.trim(),
      slug: slug || id,
      scope: input.scope,
      description: input.description.trim(),
      enabled: input.enabled ?? true,
      priority_boost: input.priority_boost ?? false,
      keywords: kws,
      matched_story_count: 0,
      created_at: new Date().toISOString(),
    };

    const { mode, supabase } = await getActiveBackend();
    if (mode === "supabase" && supabase) {
      await supabase.from("topics").upsert({
        id: topic.id,
        name: topic.name,
        slug: topic.slug,
        scope: topic.scope,
        description: topic.description,
        enabled: topic.enabled,
        priority_boost: topic.priority_boost,
      });
      if (kws.length > 0) {
        await supabase.from("keywords").delete().eq("topic_id", topic.id);
        await supabase.from("keywords").insert(kws);
      }
      return topic;
    }

    const store = readLocalStore();
    const idx = store.topics.findIndex((t) => t.id === topic.id);
    if (idx >= 0) {
      store.topics[idx] = {
        ...store.topics[idx],
        ...topic,
        keywords: kws.length > 0 ? kws : store.topics[idx].keywords,
        matched_story_count: store.topics[idx].matched_story_count,
      };
      writeLocalStore(store);
      return store.topics[idx];
    }
    store.topics.push(topic);
    writeLocalStore(store);
    return topic;
  },

  async addKeywordToTopic(params: {
    topicId: string;
    term: string;
    language: "en" | "dv";
    aliases: string[];
  }): Promise<TopicKeyword | null> {
    const kw: TopicKeyword = {
      id: `kw-${crypto.randomUUID().slice(0, 8)}`,
      topic_id: params.topicId,
      term: params.term.trim(),
      language: params.language,
      aliases: params.aliases.map((a) => a.trim()).filter(Boolean),
    };

    const { mode, supabase } = await getActiveBackend();
    if (mode === "supabase" && supabase) {
      const { error } = await supabase.from("keywords").insert(kw);
      return error ? null : kw;
    }

    const store = readLocalStore();
    const topic = store.topics.find((t) => t.id === params.topicId);
    if (!topic) return null;
    topic.keywords.push(kw);
    writeLocalStore(store);
    return kw;
  },

  async toggleTopic(topicId: string, enabled: boolean): Promise<void> {
    const { mode, supabase } = await getActiveBackend();
    if (mode === "supabase" && supabase) {
      await supabase.from("topics").update({ enabled }).eq("id", topicId);
      return;
    }
    const store = readLocalStore();
    const topic = store.topics.find((t) => t.id === topicId);
    if (topic) {
      topic.enabled = enabled;
      writeLocalStore(store);
    }
  },

  async deleteTopic(topicId: string): Promise<void> {
    const { mode, supabase } = await getActiveBackend();
    if (mode === "supabase" && supabase) {
      await supabase.from("topics").delete().eq("id", topicId);
      return;
    }
    const store = readLocalStore();
    store.topics = store.topics.filter((t) => t.id !== topicId);
    writeLocalStore(store);
  },

  // ---------------- SAVED STORIES & RESEARCH NOTES ----------------
  async listSavedStories(): Promise<SavedStory[]> {
    const { mode, supabase } = await getActiveBackend();
    if (mode === "supabase" && supabase) {
      const { data } = await supabase
        .from("saved_stories")
        .select("*, research_notes(*)")
        .order("saved_at", { ascending: false });
      return ((data ?? []) as Array<SavedStory & { research_notes: ResearchNote[] }>).map(
        (r) => ({
          id: r.id,
          story_id: r.story_id,
          collection_name: r.collection_name,
          tags: r.tags ?? [],
          saved_at: r.saved_at,
          notes: r.research_notes ?? [],
        })
      );
    }
    return readLocalStore().saved_stories;
  },

  async toggleSaveStory(params: {
    storyId: string;
    collectionName?: string;
    tags?: string[];
  }): Promise<{ saved: boolean; record?: SavedStory }> {
    const { mode, supabase } = await getActiveBackend();
    if (mode === "supabase" && supabase) {
      const { data: existing } = await supabase
        .from("saved_stories")
        .select("id")
        .eq("story_id", params.storyId)
        .maybeSingle();
      if (existing) {
        await supabase.from("saved_stories").delete().eq("id", existing.id);
        return { saved: false };
      }
      const rec = {
        id: `saved-${crypto.randomUUID().slice(0, 8)}`,
        story_id: params.storyId,
        collection_name: params.collectionName || "General Desk",
        tags: params.tags ?? [],
        saved_at: new Date().toISOString(),
      };
      await supabase.from("saved_stories").insert(rec);
      return { saved: true, record: { ...rec, notes: [] } };
    }

    const store = readLocalStore();
    const idx = store.saved_stories.findIndex((s) => s.story_id === params.storyId);
    if (idx >= 0) {
      store.saved_stories.splice(idx, 1);
      writeLocalStore(store);
      return { saved: false };
    }
    const record: SavedStory = {
      id: `saved-${crypto.randomUUID().slice(0, 8)}`,
      story_id: params.storyId,
      collection_name: params.collectionName || "General Desk",
      tags: params.tags ?? [],
      saved_at: new Date().toISOString(),
      notes: [],
    };
    store.saved_stories.unshift(record);
    writeLocalStore(store);
    return { saved: true, record };
  },

  async updateSavedStoryMeta(params: {
    storyId: string;
    collectionName?: string;
    tags?: string[];
  }): Promise<SavedStory | null> {
    const { mode, supabase } = await getActiveBackend();
    if (mode === "supabase" && supabase) {
      const patch: Record<string, unknown> = {};
      if (params.collectionName !== undefined) patch.collection_name = params.collectionName;
      if (params.tags !== undefined) patch.tags = params.tags;
      const { data } = await supabase
        .from("saved_stories")
        .update(patch)
        .eq("story_id", params.storyId)
        .select("*, research_notes(*)")
        .single();
      return (data as SavedStory) ?? null;
    }

    const store = readLocalStore();
    const rec = store.saved_stories.find((s) => s.story_id === params.storyId);
    if (!rec) return null;
    if (params.collectionName !== undefined) rec.collection_name = params.collectionName;
    if (params.tags !== undefined) rec.tags = params.tags;
    writeLocalStore(store);
    return rec;
  },

  async addResearchNote(params: {
    storyId: string;
    content: string;
    authorLabel?: string;
  }): Promise<ResearchNote> {
    const now = new Date().toISOString();
    const { mode, supabase } = await getActiveBackend();

    if (mode === "supabase" && supabase) {
      let { data: saved } = await supabase
        .from("saved_stories")
        .select("id")
        .eq("story_id", params.storyId)
        .maybeSingle();
      if (!saved) {
        const created = {
          id: `saved-${crypto.randomUUID().slice(0, 8)}`,
          story_id: params.storyId,
          collection_name: "General Desk",
          tags: [],
          saved_at: now,
        };
        await supabase.from("saved_stories").insert(created);
        saved = { id: created.id };
      }
      const note: ResearchNote = {
        id: `note-${crypto.randomUUID().slice(0, 8)}`,
        saved_story_id: saved.id,
        story_id: params.storyId,
        content: params.content.trim(),
        author_label: params.authorLabel || "Newsroom Desk",
        created_at: now,
        updated_at: now,
      };
      await supabase.from("research_notes").insert(note);
      return note;
    }

    const store = readLocalStore();
    let saved = store.saved_stories.find((s) => s.story_id === params.storyId);
    if (!saved) {
      saved = {
        id: `saved-${crypto.randomUUID().slice(0, 8)}`,
        story_id: params.storyId,
        collection_name: "General Desk",
        tags: [],
        saved_at: now,
        notes: [],
      };
      store.saved_stories.unshift(saved);
    }
    const note: ResearchNote = {
      id: `note-${crypto.randomUUID().slice(0, 8)}`,
      saved_story_id: saved.id,
      story_id: params.storyId,
      content: params.content.trim(),
      author_label: params.authorLabel || "Newsroom Desk",
      created_at: now,
      updated_at: now,
    };
    saved.notes.unshift(note);
    writeLocalStore(store);
    return note;
  },

  // ---------------- BRIEFINGS ----------------
  async listBriefings(): Promise<Briefing[]> {
    const { mode, supabase } = await getActiveBackend();
    if (mode === "supabase" && supabase) {
      const { data } = await supabase
        .from("briefings")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(30);
      return (data as Briefing[]) ?? [];
    }
    return readLocalStore().briefings.sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
  },

  async saveBriefing(briefing: Briefing): Promise<Briefing> {
    const { mode, supabase } = await getActiveBackend();
    if (mode === "supabase" && supabase) {
      await supabase.from("briefings").upsert(briefing);
      return briefing;
    }
    const store = readLocalStore();
    const idx = store.briefings.findIndex((b) => b.id === briefing.id);
    if (idx >= 0) {
      store.briefings[idx] = briefing;
    } else {
      store.briefings.unshift(briefing);
    }
    writeLocalStore(store);
    return briefing;
  },

  // ---------------- TELEGRAM & PREFERENCES ----------------
  async listSubscribers(): Promise<TelegramSubscriber[]> {
    const { mode, supabase } = await getActiveBackend();
    if (mode === "supabase" && supabase) {
      const { data } = await supabase
        .from("telegram_subscribers")
        .select("*")
        .order("last_interaction_at", { ascending: false });
      return (data as TelegramSubscriber[]) ?? [];
    }
    return readLocalStore().telegram_subscribers;
  },

  async upsertSubscriber(input: {
    chat_id: string;
    username?: string | null;
    first_name?: string | null;
    is_active?: boolean;
    min_priority?: "CRITICAL" | "IMPORTANT" | "GENERAL";
  }): Promise<TelegramSubscriber> {
    const now = new Date().toISOString();
    const { mode, supabase } = await getActiveBackend();
    if (mode === "supabase" && supabase) {
      const record = {
        id: `sub-${input.chat_id}`,
        chat_id: String(input.chat_id),
        username: input.username ?? null,
        first_name: input.first_name ?? null,
        is_active: input.is_active ?? true,
        min_priority: input.min_priority ?? "IMPORTANT",
        subscribed_categories: [],
        created_at: now,
        last_interaction_at: now,
      };
      await supabase.from("telegram_subscribers").upsert(record, {
        onConflict: "chat_id",
      });
      return record;
    }

    const store = readLocalStore();
    const idx = store.telegram_subscribers.findIndex(
      (s) => s.chat_id === String(input.chat_id)
    );
    if (idx >= 0) {
      store.telegram_subscribers[idx] = {
        ...store.telegram_subscribers[idx],
        username: input.username ?? store.telegram_subscribers[idx].username,
        first_name: input.first_name ?? store.telegram_subscribers[idx].first_name,
        is_active: input.is_active ?? store.telegram_subscribers[idx].is_active,
        min_priority: input.min_priority ?? store.telegram_subscribers[idx].min_priority,
        last_interaction_at: now,
      };
      writeLocalStore(store);
      return store.telegram_subscribers[idx];
    }
    const created: TelegramSubscriber = {
      id: `sub-${input.chat_id}`,
      chat_id: String(input.chat_id),
      username: input.username ?? null,
      first_name: input.first_name ?? null,
      is_active: true,
      min_priority: input.min_priority ?? "IMPORTANT",
      subscribed_categories: [],
      created_at: now,
      last_interaction_at: now,
    };
    store.telegram_subscribers.unshift(created);
    writeLocalStore(store);
    return created;
  },

  async getNotificationPreferences(): Promise<NotificationPreferences> {
    const { mode, supabase } = await getActiveBackend();
    if (mode === "supabase" && supabase) {
      const { data } = await supabase
        .from("notification_preferences")
        .select("*")
        .eq("id", "default")
        .maybeSingle();
      if (data) return data as NotificationPreferences;
      return DEFAULT_NOTIFICATION_PREFS;
    }
    return readLocalStore().notification_preferences || DEFAULT_NOTIFICATION_PREFS;
  },

  async saveNotificationPreferences(
    prefs: Partial<NotificationPreferences>
  ): Promise<NotificationPreferences> {
    const current = await this.getNotificationPreferences();
    const merged: NotificationPreferences = {
      ...current,
      ...prefs,
    };

    const { mode, supabase } = await getActiveBackend();
    if (mode === "supabase" && supabase) {
      await supabase
        .from("notification_preferences")
        .upsert({ id: "default", ...merged });
      return merged;
    }
    const store = readLocalStore();
    store.notification_preferences = merged;
    writeLocalStore(store);
    return merged;
  },

  // ---------------- PROCESSING LOGS & DEMO CONTROLS ----------------
  async addLog(entry: Omit<ProcessingLog, "id" | "created_at">): Promise<void> {
    const record: ProcessingLog = {
      id: `log-${crypto.randomUUID().slice(0, 8)}`,
      created_at: new Date().toISOString(),
      ...entry,
    };
    const { mode, supabase } = await getActiveBackend();
    if (mode === "supabase" && supabase) {
      await supabase.from("processing_logs").insert(record);
      return;
    }
    const store = readLocalStore();
    store.processing_logs.unshift(record);
    if (store.processing_logs.length > 200) {
      store.processing_logs = store.processing_logs.slice(0, 200);
    }
    writeLocalStore(store);
  },

  async listLogs(limit = 50): Promise<ProcessingLog[]> {
    const { mode, supabase } = await getActiveBackend();
    if (mode === "supabase" && supabase) {
      const { data } = await supabase
        .from("processing_logs")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(limit);
      return (data as ProcessingLog[]) ?? [];
    }
    return readLocalStore().processing_logs.slice(0, limit);
  },

  async clearDemoData(): Promise<{ removedStories: number; removedArticles: number }> {
    const { mode, supabase } = await getActiveBackend();
    if (mode === "supabase" && supabase) {
      await supabase.from("incidents").delete().eq("origin", "demo");
      await supabase.from("articles").delete().eq("origin", "demo");
      await supabase.from("stories").delete().eq("origin", "demo");
      await supabase.from("briefings").delete().eq("origin", "demo");
      return { removedStories: 0, removedArticles: 0 };
    }
    const store = readLocalStore();
    const prevStories = store.stories.length;
    const prevArticles = store.articles.length;
    store.stories = store.stories.filter((s) => s.origin !== "demo");
    store.articles = store.articles.filter((a) => a.origin !== "demo");
    store.incidents = store.incidents.filter((i) => i.origin !== "demo");
    store.briefings = store.briefings.filter((b) => b.origin !== "demo");
    writeLocalStore(store);
    return {
      removedStories: prevStories - store.stories.length,
      removedArticles: prevArticles - store.articles.length,
    };
  },

  async getSystemStatus(): Promise<SystemConnectionStatus> {
    const supaCfg = getSupabaseConfigStatus();
    const { mode } = await getActiveBackend();
    const sources = await this.listSources();
    const subscribers = await this.listSubscribers();

    const openAiKey = Boolean(process.env.OPENAI_API_KEY?.trim());
    const openAiModel = process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini";
    const tgToken = Boolean(process.env.TELEGRAM_BOT_TOKEN?.trim());
    const tgDefaultChat = Boolean(process.env.TELEGRAM_DEFAULT_CHAT_ID?.trim());
    const xToken = Boolean(process.env.X_BEARER_TOKEN?.trim());
    const cronSecret = Boolean(process.env.CRON_SECRET?.trim());

    const enabledSources = sources.filter((s) => s.enabled);
    const healthySources = enabledSources.filter((s) => s.health_status === "healthy");
    const lastFetched = enabledSources
      .map((s) => s.last_success_at)
      .filter((x): x is string => Boolean(x))
      .sort()
      .at(-1) ?? null;

    return {
      supabase: {
        connected: mode === "supabase",
        mode: mode === "supabase" ? "supabase_postgres" : "local_persistent_store",
        url_configured: supaCfg.urlConfigured,
        auth_configured: supaCfg.readyForAuth,
        service_role_configured: supaCfg.serviceRoleConfigured,
        detail:
          mode === "supabase"
            ? "Connected to Supabase PostgreSQL & Auth"
            : supaCfg.urlConfigured
            ? "Supabase URL set; run supabase/migrations/0001_maldives_intelligence.sql to activate Postgres tables (using local persistent store fallback)"
            : "Supabase env vars not set — operating on local persistent relational store (.data/maldives-intel-db.json)",
      },
      openai: {
        connected: openAiKey,
        mode: openAiKey ? "openai_api" : "heuristic_nlp_fallback",
        model: openAiModel,
        detail: openAiKey
          ? `OpenAI API active (${openAiModel}) for summarization, Dhivehi translation & classification`
          : "OPENAI_API_KEY not configured — using deterministic Maldives NLP & Dhivehi lexicon analyzer",
      },
      telegram: {
        connected: tgToken,
        token_configured: tgToken,
        default_chat_configured: tgDefaultChat,
        bot_username: null,
        subscriber_count: subscribers.length + (tgDefaultChat ? 1 : 0),
        detail: tgToken
          ? "Telegram Bot API token configured and ready for alerts & webhook commands"
          : "TELEGRAM_BOT_TOKEN not configured — bot command engine & interactive simulator active locally",
      },
      rss_collector: {
        connected: true,
        enabled_sources: enabledSources.length,
        healthy_sources: healthySources.length,
        last_collection_at: lastFetched,
        detail: lastFetched
          ? `Live HTTP RSS/Atom collector operational (${healthySources.length}/${enabledSources.length} feeds healthy)`
          : `Ready to collect from ${enabledSources.length} enabled feeds`,
      },
      social_apis: {
        reddit_public_json: true,
        x_api_configured: xToken,
        detail: xToken
          ? "Reddit RSS/JSON + X API v2 Bearer Token configured"
          : "Reddit r/maldives feed active; X API unconfigured (set X_BEARER_TOKEN to enable X stream)",
      },
      cloudflare_worker: {
        configured: true,
        cron_secret_configured: cronSecret,
        schedules: ["*/15 * * * *", "0 2,14 * * *", "0 3 * * 0"],
        detail: cronSecret
          ? "Cloudflare Worker (workers/collector) & CRON_SECRET configured"
          : "Worker code ready in workers/collector/cloudflare.config.ts (set CRON_SECRET before remote deploy)",
      },
    };
  },
};
