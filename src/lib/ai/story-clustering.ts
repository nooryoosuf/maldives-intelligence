import type {
  Article,
  Incident,
  NotificationPriority,
  Source,
  Story,
  VerificationStatus,
} from "@/types/intelligence";

const STOPWORDS = new Set([
  "the", "and", "for", "with", "that", "this", "from", "have", "has", "had",
  "were", "was", "are", "been", "over", "into", "after", "near", "amid", "says",
  "said", "maldives", "maldivian", "report", "reports", "reported", "news",
  "today", "new", "more", "will", "about", "under", "their", "they",
]);

function tokenize(text: string): Set<string> {
  const words = text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOPWORDS.has(w));
  return new Set(words);
}

function jaccardSimilarity(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let intersection = 0;
  for (const token of a) {
    if (b.has(token)) intersection += 1;
  }
  const union = a.size + b.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

/**
 * Checks if two texts are near-verbatim reposts of the exact same original social claim
 * so we never count copy-pasted reposts as independent confirmation.
 */
export function isVerbatimRepost(textA: string, textB: string): boolean {
  const tokensA = tokenize(textA);
  const tokensB = tokenize(textB);
  return jaccardSimilarity(tokensA, tokensB) >= 0.86;
}

/**
 * Finds an existing developing story within a 36-hour window that matches the incoming article.
 */
export function findMatchingStory(
  article: Omit<Article, "story_id">,
  existingStories: Story[]
): Story | null {
  const articleTime = new Date(article.published_at).getTime();
  const articleTokens = tokenize(
    `${article.ai_headline} ${article.main_subject} ${article.organizations.join(" ")}`
  );

  let bestStory: Story | null = null;
  let bestScore = 0;

  for (const story of existingStories) {
    const storyTime = new Date(story.last_updated_at).getTime();
    const hoursApart = Math.abs(articleTime - storyTime) / 3600_000;
    if (hoursApart > 36) continue;
    if (story.scope !== article.scope) continue;

    const storyTokens = tokenize(
      `${story.headline} ${story.main_subject} ${story.organizations.join(" ")}`
    );
    let score = jaccardSimilarity(articleTokens, storyTokens);

    // Location & category alignment boosts
    if (article.location_id && story.location_id === article.location_id && article.location_id !== "loc-male") {
      score += 0.14;
    }
    if (story.category === article.category) {
      score += 0.08;
    }
    const orgOverlap = article.organizations.some((o) =>
      story.organizations.includes(o)
    );
    if (orgOverlap) {
      score += 0.1;
    }

    if (score > bestScore) {
      bestScore = score;
      bestStory = story;
    }
  }

  return bestScore >= 0.36 ? bestStory : null;
}

function rankVerification(v: VerificationStatus): number {
  switch (v) {
    case "officially_confirmed":
      return 4;
    case "corroborated":
      return 3;
    case "reported":
      return 2;
    default:
      return 1;
  }
}

function rankPriority(p: NotificationPriority): number {
  switch (p) {
    case "CRITICAL":
      return 3;
    case "IMPORTANT":
      return 2;
    default:
      return 1;
  }
}

/**
 * Merges a newly processed article into an existing Story or creates a new Story,
 * strictly enforcing journalistic verification & duplicate-alert suppression rules.
 */
export function buildOrUpdateStoryCluster(params: {
  existingStory: Story | null;
  existingArticlesForStory: Article[];
  newArticle: Article;
  source: Source;
}): {
  story: Story;
  isNewStory: boolean;
  shouldNotifyTelegram: boolean;
  incident: Incident | null;
} {
  const { existingStory, existingArticlesForStory, newArticle, source } = params;

  if (!existingStory) {
    const slugBase = newArticle.ai_headline
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 64);

    const story: Story = {
      id: newArticle.story_id,
      slug: `${slugBase || "story"}-${newArticle.id.slice(-5)}`,
      headline: newArticle.ai_headline,
      summary: newArticle.ai_summary,
      image_url: newArticle.image_url ?? null,
      main_subject: newArticle.main_subject,
      scope: newArticle.scope,
      category: newArticle.category,
      content_kind: newArticle.content_kind,
      verification_status: newArticle.verification_status,
      priority: newArticle.priority,
      is_breaking: newArticle.priority === "CRITICAL",
      is_developing: false,
      source_count: 1,
      independent_source_count: source.is_independent_publisher ? 1 : 0,
      has_official_confirmation: source.is_official || newArticle.verification_status === "officially_confirmed",
      location_id: newArticle.location_id,
      location_name: newArticle.location_name,
      atoll_name: newArticle.atoll_name,
      latitude: newArticle.latitude,
      longitude: newArticle.longitude,
      organizations: newArticle.organizations,
      people: newArticle.people,
      topic_ids: newArticle.topic_ids,
      keywords_matched: [],
      first_reported_at: newArticle.published_at,
      last_updated_at: newArticle.published_at,
      timeline: [
        {
          timestamp: newArticle.published_at,
          label: newArticle.ai_headline,
          source_name: source.name,
          source_kind: source.display_kind,
          url: newArticle.url,
          verification_delta: newArticle.verification_status,
        },
      ],
      article_ids: [newArticle.id],
      telegram_notified_priority: null,
      telegram_notified_at: null,
      is_dismissed: false,
      origin: newArticle.origin,
    };

    const incident = buildIncidentIfApplicable(story, newArticle, source, [newArticle]);
    return {
      story,
      isNewStory: true,
      shouldNotifyTelegram:
        story.priority === "CRITICAL" || story.priority === "IMPORTANT",
      incident,
    };
  }

  // Updating an existing story cluster
  const allArticles = [...existingArticlesForStory, newArticle];
  const uniqueSourceIds = new Set(allArticles.map((a) => a.source_id));

  // Count genuinely independent publisher reports (excluding social reposts & verbatim copies)
  const independentPublishers: Article[] = [];
  for (const art of allArticles) {
    if (art.source_kind === "Reddit" || art.source_kind === "X" || art.source_kind === "Facebook") {
      continue;
    }
    const alreadySamePublisher = independentPublishers.some(
      (p) => p.source_id === art.source_id
    );
    const verbatimCopy = independentPublishers.some((p) =>
      isVerbatimRepost(p.original_content || p.original_title, art.original_content || art.original_title)
    );
    if (!alreadySamePublisher && !verbatimCopy) {
      independentPublishers.push(art);
    }
  }

  const hasOfficial =
    existingStory.has_official_confirmation ||
    source.is_official ||
    newArticle.verification_status === "officially_confirmed";

  let verification: VerificationStatus = existingStory.verification_status;
  if (hasOfficial) {
    verification = "officially_confirmed";
  } else if (independentPublishers.length >= 2) {
    verification = "corroborated";
  } else if (independentPublishers.length === 1) {
    verification = "reported";
  } else {
    verification = "unverified";
  }

  const upgradedVerification =
    rankVerification(verification) > rankVerification(existingStory.verification_status);

  const nextPriority: NotificationPriority =
    rankPriority(newArticle.priority) > rankPriority(existingStory.priority)
      ? newArticle.priority
      : existingStory.priority;

  const prevNotifiedRank = existingStory.telegram_notified_priority
    ? rankPriority(existingStory.telegram_notified_priority)
    : 0;

  // Avoid duplicate Telegram notifications for the same developing story unless
  // priority escalated to CRITICAL or official confirmation just arrived!
  const shouldNotifyTelegram =
    (prevNotifiedRank === 0 && rankPriority(nextPriority) >= 2) ||
    (rankPriority(nextPriority) > prevNotifiedRank && nextPriority === "CRITICAL") ||
    (upgradedVerification && verification === "officially_confirmed" && !existingStory.has_official_confirmation);

  const updatedStory: Story = {
    ...existingStory,
    headline:
      source.is_official || rankVerification(newArticle.verification_status) > rankVerification(existingStory.verification_status)
        ? newArticle.ai_headline
        : existingStory.headline,
    summary: newArticle.ai_summary || existingStory.summary,
    image_url: existingStory.image_url || newArticle.image_url || null,
    verification_status: verification,
    priority: nextPriority,
    is_breaking: existingStory.is_breaking || nextPriority === "CRITICAL",
    is_developing: uniqueSourceIds.size >= 2 || allArticles.length >= 2,
    source_count: uniqueSourceIds.size,
    independent_source_count: independentPublishers.length,
    has_official_confirmation: hasOfficial,
    organizations: Array.from(
      new Set([...existingStory.organizations, ...newArticle.organizations])
    ),
    people: Array.from(new Set([...existingStory.people, ...newArticle.people])),
    topic_ids: Array.from(new Set([...existingStory.topic_ids, ...newArticle.topic_ids])),
    last_updated_at: newArticle.published_at,
    timeline: [
      ...existingStory.timeline,
      {
        timestamp: newArticle.published_at,
        label: newArticle.ai_headline,
        source_name: source.name,
        source_kind: source.display_kind,
        url: newArticle.url,
        verification_delta: verification,
      },
    ].sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()),
    article_ids: Array.from(new Set([...existingStory.article_ids, newArticle.id])),
    origin: newArticle.origin === "live" ? "live" : existingStory.origin,
  };

  const incident = buildIncidentIfApplicable(updatedStory, newArticle, source, allArticles);

  return {
    story: updatedStory,
    isNewStory: false,
    shouldNotifyTelegram,
    incident,
  };
}

