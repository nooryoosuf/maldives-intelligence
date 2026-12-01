/**
 * Builds public/snapshot.json from live RSS feeds for GitHub Pages static deployment.
 * Runs automatically in GitHub Actions (on push & every 30 minutes).
 */
import fs from "node:fs";
import path from "node:path";
import { XMLParser } from "fast-xml-parser";

const xmlParser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  trimValues: true,
  parseTagValue: false,
});

const LIVE_SOURCES = [
  {
    id: "src-atoll-times",
    name: "Atoll Times",
    url: "https://atolltimes.mv",
    feed_url: "https://atolltimes.mv/feed",
    source_type: "rss",
    display_kind: "News",
    scope: "national",
    is_official: false,
    is_independent_publisher: true,
    language: "en",
    enabled: true,
    fetch_interval_minutes: 15,
    credibility_tier: 2,
  },
  {
    id: "src-psm-news",
    name: "PSM News (State Broadcaster)",
    url: "https://psmnews.mv",
    feed_url: "https://psmnews.mv/en/feed",
    source_type: "government",
    display_kind: "Official",
    scope: "national",
    is_official: true,
    is_independent_publisher: true,
    language: "en",
    enabled: true,
    fetch_interval_minutes: 15,
    credibility_tier: 1,
  },
  {
    id: "src-corporate-mv",
    name: "Corporate Maldives",
    url: "https://corporatemaldives.com",
    feed_url: "https://corporatemaldives.com/feed/",
    source_type: "rss",
    display_kind: "News",
    scope: "national",
    is_official: false,
    is_independent_publisher: true,
    language: "en",
    enabled: true,
    fetch_interval_minutes: 30,
    credibility_tier: 2,
  },
  {
    id: "src-sun-mv",
    name: "Sun Online MV (Dhivehi)",
    url: "https://sun.mv",
    feed_url: "https://sun.mv/feed",
    source_type: "rss",
    display_kind: "News",
    scope: "national",
    is_official: false,
    is_independent_publisher: true,
    language: "dv",
    enabled: true,
    fetch_interval_minutes: 15,
    credibility_tier: 2,
  },
  {
    id: "src-bbc-asia",
    name: "BBC News — Asia & Indian Ocean",
    url: "https://www.bbc.com/news/world/asia",
    feed_url: "https://feeds.bbci.co.uk/news/world/asia/rss.xml",
    source_type: "rss",
    display_kind: "News",
    scope: "international",
    is_official: false,
    is_independent_publisher: true,
    language: "en",
    enabled: true,
    fetch_interval_minutes: 30,
    credibility_tier: 2,
  },
  {
    id: "src-aljazeera",
    name: "Al Jazeera International",
    url: "https://www.aljazeera.com",
    feed_url: "https://www.aljazeera.com/xml/rss/all.xml",
    source_type: "rss",
    display_kind: "News",
    scope: "international",
    is_official: false,
    is_independent_publisher: true,
    language: "en",
    enabled: true,
    fetch_interval_minutes: 30,
    credibility_tier: 2,
  },
];

function stripHtml(html = "") {
  return String(html)
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/<[^>]+>/g, " ")
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(parseInt(d, 10)))
    .replace(/&nbsp;/gi, " ")
    .replace(/&quot;/gi, '"')
    .replace(/&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&amp;/gi, "&")
    .replace(/\s+/g, " ")
    .trim();
}

function textOf(val) {
  if (!val) return "";
  if (typeof val === "string") return stripHtml(val);
  if (typeof val === "object") {
    return stripHtml(val["#text"] || val.__cdata || "");
  }
  return "";
}

function pickImg(entry, rawHtml = "") {
  const getUrl = (n) => {
    if (!n) return null;
    if (Array.isArray(n)) return n.map(getUrl).find(Boolean) || null;
    if (typeof n === "object" && typeof n["@_url"] === "string") return n["@_url"].trim();
    return null;
  };
  const m = getUrl(entry["media:content"]) || getUrl(entry["media:thumbnail"]) || getUrl(entry.enclosure);
  if (m) return m;
  const img = rawHtml.match(/<img[^>]+src=["'](https?:\/\/[^"']+)["']/i);
  return img ? img[1] : null;
}

