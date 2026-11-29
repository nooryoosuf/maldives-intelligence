import type { Article, Briefing, Incident, Story, VerificationStatus } from "@/types/intelligence";
import { db } from "@/lib/db/repository";
import { generateEditorialBriefing } from "@/lib/ai/briefing-generator";
import { matchMaldivesLocation } from "@/lib/maldives-gazetteer";

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function formatMvtTime(iso: string): string {
  try {
    return (
      new Date(iso).toLocaleString("en-GB", {
        timeZone: "Indian/Maldives",
        day: "2-digit",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      }) + " MVT"
    );
  } catch {
    return iso;
  }
}

function formatVerificationLabel(status: VerificationStatus): string {
  switch (status) {
    case "officially_confirmed":
      return "OFFICIALLY CONFIRMED";
    case "corroborated":
      return "CORROBORATED (MULTI-SOURCE)";
    case "reported":
      return "REPORTED (SINGLE PUBLISHER)";
    default:
      return "UNVERIFIED SOCIAL REPORT";
  }
}

export function formatStoryTelegramNotification(
  story: Story,
  primaryArticle?: Article
): string {
  const appUrl = (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/$/, "");
  const priorityTag =
    story.priority === "CRITICAL"
      ? "🚨 <b>CRITICAL ALERT</b>"
      : story.priority === "IMPORTANT"
      ? "⚡ <b>IMPORTANT DEVELOPMENT</b>"
      : "📌 <b>INTELLIGENCE UPDATE</b>";

  const sourceName =
    primaryArticle?.source_name ||
    story.timeline.at(-1)?.source_name ||
    "Maldives Intelligence";
  const sourceUrl =
    primaryArticle?.url || story.timeline.at(-1)?.url || appUrl;
  const dashboardUrl = `${appUrl}/feed?story=${encodeURIComponent(story.id)}`;

  return [
    priorityTag,
    `<b>${escapeHtml(story.headline)}</b>`,
    "",
    escapeHtml(story.summary),
    "",
    `<b>Category:</b> ${escapeHtml(story.category)}`,
    `<b>Location:</b> ${escapeHtml(story.location_name || "Maldives")}`,
    `<b>Reported:</b> ${escapeHtml(formatMvtTime(story.last_updated_at))}`,
    `<b>Source:</b> ${escapeHtml(sourceName)}${story.source_count > 1 ? ` (+${story.source_count - 1} related)` : ""}`,
    `<b>Verification:</b> ${escapeHtml(formatVerificationLabel(story.verification_status))}`,
    "",
    `🔗 <a href="${escapeHtml(sourceUrl)}">Original Source</a>  |  🧭 <a href="${escapeHtml(dashboardUrl)}">View in Dashboard</a>`,
  ].join("\n");
}

export function formatBriefingForTelegram(briefing: Briefing): string {
  const appUrl = (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/$/, "");
  const lines: string[] = [
    `🗞 <b>${escapeHtml(briefing.title)}</b>`,
    `<i>${escapeHtml(briefing.period_label)}</i>`,
    "",
    escapeHtml(briefing.executive_summary),
  ];

  const renderGroup = (heading: string, items: Briefing["sections"]["top_national"]) => {
    if (!items || items.length === 0) return;
    lines.push("", `<b>${escapeHtml(heading)}</b>`);
    for (const item of items.slice(0, 3)) {
      const src = item.sources[0];
      const srcLink = src
        ? `<a href="${escapeHtml(src.url)}">${escapeHtml(src.name)}</a>`
        : "Source";
      lines.push(
        `• <b>${escapeHtml(item.headline)}</b> [${escapeHtml(formatVerificationLabel(item.verification_status))}] — ${srcLink}`
      );
    }
  };

  renderGroup("1. TOP NATIONAL STORIES", briefing.sections.top_national);
  renderGroup("2. INTERNATIONAL DEVELOPMENTS", briefing.sections.international_developments);
  renderGroup("3. BREAKING INCIDENTS", briefing.sections.breaking_incidents);
  renderGroup("4. DEVELOPING STORIES", briefing.sections.developing_stories);
  renderGroup("5. OFFICIAL ANNOUNCEMENTS", briefing.sections.official_announcements);

  lines.push("", `🧭 <a href="${escapeHtml(appUrl)}/briefings">Open Full Briefing & All Sources</a>`);
  return lines.join("\n");
}