function buildIncidentIfApplicable(
  story: Story,
  latestArticle: Article,
  latestSource: Source,
  allArticles: Article[]
): Incident | null {
  const incidentType =
    latestArticle.incident_type ??
    allArticles.find((a) => a.incident_type)?.incident_type ??
    null;

  if (!incidentType && story.content_kind !== "incident") {
    return null;
  }

  const resolvedType = incidentType ?? "public_safety_alert";
  const severity: Incident["severity"] =
    story.priority === "CRITICAL"
      ? "critical"
      : resolvedType === "marine_incident" || resolvedType === "fire"
      ? "high"
      : story.verification_status === "unverified"
      ? "low"
      : "moderate";

  const verificationNote =
    story.verification_status === "unverified"
      ? "UNVERIFIED SOCIAL REPORT: Originated from community/social posts without independent publisher or official agency confirmation. Do not publish as established fact."
      : story.verification_status === "officially_confirmed"
      ? `Officially confirmed via ${latestSource.is_official ? latestSource.name : "official agency statement"}.`
      : story.verification_status === "corroborated"
      ? `Corroborated across ${story.independent_source_count} independent newsrooms.`
      : `Single-source publisher report (${latestSource.name}); awaiting secondary corroboration or official statement.`;

  return {
    id: `inc-${story.id}`,
    story_id: story.id,
    incident_type: resolvedType,
    title: story.headline,
    summary: story.summary,
    severity,
    status: "active",
    verification_status: story.verification_status,
    verification_note: verificationNote,
    location_id: story.location_id,
    location_name: story.location_name || "Maldives",
    atoll_name: story.atoll_name,
    latitude: story.latitude ?? 4.1755,
    longitude: story.longitude ?? 73.5093,
    reported_at: story.first_reported_at,
    updated_at: story.last_updated_at,
    official_agency: story.has_official_confirmation
      ? story.organizations[0] || latestSource.name
      : null,
    source_links: allArticles.map((a) => ({
      source_name: a.source_name,
      source_kind: a.source_kind,
      url: a.url,
      reported_at: a.published_at,
      is_official: a.is_official_source,
    })),
    timeline: story.timeline,
    origin: story.origin,
  };
}