function inferCategory(text, scope) {
  const l = text.toLowerCase();
  if (/\b(fire|capsiz|sinking|distress|missing person|yellow alert|orange alert|accident|crash|protest|outage)\b/i.test(l)) return "Incidents";
  if (/\b(majlis|parliament|president|minister|cabinet|election|mp |government|policy)\b/i.test(l)) return "Politics";
  if (/\b(mma|bml|reserve|debt|budget|economy|tax|bank|mvr|usd|finance|trade|gdp)\b/i.test(l)) return "Economy";
  if (/\b(tourism|tourist|resort|guesthouse|arrivals|mmprc)\b/i.test(l)) return "Tourism";
  if (/\b(weather|climate|reef|coral|monsoon|swell|environment|solar)\b/i.test(l)) return "Environment";
  if (/\b(airport|velana|flight|airline|ferry|seaplane|transport)\b/i.test(l)) return "Aviation & Transport";
  if (/\b(police|mndf|coast guard|court|arrest|crime)\b/i.test(l)) return "Police & Safety";
  if (/\b(fish|tuna|mifco|fishermen)\b/i.test(l)) return "Fisheries";
  if (/\b(hospital|health|igmh|aasandha|dengue)\b/i.test(l)) return "Health";
  if (scope === "international") return "International Relations";
  return "General News";
}

