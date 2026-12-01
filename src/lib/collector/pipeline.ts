import type { Article, CollectedPost, Source } from "@/types/intelligence";
import { db } from "@/lib/db/repository";
import { fetchSourceItems } from "@/lib/collector/rss-fetcher";
import { analyzeCollectedItem } from "@/lib/ai/intelligence-engine";
import {
  buildOrUpdateStoryCluster,
  findMatchingStory,
} from "@/lib/ai/story-clustering";
import { dispatchStoryAlertToTelegram } from "@/lib/telegram/bot-service";

export interface CollectionRunSummary {
  sourcesChecked: number;
  sourcesSucceeded: number;
  sourcesFailed: number;
  itemsFetched: number;
  newArticlesSaved: number;
  newStoriesCreated: number;
  developingStoriesUpdated: number;
  telegramAlertsSent: number;
  errors: Array<{ source: string; error: string }>;
}

export async function runCollectionPipeline(opts?: {
  sourceId?: string;
  maxItemsPerSource?: number;
}): Promise<CollectionRunSummary> {
  const allSources = await db.listSources();
  const targetSources: Source[] = opts?.sourceId
    ? allSources.filter((s) => s.id === opts.sourceId)
    : allSources.filter((s) => s.enabled && (s.feed_url || s.source_type === "reddit" || (s.source_type === "x" && process.env.X_BEARER_TOKEN)));

  const topics = await db.listTopics();
  const maxItems = opts?.maxItemsPerSource ?? 6;

  const summary: CollectionRunSummary = {
    sourcesChecked: targetSources.length,
    sourcesSucceeded: 0,
    sourcesFailed: 0,
    itemsFetched: 0,
    newArticlesSaved: 0,
    newStoriesCreated: 0,
    developingStoriesUpdated: 0,
    telegramAlertsSent: 0,
    errors: [],
  };

  // Fetch all target sources concurrently in bounded batches of 4
  const batchSize = 4;
  for (let i = 0; i < targetSources.length; i += batchSize) {
    const batch = targetSources.slice(i, i + batchSize);
    const batchResults = await Promise.allSettled(
      batch.map(async (source) => {
        const fetchedAt = new Date().toISOString();
        try {
          const { items, warning } = await fetchSourceItems(source, maxItems);
          await db.updateSourcePatch(source.id, {
            last_fetched_at: fetchedAt,
            last_success_at: warning ? source.last_success_at : fetchedAt,
            health_status: warning ? "idle" : "healthy",
            last_error: warning ?? null,
          });
          return { source, items };
        } catch (err) {
          const message = err instanceof Error ? err.message : String(err);
          await db.updateSourcePatch(source.id, {
            last_fetched_at: fetchedAt,
            health_status: "error",
            last_error: message,
          });
          await db.addLog({
            stage: "collector",
            level: "error",
            source_name: source.name,
            message: `Collection error: ${message}`,
          });
          throw { sourceName: source.name, message };
        }
      })
    );

    for (const outcome of batchResults) {
      if (outcome.status === "rejected") {
        summary.sourcesFailed += 1;
        const reason = outcome.reason as { sourceName?: string; message?: string };
        summary.errors.push({
          source: reason?.sourceName || "Source",
          error: reason?.message || "Fetch failed",
        });
        continue;
      }

      summary.sourcesSucceeded += 1;
      const { source, items } = outcome.value;
      summary.itemsFetched += items.length;

      for (const rawItem of items) {
        if (!rawItem.url || (await db.hasArticleUrl(rawItem.url))) {
          continue;
        }

        const analysis = await analyzeCollectedItem({
          rawTitle: rawItem.title,
          rawContent: rawItem.content,
          source,
          topics,
        });

        // For broad international RSS feeds, only ingest items with real Maldives / Indian Ocean relevance
        if (source.scope === "international" && analysis.maldivesRelevanceScore < 45) {
          continue;
        }

        const nowIso = new Date().toISOString();
        const postId = `post-${crypto.randomUUID().slice(0, 10)}`;
        const articleId = `art-${crypto.randomUUID().slice(0, 10)}`;

        const post: CollectedPost = {
          id: postId,
          source_id: source.id,
          external_id: rawItem.externalId,
          url: rawItem.url,
          raw_title: rawItem.title,
          raw_content: rawItem.content,
          author: rawItem.author,
          language: analysis.language,
          published_at: rawItem.publishedAt,
          discovered_at: nowIso,
          processing_status: "processed",
          origin: "live",
        };

        const activeStories = await db.listStories({ includeDismissed: true });
        const draftArticleWithoutStory: Omit<Article, "story_id"> = {
          id: articleId,
          collected_post_id: postId,
          source_id: source.id,
          source_name: source.name,
          source_kind: source.display_kind,
          is_official_source: source.is_official,
          url: rawItem.url,
          original_title: rawItem.title,
          original_content: rawItem.content,
          translated_content: analysis.translatedContent,
          ai_headline: analysis.aiHeadline,
          ai_summary: analysis.aiSummary,
          image_url: rawItem.imageUrl,
          main_subject: analysis.mainSubject,
          language: analysis.language,
          scope: analysis.scope,
          category: analysis.category,
          content_kind: analysis.contentKind,
          incident_type: analysis.incidentType,
          verification_status: analysis.verificationStatus,
          priority: analysis.priority,
          maldives_relevance_score: analysis.maldivesRelevanceScore,
          location_id: analysis.locationId,
          location_name: analysis.locationName,
          atoll_name: analysis.atollName,
          latitude: analysis.latitude,
          longitude: analysis.longitude,
          organizations: analysis.organizations,
          people: analysis.people,
          topic_ids: analysis.topicIds,
          published_at: rawItem.publishedAt,
          discovered_at: nowIso,
          is_dismissed: false,
          origin: "live",
        };

        const matchedStory = findMatchingStory(draftArticleWithoutStory, activeStories);
        const storyId = matchedStory?.id ?? `story-${crypto.randomUUID().slice(0, 10)}`;
        const existingBundle = matchedStory
          ? await db.getStoryWithArticles(matchedStory.id)
          : null;

        const fullArticle: Article = {
          ...draftArticleWithoutStory,
          story_id: storyId,
        };

        const clusterResult = buildOrUpdateStoryCluster({
          existingStory: matchedStory,
          existingArticlesForStory: existingBundle?.articles ?? [],
          newArticle: fullArticle,
          source,
        });

        clusterResult.story.keywords_matched = Array.from(
          new Set([
            ...clusterResult.story.keywords_matched,
            ...analysis.keywordsMatched,
          ])
        );

        await db.saveIngestedBundle({
          post,
          article: fullArticle,
          story: clusterResult.story,
          isNewStory: clusterResult.isNewStory,
          incident: clusterResult.incident,
        });

        summary.newArticlesSaved += 1;
        if (clusterResult.isNewStory) {
          summary.newStoriesCreated += 1;
        } else {
          summary.developingStoriesUpdated += 1;
        }

        if (clusterResult.shouldNotifyTelegram) {
          const tgRes = await dispatchStoryAlertToTelegram(
            clusterResult.story,
            fullArticle
          );
          summary.telegramAlertsSent += tgRes.sentCount;
        }
      }
    }
  }

  await db.addLog({
    stage: "collector",
    level: summary.sourcesFailed > 0 && summary.sourcesSucceeded === 0 ? "warn" : "info",
    source_name: null,
    message: `Collection cycle complete: ${summary.sourcesSucceeded}/${summary.sourcesChecked} sources OK, ${summary.newArticlesSaved} new live articles (${summary.newStoriesCreated} new stories, ${summary.developingStoriesUpdated} clustered updates).`,
    metadata: summary as unknown as Record<string, unknown>,
  });

  return summary;
}