export async function sendTelegramHtmlMessage(
  chatId: string,
  htmlText: string
): Promise<{ ok: boolean; error?: string }> {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  if (!token) {
    return {
      ok: false,
      error: "TELEGRAM_BOT_TOKEN is not configured in environment variables",
    };
  }

  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        text: htmlText.slice(0, 4050),
        parse_mode: "HTML",
        disable_web_page_preview: true,
      }),
    });
    const data = (await res.json()) as { ok: boolean; description?: string };
    if (!data.ok) {
      return { ok: false, error: data.description || `HTTP ${res.status}` };
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}

export async function verifyTelegramBotConnection(): Promise<{
  connected: boolean;
  username: string | null;
  firstName: string | null;
  error?: string;
}> {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  if (!token) {
    return {
      connected: false,
      username: null,
      firstName: null,
      error: "TELEGRAM_BOT_TOKEN not set",
    };
  }
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/getMe`, {
      cache: "no-store",
    });
    const data = (await res.json()) as {
      ok: boolean;
      result?: { username?: string; first_name?: string };
      description?: string;
    };
    if (!data.ok || !data.result) {
      return {
        connected: false,
        username: null,
        firstName: null,
        error: data.description || "Invalid Telegram Bot Token",
      };
    }
    return {
      connected: true,
      username: data.result.username ?? null,
      firstName: data.result.first_name ?? null,
    };
  } catch (err) {
    return {
      connected: false,
      username: null,
      firstName: null,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

/**
 * Dispatches story alert to active Telegram subscribers & default chat ID,
 * respecting priority thresholds and category preferences.
 */
export async function dispatchStoryAlertToTelegram(
  story: Story,
  primaryArticle?: Article
): Promise<{ sentCount: number; skippedReason?: string }> {
  const prefs = await db.getNotificationPreferences();
  if (!prefs.enabled) {
    return { sentCount: 0, skippedReason: "Notifications disabled in preferences" };
  }

  if (story.priority === "GENERAL") {
    return { sentCount: 0, skippedReason: "GENERAL priority queued for scheduled briefings" };
  }
  if (story.priority === "CRITICAL" && !prefs.critical_immediate) {
    return { sentCount: 0, skippedReason: "Critical immediate alerts disabled" };
  }
  if (story.priority === "IMPORTANT" && !prefs.important_immediate) {
    return { sentCount: 0, skippedReason: "Important immediate alerts disabled" };
  }
  if (
    prefs.categories.length > 0 &&
    !prefs.categories.includes(story.category)
  ) {
    return { sentCount: 0, skippedReason: `Category ${story.category} filtered out` };
  }

  const subscribers = await db.listSubscribers();
  const chatIds = new Set<string>(
    subscribers.filter((s) => s.is_active).map((s) => s.chat_id)
  );
  const defaultChat = process.env.TELEGRAM_DEFAULT_CHAT_ID?.trim();
  if (defaultChat) chatIds.add(defaultChat);

  if (chatIds.size === 0 || !process.env.TELEGRAM_BOT_TOKEN?.trim()) {
    return {
      sentCount: 0,
      skippedReason: "No active Telegram token/chat_id configured",
    };
  }

  const html = formatStoryTelegramNotification(story, primaryArticle);
  let sentCount = 0;
  for (const chatId of chatIds) {
    const res = await sendTelegramHtmlMessage(chatId, html);
    if (res.ok) sentCount += 1;
  }

  if (sentCount > 0) {
    await db.updateStoryPatch(story.id, {
      telegram_notified_priority: story.priority,
      telegram_notified_at: new Date().toISOString(),
    });
    await db.addLog({
      stage: "telegram",
      level: "info",
      source_name: null,
      message: `Dispatched ${story.priority} alert "${story.headline.slice(0, 60)}..." to ${sentCount} chat(s).`,
    });
  }

  return { sentCount };
}

/**
 * Handles all slash commands (/start, /today, /breaking, /maldives, /world,
 * /incidents, /saved, /search, /digest, /help) AND natural-language questions!
 * Works identically for real Telegram webhooks AND the dashboard Bot Console.
 */
export async function handleTelegramBotInput(params: {
  text: string;
  chatId?: string;
  username?: string | null;
  firstName?: string | null;
}): Promise<string> {
  const input = params.text.trim();
  const appUrl = (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/$/, "");

  if (params.chatId) {
    await db.upsertSubscriber({
      chat_id: params.chatId,
      username: params.username ?? null,
      first_name: params.firstName ?? null,
      is_active: true,
    });
  }

  const [rawCmd, ...argParts] = input.split(/\s+/);
  const cmd = rawCmd.toLowerCase().replace(/@\w+$/, "");
  const argText = argParts.join(" ").trim();

  if (cmd === "/start") {
    return [
      "🇲🇻 <b>Maldives Intelligence — Newsroom Desk Bot</b>",
      "",
      "Subscribed for priority breaking alerts, multi-source developing updates, and daily Maldives briefings.",
      "",
      "<b>Quick Commands:</b>",
      "/today — Today's intelligence briefing",
      "/breaking — Breaking & critical alerts",
      "/maldives — Latest national stories",
      "/world — International developments affecting Maldives",
      "/incidents — Reported incidents & verification status",
      "/saved — Bookmarked research stories",
      "/search &lt;topic&gt; — Search discovered stories",
      "/digest — Generate a fresh editorial briefing",
      "/help — Command & natural-language guide",
      "",
      "💬 <i>Or ask a natural-language question, e.g. \"What is happening in Addu?\" or \"Any reported marine incidents?\"</i>",
    ].join("\n");
  }

  if (cmd === "/help") {
    return [
      "🧭 <b>Maldives Intelligence — Command & Query Reference</b>",
      "",
      "<b>Slash Commands:</b>",
      "• /today — Latest Morning/Evening briefing",
      "• /breaking — Immediate CRITICAL & breaking alerts",
      "• /maldives — Top domestic stories across atolls & Malé",
      "• /world — Indian Ocean, India, Sri Lanka, China & global stories",
      "• /incidents — Active marine, fire, weather & safety incidents",
      "• /saved — Stories saved to your Research Desk",
      "• /search &lt;query&gt; — Keyword search across headlines, islands & entities",
      "• /digest — Compile a fresh briefing right now",
      "",
      "<b>Natural-Language Questions Supported:</b>",
      "• \"What is happening in Addu?\"",
      "• \"Any important news about tourism today?\"",
      "• \"Have there been any reported marine incidents?\"",
      "• \"What are the latest developments in Parliament?\"",
      "• \"Show me international news affecting Maldives.\"",
    ].join("\n");
  }

  const stories = await db.listStories({ includeDismissed: false });

  if (cmd === "/today") {
    const briefings = await db.listBriefings();
    const latest = briefings[0] ?? (await generateEditorialBriefing("morning"));
    return formatBriefingForTelegram(latest);
  }

  if (cmd === "/digest") {
    const hourMvt = Number(
      new Date().toLocaleString("en-US", {
        timeZone: "Indian/Maldives",
        hour: "numeric",
        hour12: false,
      })
    );
    const kind = hourMvt >= 15 ? "evening" : "morning";
    const fresh = await generateEditorialBriefing(kind);
    return formatBriefingForTelegram(fresh);
  }

  if (cmd === "/breaking") {
    const breaking = stories.filter((s) => s.is_breaking || s.priority === "CRITICAL").slice(0, 5);
    if (breaking.length === 0) {
      return "✅ No active CRITICAL breaking alerts at this moment.";
    }
    return formatStoryListResponse("🚨 BREAKING & CRITICAL ALERTS", breaking, appUrl);
  }

  if (cmd === "/maldives") {
    const nat = stories.filter((s) => s.scope === "national").slice(0, 6);
    return formatStoryListResponse("🇲🇻 NATIONAL INTELLIGENCE — MALDIVES", nat, appUrl);
  }

  if (cmd === "/world") {
    const intl = stories.filter((s) => s.scope === "international").slice(0, 6);
    return formatStoryListResponse("🌐 INTERNATIONAL DEVELOPMENTS RELEVANT TO MALDIVES", intl, appUrl);
  }

  if (cmd === "/incidents") {
    const incidents = (await db.listIncidents()).slice(0, 6);
    if (incidents.length === 0) {
      return "No active incidents currently logged.";
    }
    return formatIncidentListResponse(incidents, appUrl);
  }

  if (cmd === "/saved") {
    const saved = await db.listSavedStories();
    if (saved.length === 0) {
      return "Bookmark stories on the dashboard to access them via /saved.";
    }
    const savedStoryObjs = saved
      .map((sv) => stories.find((st) => st.id === sv.story_id))
      .filter((x): x is Story => Boolean(x))
      .slice(0, 6);
    return formatStoryListResponse("🔖 SAVED RESEARCH STORIES", savedStoryObjs, appUrl);
  }

  if (cmd === "/search") {
    if (!argText) {
      return "Usage: <code>/search Addu</code> or <code>/search Majlis reserve</code>";
    }
    const q = argText.toLowerCase();
    const matches = stories
      .filter(
        (s) =>
          s.headline.toLowerCase().includes(q) ||
          s.summary.toLowerCase().includes(q) ||
          (s.location_name || "").toLowerCase().includes(q) ||
          s.category.toLowerCase().includes(q) ||
          s.organizations.some((o) => o.toLowerCase().includes(q))
      )
      .slice(0, 6);
    if (matches.length === 0) {
      return `No discovered stories matched "<b>${escapeHtml(argText)}</b>".`;
    }
    return formatStoryListResponse(`🔍 SEARCH RESULTS: "${argText}"`, matches, appUrl);
  }

  // Natural-Language Question Answering over Real Discovered Stories
  return answerNaturalLanguageQuestion(input, stories, appUrl);
}

function formatStoryListResponse(title: string, list: Story[], appUrl: string): string {
  if (list.length === 0) {
    return `<b>${escapeHtml(title)}</b>\n\nNo matching stories found.`;
  }
  const lines = [`<b>${escapeHtml(title)}</b>`];
  for (const s of list) {
    const src = s.timeline.at(-1);
    const srcLink = src
      ? `<a href="${escapeHtml(src.url)}">${escapeHtml(src.source_name)}</a>`
      : "Source";
    lines.push(
      "",
      `• <b>${escapeHtml(s.headline)}</b>`,
      `  ${escapeHtml(s.summary.slice(0, 200))}${s.summary.length > 200 ? "..." : ""}`,
      `  <i>${escapeHtml(s.location_name || "Maldives")} • ${escapeHtml(s.category)} • ${escapeHtml(formatVerificationLabel(s.verification_status))}</i>`,
      `  🔗 ${srcLink} | <a href="${escapeHtml(appUrl)}/feed?story=${encodeURIComponent(s.id)}">Dashboard</a>`
    );
  }
  return lines.join("\n");
}

function formatIncidentListResponse(incidents: Incident[], appUrl: string): string {
  const lines = ["🚨 <b>REPORTED INCIDENTS MONITOR</b>"];
  for (const inc of incidents) {
    const firstLink = inc.source_links[0];
    lines.push(
      "",
      `• <b>${escapeHtml(inc.title)}</b>`,
      `  <i>Location:</i> ${escapeHtml(inc.location_name)} | <i>Type:</i> ${escapeHtml(inc.incident_type.replace(/_/g, " "))}`,
      `  <i>Status:</i> <b>${escapeHtml(formatVerificationLabel(inc.verification_status))}</b>`,
      `  ${escapeHtml(inc.summary.slice(0, 190))}`,
      firstLink
        ? `  🔗 <a href="${escapeHtml(firstLink.url)}">${escapeHtml(firstLink.source_name)}</a> | <a href="${escapeHtml(appUrl)}/incidents">Incident Desk</a>`
        : `  🧭 <a href="${escapeHtml(appUrl)}/incidents">Incident Desk</a>`
    );
  }
  return lines.join("\n");
}

async function answerNaturalLanguageQuestion(
  question: string,
  stories: Story[],
  appUrl: string
): Promise<string> {
  const lower = question.toLowerCase();
  const matchedLocation = matchMaldivesLocation(question);
  const incidents = await db.listIncidents();

  // Filter relevant stories by location, category, scope, or keywords
  let candidates = stories.filter((s) => {
    if (matchedLocation && s.location_id === matchedLocation.id) return true;
    if (matchedLocation && (s.location_name || "").toLowerCase().includes(matchedLocation.name.toLowerCase().split(" ")[0])) {
      return true;
    }
    if (/\b(marine|boat|dhoni|vessel|coast guard|sea)\b/i.test(lower)) {
      return (
        s.headline.toLowerCase().includes("coast guard") ||
        s.headline.toLowerCase().includes("vessel") ||
        s.headline.toLowerCase().includes("dhoni") ||
        incidents.some((i) => i.story_id === s.id && i.incident_type === "marine_incident")
      );
    }
    if (/\b(parliament|majlis|mp|bill|committee|politic)\b/i.test(lower)) {
      return (
        s.category === "Politics" ||
        s.headline.toLowerCase().includes("parliament") ||
        s.headline.toLowerCase().includes("majlis")
      );
    }
    if (/\b(tourism|tourist|resort|guesthouse|arrival)\b/i.test(lower)) {
      return (
        s.category === "Tourism" ||
        s.headline.toLowerCase().includes("tourism") ||
        s.summary.toLowerCase().includes("tourism") ||
        s.summary.toLowerCase().includes("resort")
      );
    }
    if (/\b(international|world|india|china|sri lanka|indian ocean|foreign)\b/i.test(lower)) {
      return s.scope === "international" || s.category === "International Relations" || s.category === "Regional Security";
    }
    if (/\b(incident|fire|accident|weather|alert|power|outage|missing)\b/i.test(lower)) {
      return s.content_kind === "incident" || s.category === "Incidents" || s.category === "Environment";
    }
    return false;
  });

  if (candidates.length === 0) {
    const words = lower
      .replace(/[^\w\s]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length > 3 && !["what", "happening", "there", "been", "have", "show", "latest", "today", "important", "news", "about", "maldives", "reported"].includes(w));
    if (words.length > 0) {
      candidates = stories.filter((s) =>
        words.some(
          (w) =>
            s.headline.toLowerCase().includes(w) ||
            s.summary.toLowerCase().includes(w) ||
            (s.location_name || "").toLowerCase().includes(w)
        )
      );
    }
  }

  const topMatches = (candidates.length > 0 ? candidates : stories.slice(0, 4)).slice(0, 5);

  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (apiKey && topMatches.length > 0) {
    try {
      const contextBlock = topMatches
        .map(
          (s, i) =>
            `[${i + 1}] Headline: ${s.headline}\nSummary: ${s.summary}\nLocation: ${s.location_name}\nVerification: ${s.verification_status}\nSource: ${s.timeline.at(-1)?.source_name} (${s.timeline.at(-1)?.url})`
        )
        .join("\n\n");

      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini",
          temperature: 0.1,
          messages: [
            {
              role: "system",
              content:
                "You are a Maldives newsroom intelligence assistant answering a journalist on Telegram. Answer strictly using the provided discovered stories. State verification status explicitly (never state unverified social reports as established fact). Keep response concise plain text.",
            },
            {
              role: "user",
              content: `Question: ${question}\n\nDiscovered Stories:\n${contextBlock}`,
            },
          ],
        }),
      });
      if (res.ok) {
        const json = (await res.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
        };
        const answer = json.choices?.[0]?.message?.content?.trim();
        if (answer) {
          const sourceFooter = topMatches
            .map((s) => {
              const src = s.timeline.at(-1);
              return src
                ? `• <a href="${escapeHtml(src.url)}">${escapeHtml(src.source_name)}</a> (${escapeHtml(formatVerificationLabel(s.verification_status))})`
                : "";
            })
            .filter(Boolean)
            .join("\n");
          return `🧭 <b>Intelligence Desk Brief</b>\n\n${escapeHtml(answer)}\n\n<b>Sources:</b>\n${sourceFooter}`;
        }
      }
    } catch {
      // Fall back to deterministic answer below
    }
  }

  if (candidates.length === 0) {
    return [
      `🧭 <b>Intelligence Query:</b> "${escapeHtml(question)}"`,
      "",
      "No specific stories matched that exact filter in the current collection window. Here are the top active developments:",
      "",
      formatStoryListResponse("ACTIVE DEVELOPMENTS", topMatches.slice(0, 3), appUrl),
    ].join("\n");
  }

  return formatStoryListResponse(
    `🧭 INTELLIGENCE BRIEF — ${matchedLocation ? matchedLocation.name.toUpperCase() : "MATCHED DEVELOPMENTS"}`,
    topMatches,
    appUrl
  );
}
