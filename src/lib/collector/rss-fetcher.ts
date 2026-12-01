import { XMLParser } from "fast-xml-parser";
import type { Source } from "@/types/intelligence";

export interface RawFeedItem {
  externalId: string;
  url: string;
  title: string;
  content: string;
  imageUrl: string | null;
  author: string | null;
  publishedAt: string;
}

const xmlParser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  trimValues: true,
  parseTagValue: false,
});

function stripHtml(html: string): string {
  return html
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&#x([0-9a-f]+);/gi, (_, h: string) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d: string) => String.fromCodePoint(parseInt(d, 10)))
    .replace(/&nbsp;/gi, " ")
    .replace(/&quot;/gi, '"')
    .replace(/&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&amp;/gi, "&")
    .replace(/\s+/g, " ")
    .trim();
}

function extractText(val: unknown): string {
  if (!val) return "";
  if (typeof val === "string") return stripHtml(val);
  if (typeof val === "number") return String(val);
  if (typeof val === "object") {
    const obj = val as Record<string, unknown>;
    if (typeof obj["#text"] === "string") return stripHtml(obj["#text"]);
    if (typeof obj["__cdata"] === "string") return stripHtml(obj["__cdata"]);
  }
  return "";
}

function extractAtomLink(linkNode: unknown): string {
  if (!linkNode) return "";
  if (typeof linkNode === "string") return linkNode.trim();
  if (Array.isArray(linkNode)) {
    const alt = linkNode.find(
      (l) => typeof l === "object" && l && (l as Record<string, unknown>)["@_rel"] === "alternate"
    );
    const chosen = alt ?? linkNode[0];
    return extractAtomLink(chosen);
  }
  if (typeof linkNode === "object") {
    const obj = linkNode as Record<string, unknown>;
    if (typeof obj["@_href"] === "string") return obj["@_href"].trim();
    if (typeof obj["#text"] === "string") return obj["#text"].trim();
  }
  return "";
}

function safeIsoDate(raw: string): string {
  if (!raw) return new Date().toISOString();
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return new Date().toISOString();
  return parsed.toISOString();
}

async function fetchWithRetry(
  url: string,
  headers: Record<string, string>,
  maxRetries = 2
): Promise<Response> {
  let lastError: unknown = null;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 9000);
    try {
      const res = await fetch(url, {
        headers,
        signal: controller.signal,
        redirect: "follow",
        cache: "no-store",
      });
      clearTimeout(timer);
      if (res.ok || (res.status >= 400 && res.status < 500 && res.status !== 429)) {
        return res;
      }
      lastError = new Error(`HTTP ${res.status} ${res.statusText}`);
    } catch (err) {
      clearTimeout(timer);
      lastError = err;
    }
    if (attempt < maxRetries) {
      await new Promise((r) => setTimeout(r, 500 * Math.pow(2, attempt)));
    }
  }
  throw lastError instanceof Error ? lastError : new Error(String(lastError));
}