function inferLocation(text, scope) {
  const l = text.toLowerCase();
  const locs = [
    ["Hulhumalé", /\bhulhumal[eé]\b/i],
    ["Addu City", /\b(addu|hithadhoo|feydhoo|gan)\b/i],
    ["Fuvahmulah", /\bfuvahmulah\b/i],
    ["Kulhudhuffushi", /\bkulhudhuffushi\b/i],
    ["Thinadhoo", /\bthinadhoo\b/i],
    ["Malé City", /\bmal[eé]'?\b/i],
    ["Velana Airport", /\b(velana|hulhul[eé])\b/i],
    ["New Delhi, India", /\b(india|new delhi)\b/i],
    ["Colombo, Sri Lanka", /\b(sri lanka|colombo)\b/i],
    ["Indian Ocean", /\bindian ocean\b/i],
  ];
  for (const [name, re] of locs) {
    if (re.test(l)) return name;
  }
  return scope === "national" ? "Maldives (National)" : "International";
}

async function translateToDhivehi(text) {
  const clean = String(text || "").trim();
  if (!clean || /[\u0780-\u07BF]/.test(clean)) return clean;
  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=dv&dt=t&q=${encodeURIComponent(
      clean.slice(0, 420)
    )}`;
    const res = await fetch(url, {
      headers: { "User-Agent": "MaldivesIntelligenceNewsroom/1.0" },
      signal: AbortSignal.timeout(8000),
    });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data?.[0])) {
        const out = data[0].map((s) => (Array.isArray(s) ? s[0] : "")).join("").trim();
        if (out) return out;
      }
    }
  } catch {
    // Keep original if translation fails
  }
  return clean;
}

async function main() {
  const now = new Date().toISOString();
  const articles = [];
  const stories = [];
  const incidents = [];
  const sourcesOut = [];

  for (const src of LIVE_SOURCES) {
    let ok = false;
    let errMsg = null;
    let count = 0;
    try {
      const res = await fetch(src.feed_url, {
        headers: { "User-Agent": "MaldivesIntelligenceNewsroom/1.0" },
        signal: AbortSignal.timeout(12000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const xml = await res.text();
      const parsed = xmlParser.parse(xml);
      const rawItems = parsed?.rss?.channel?.item || parsed?.feed?.entry || [];
      const list = (Array.isArray(rawItems) ? rawItems : [rawItems]).slice(0, 8);
      ok = true;

      for (const e of list) {
        const title = textOf(e.title);
        const link =
          typeof e.link === "string"
            ? e.link
            : e.link?.["@_href"] || textOf(e.guid) || "";
        if (!title || !link) continue;

        const rawHtml =
          typeof e["content:encoded"] === "string"
            ? e["content:encoded"]
            : typeof e.description === "string"
            ? e.description
            : "";
        const content =
          textOf(e["content:encoded"]) ||
          textOf(e.description) ||
          textOf(e.summary) ||
          title;
        const full = `${title} ${content}`;

        if (
          src.scope === "international" &&
          !/\b(maldives|indian ocean|india|sri lanka|china|climate|tourism|maritime|asia|oil|trade)\b/i.test(full)
        ) {
          continue;
        }

        const imageUrl = pickImg(e, rawHtml);
        const pub = new Date(textOf(e.pubDate) || textOf(e.published) || now);
        const pubIso = Number.isNaN(pub.getTime()) ? now : pub.toISOString();
        const category = inferCategory(full, src.scope);
        const locationName = inferLocation(full, src.scope);
        const verification = src.is_official ? "officially_confirmed" : "reported";
        const isIncident = category === "Incidents";
        const priority = isIncident ? "CRITICAL" : src.is_official ? "IMPORTANT" : "GENERAL";

        const idSuffix = Buffer.from(link).toString("base64url").slice(-10);
        const storyId = `story-${idSuffix}`;
        const articleId = `art-${idSuffix}`;
        const summary = content.slice(0, 260) + (content.length > 260 ? "…" : "");

        articles.push({
          id: articleId,
          collected_post_id: null,
          source_id: src.id,
          source_name: src.name,
          source_kind: src.display_kind,
          is_official_source: src.is_official,
          url: link,
          original_title: title,
          original_content: content.slice(0, 1500),
          translated_content: null,
          ai_headline: title,
          ai_summary: summary,
          image_url: imageUrl,
          main_subject: category,
          language: src.language === "dv" ? "dv" : "en",
          scope: src.scope,
          category,
          content_kind: isIncident ? "incident" : src.is_official ? "announcement" : "news",
          incident_type: isIncident ? "public_safety_alert" : null,
          verification_status: verification,
          priority,
          maldives_relevance_score: src.scope === "national" ? 95 : 75,
          location_id: null,
          location_name: locationName,
          atoll_name: null,
          latitude: null,
          longitude: null,
          organizations: [],
          people: [],
          topic_ids: [],
          story_id: storyId,
          published_at: pubIso,
          discovered_at: now,
          is_dismissed: false,
          origin: "live",
        });

        stories.push({
          id: storyId,
          slug: storyId,
          headline: title,
          summary,
          image_url: imageUrl,
          main_subject: category,
          scope: src.scope,
          category,
          content_kind: isIncident ? "incident" : src.is_official ? "announcement" : "news",
          verification_status: verification,
          priority,
          is_breaking: priority === "CRITICAL",
          is_developing: false,
          source_count: 1,
          independent_source_count: 1,
          has_official_confirmation: src.is_official,
          location_id: null,
          location_name: locationName,
          atoll_name: null,
          latitude: null,
          longitude: null,
          organizations: [],
          people: [],
          topic_ids: [],
          keywords_matched: [],
          first_reported_at: pubIso,
          last_updated_at: pubIso,
          timeline: [
            {
              timestamp: pubIso,
              label: title,
              source_name: src.name,
              source_kind: src.display_kind,
              url: link,
              verification_delta: verification,
            },
          ],
          article_ids: [articleId],
          telegram_notified_priority: null,
          telegram_notified_at: null,
          is_dismissed: false,
          origin: "live",
        });

        if (isIncident) {
          incidents.push({
            id: `inc-${idSuffix}`,
            story_id: storyId,
            incident_type: "public_safety_alert",
            title,
            summary,
            severity: "high",
            status: "active",
            verification_status: verification,
            verification_note: src.is_official
              ? `Official report from ${src.name}.`
              : `Reported by ${src.name}.`,
            location_id: null,
            location_name: locationName,
            atoll_name: null,
            latitude: 4.1755,
            longitude: 73.5093,
            reported_at: pubIso,
            updated_at: pubIso,
            official_agency: src.is_official ? src.name : null,
            source_links: [
              {
                source_name: src.name,
                source_kind: src.display_kind,
                url: link,
                reported_at: pubIso,
                is_official: src.is_official,
              },
            ],
            timeline: [
              {
                timestamp: pubIso,
                label: title,
                source_name: src.name,
                source_kind: src.display_kind,
                url: link,
                verification_delta: verification,
              },
            ],
            origin: "live",
          });
        }
        count += 1;
      }
    } catch (err) {
      errMsg = err instanceof Error ? err.message : String(err);
    }

    sourcesOut.push({
      ...src,
      last_fetched_at: now,
      last_success_at: ok ? now : null,
      health_status: ok ? "healthy" : "error",
      last_error: errMsg,
      stories_contributed: count,
      created_at: now,
    });
  }

  stories.sort((a, b) => new Date(b.last_updated_at) - new Date(a.last_updated_at));
  articles.sort((a, b) => new Date(b.published_at) - new Date(a.published_at));

  // Translate live headlines & summaries into Dhivehi Thaana in batches of 5
  const articleByStoryId = new Map(articles.map((a) => [a.story_id, a]));
  for (let i = 0; i < stories.length; i += 5) {
    const batch = stories.slice(i, i + 5);
    await Promise.all(
      batch.map(async (s) => {
        const [hDv, sumDv] = await Promise.all([
          translateToDhivehi(s.headline),
          translateToDhivehi(s.summary.slice(0, 260)),
        ]);
        s.headline_dv = hDv;
        s.summary_dv = sumDv;
        const art = articleByStoryId.get(s.id);
        if (art) {
          art.headline_dv = hDv;
          art.summary_dv = sumDv;
        }
      })
    );
  }

  const toItem = (s) => ({
    story_id: s.id,
    headline: s.headline,
    summary: s.summary,
    category: s.category,
    location_name: s.location_name,
    verification_status: s.verification_status,
    published_at: s.last_updated_at,
    sources: s.timeline.map((t) => ({ name: t.source_name, url: t.url })),
  });

  const briefings = [
    {
      id: `brief-live-${Date.now()}`,
      briefing_type: "morning",
      title: "Maldives Intelligence — Live Desk Briefing",
      period_label:
        new Date().toLocaleString("en-GB", {
          timeZone: "Indian/Maldives",
          day: "numeric",
          month: "short",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        }) + " MVT",
      executive_summary: `Compiled ${stories.length} live stories (${
        stories.filter((s) => s.scope === "national").length
      } Maldives national, ${
        stories.filter((s) => s.scope === "international").length
      } international) automatically refreshed via GitHub Actions.`,
      generated_by: "structured_engine",
      sections: {
        top_national: stories.filter((s) => s.scope === "national").slice(0, 5).map(toItem),
        international_developments: stories.filter((s) => s.scope === "international").slice(0, 4).map(toItem),
        breaking_incidents: stories.filter((s) => s.category === "Incidents").slice(0, 4).map(toItem),
        developing_stories: stories.slice(0, 4).map(toItem),
        official_announcements: stories.filter((s) => s.has_official_confirmation).slice(0, 4).map(toItem),
        trending_discussions: [],
        worth_following: stories.filter((s) => ["Economy", "Politics", "Tourism"].includes(s.category)).slice(0, 4).map(toItem),
      },
      delivered_to_telegram: false,
      created_at: now,
      origin: "live",
    },
  ];

  const snapshot = {
    stories,
    articles,
    incidents,
    sources: sourcesOut,
    topics: [],
    savedStories: [],
    briefings,
    logs: [
      {
        id: "log-pages-1",
        stage: "collector",
        level: "info",
        source_name: null,
        message: `Static snapshot updated with ${stories.length} live stories across ${sourcesOut.filter((s) => s.health_status === "healthy").length} active feeds.`,
        created_at: now,
      },
    ],
    locations: [],
    preferences: null,
    subscribers: [],
    systemStatus: {
      supabase: {
        connected: false,
        mode: "local_persistent_store",
        url_configured: false,
        auth_configured: false,
        service_role_configured: false,
        detail: "GitHub Pages static preview (auto-updated every 30 min via GitHub Actions)",
      },
      openai: {
        connected: false,
        mode: "heuristic_nlp_fallback",
        model: "gpt-4o-mini",
        detail: "Deterministic Maldives newsroom classifier active",
      },
      telegram: {
        connected: false,
        token_configured: false,
        default_chat_configured: false,
        bot_username: null,
        subscriber_count: 0,
        detail: "Connect server deployment + TELEGRAM_BOT_TOKEN for live bot alerts",
      },
      rss_collector: {
        connected: true,
        enabled_sources: sourcesOut.length,
        healthy_sources: sourcesOut.filter((s) => s.health_status === "healthy").length,
        last_collection_at: now,
        detail: `Collected ${stories.length} live stories from active RSS feeds`,
      },
      social_apis: {
        reddit_public_json: false,
        x_api_configured: false,
        detail: "RSS publisher feeds active",
      },
      cloudflare_worker: {
        configured: true,
        cron_secret_configured: false,
        schedules: ["*/30 * * * * (GitHub Actions)"],
        detail: "GitHub Actions scheduled refresh active every 30 minutes",
      },
    },
    serverTime: now,
  };

  fs.mkdirSync(path.join(process.cwd(), "public"), { recursive: true });
  fs.writeFileSync(
    path.join(process.cwd(), "public", "snapshot.json"),
    JSON.stringify(snapshot, null, 2),
    "utf8"
  );
  console.log(`Wrote public/snapshot.json: ${stories.length} live stories, ${stories.filter((s) => s.image_url).length} with images`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