function extractImageUrl(entry: Record<string, unknown>, rawHtml?: string): string | null {
  const pickUrl = (node: unknown): string | null => {
    if (!node) return null;
    if (Array.isArray(node)) {
      for (const n of node) {
        const found = pickUrl(n);
        if (found) return found;
      }
      return null;
    }
    if (typeof node === "object") {
      const o = node as Record<string, unknown>;
      const url = typeof o["@_url"] === "string" ? o["@_url"].trim() : null;
      if (url && /^https?:\/\//i.test(url)) return url;
    }
    return null;
  };

  const fromMedia =
    pickUrl(entry["media:content"]) ||
    pickUrl(entry["media:thumbnail"]) ||
    pickUrl(entry.enclosure);
  if (fromMedia) return fromMedia;

  if (rawHtml) {
    const m = rawHtml.match(/<img[^>]+src=["'](https?:\/\/[^"']+)["']/i);
    if (m?.[1]) return m[1];
  }
  return null;
}

export function parseRssOrAtomXml(xmlText: string, fallbackBaseUrl: string): RawFeedItem[] {
  const parsed = xmlParser.parse(xmlText) as Record<string, unknown>;
  const items: RawFeedItem[] = [];

  // RSS 2.0 / RDF
  const rssChannel =
    (parsed?.rss as Record<string, unknown>)?.channel ??
    (parsed?.["rdf:RDF"] as Record<string, unknown>);
  if (rssChannel && typeof rssChannel === "object") {
    const rawItems = (rssChannel as Record<string, unknown>).item;
    const list = Array.isArray(rawItems) ? rawItems : rawItems ? [rawItems] : [];
    for (const entry of list) {
      if (!entry || typeof entry !== "object") continue;
      const e = entry as Record<string, unknown>;
      const title = extractText(e.title);
      let url = extractAtomLink(e.link) || extractText(e.guid);
      if (url && url.startsWith("/")) {
        url = new URL(url, fallbackBaseUrl).toString();
      }
      const rawHtml =
        typeof e["content:encoded"] === "string"
          ? e["content:encoded"]
          : typeof e.description === "string"
          ? e.description
          : "";
      const imageUrl = extractImageUrl(e, rawHtml);
      const description =
        extractText(e["content:encoded"]) ||
        extractText(e.description) ||
        extractText(e.summary);
      const author =
        extractText(e["dc:creator"]) || extractText(e.author) || null;
      const pubDate = safeIsoDate(
        extractText(e.pubDate) || extractText(e["dc:date"])
      );
      const externalId = extractText(e.guid) || url || title;
      if (title && url) {
        items.push({
          externalId,
          url,
          title,
          content: description.slice(0, 2400),
          imageUrl,
          author,
          publishedAt: pubDate,
        });
      }
    }
  }

  // Atom 1.0
  const atomFeed = parsed?.feed as Record<string, unknown> | undefined;
  if (atomFeed && typeof atomFeed === "object") {
    const rawEntries = atomFeed.entry;
    const list = Array.isArray(rawEntries)
      ? rawEntries
      : rawEntries
      ? [rawEntries]
      : [];
    for (const entry of list) {
      if (!entry || typeof entry !== "object") continue;
      const e = entry as Record<string, unknown>;
      const title = extractText(e.title);
      let url = extractAtomLink(e.link);
      if (url && url.startsWith("/")) {
        url = new URL(url, fallbackBaseUrl).toString();
      }
      const content =
        extractText(e.content) || extractText(e.summary) || "";
      const authorObj = e.author as Record<string, unknown> | undefined;
      const author = authorObj ? extractText(authorObj.name) : null;
      const publishedAt = safeIsoDate(
        extractText(e.published) || extractText(e.updated)
      );
      const externalId = extractText(e.id) || url || title;
      const imageUrl = extractImageUrl(e, typeof e.content === "string" ? e.content : "");
      if (title && url) {
        items.push({
          externalId,
          url,
          title,
          content: content.slice(0, 2400),
          imageUrl,
          author: author || null,
          publishedAt,
        });
      }
    }
  }

  return items;
}

/**
 * Fetches live items for a given Source using legitimate RSS/Atom feeds,
 * Reddit public JSON/RSS, or X API v2 when X_BEARER_TOKEN is configured.
 */
export async function fetchSourceItems(
  source: Source,
  maxItems = 10
): Promise<{ items: RawFeedItem[]; warning?: string }> {
  const userAgent =
    process.env.REDDIT_USER_AGENT?.trim() ||
    "MaldivesIntelligenceNewsroom/1.0 (+https://localhost)";

  // 1. X / Twitter API v2 (only when X_BEARER_TOKEN is configured)
  if (source.source_type === "x") {
    const bearer = process.env.X_BEARER_TOKEN?.trim();
    if (!bearer) {
      throw new Error("X_BEARER_TOKEN is not configured in environment variables");
    }
    const query = encodeURIComponent("(Maldives OR Malé OR Addu OR Hulhumale) -is:retweet");
    const res = await fetchWithRetry(
      `https://api.twitter.com/2/tweets/search/recent?query=${query}&max_results=10&tweet.fields=created_at,author_id,text`,
      {
        Authorization: `Bearer ${bearer}`,
        "User-Agent": userAgent,
      }
    );
    if (!res.ok) {
      throw new Error(`X API responded with HTTP ${res.status}`);
    }
    const json = (await res.json()) as {
      data?: Array<{ id: string; text: string; created_at?: string; author_id?: string }>;
    };
    const items: RawFeedItem[] = (json.data ?? []).slice(0, maxItems).map((t) => ({
      externalId: t.id,
      url: `https://x.com/i/web/status/${t.id}`,
      title: t.text.slice(0, 140),
      content: t.text,
      imageUrl: null,
      author: t.author_id ?? null,
      publishedAt: safeIsoDate(t.created_at ?? ""),
    }));
    return { items };
  }

  // 2. Reddit source (supports JSON or RSS fallback)
  if (source.source_type === "reddit") {
    const jsonUrl = "https://www.reddit.com/r/maldives/new.json?limit=12";
    try {
      const res = await fetchWithRetry(jsonUrl, {
        "User-Agent": userAgent,
        Accept: "application/json",
      });
      if (res.ok) {
        const payload = (await res.json()) as {
          data?: {
            children?: Array<{
              data: {
                id: string;
                title: string;
                selftext?: string;
                permalink: string;
                author?: string;
                created_utc?: number;
              };
            }>;
          };
        };
        const children = payload.data?.children ?? [];
        return {
          items: children.slice(0, maxItems).map(({ data: d }) => ({
            externalId: d.id,
            url: `https://www.reddit.com${d.permalink}`,
            title: stripHtml(d.title),
            content: stripHtml(d.selftext ?? "").slice(0, 2000),
            imageUrl: null,
            author: d.author ?? null,
            publishedAt: d.created_utc
              ? new Date(d.created_utc * 1000).toISOString()
              : new Date().toISOString(),
          })),
        };
      }
    } catch {
      // Fall through to RSS feed_url if JSON endpoint blocks
    }
  }

  // 3. Standard RSS / Atom Feed
  if (!source.feed_url) {
    return {
      items: [],
      warning: "No RSS/API feed URL configured for this source (manual/advisory source)",
    };
  }

  const res = await fetchWithRetry(source.feed_url, {
    "User-Agent": userAgent,
    Accept:
      "application/rss+xml, application/atom+xml, application/xml, text/xml, */*;q=0.8",
  });

  if (!res.ok) {
    throw new Error(`Feed HTTP ${res.status} (${res.statusText})`);
  }

  const text = await res.text();
  if (!text || (!text.includes("<rss") && !text.includes("<feed") && !text.includes("<rdf"))) {
    throw new Error("Response was not a valid RSS/Atom XML document");
  }

  const parsed = parseRssOrAtomXml(text, source.url);
  return { items: parsed.slice(0, maxItems) };
}
