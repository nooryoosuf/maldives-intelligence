import type { Article, Briefing, BriefingItem, Story } from "@/types/intelligence";
import { db } from "@/lib/db/repository";

function toBriefingItem(story: Story, allArticles: Article[]): BriefingItem {
  const storyArticles = allArticles.filter((a) => a.story_id === story.id);
  const sources =
    storyArticles.length > 0
      ? storyArticles.map((a) => ({ name: a.source_name, url: a.url }))
      : story.timeline.map((t) => ({ name: t.source_name, url: t.url }));

  // Deduplicate source URLs
  const uniqueSources: Array<{ name: string; url: string }> = [];
  const seen = new Set<string>();
  for (const s of sources) {
    if (!seen.has(s.url)) {
      seen.add(s.url);
      uniqueSources.push(s);
    }
  }

  return {
    story_id: story.id,
    headline: story.headline,
    summary: story.summary,
    category: story.category,
    location_name: story.location_name,
    verification_status: story.verification_status,
    published_at: story.last_updated_at,
    sources: uniqueSources,
  };
}

export async function generateEditorialBriefing(
  briefingType: "morning" | "evening" | "weekly"
): Promise<Briefing> {
  const stories = await db.listStories({ includeDismissed: false });
  const articles = await db.listArticles({ includeDismissed: false });

  const cutoffHours = briefingType === "weekly" ? 168 : 36;
  const cutoffMs = Date.now() - cutoffHours * 3600_000;
  const recent = stories.filter(
    (s) => new Date(s.last_updated_at).getTime() >= cutoffMs
  );
  const pool = recent.length > 0 ? recent : stories.slice(0, 20);

  const topNational = pool
    .filter((s) => s.scope === "national" && s.content_kind !== "discussion")
    .slice(0, 5)
    .map((s) => toBriefingItem(s, articles));

  const internationalDevs = pool
    .filter((s) => s.scope === "international")
    .slice(0, 4)
    .map((s) => toBriefingItem(s, articles));

  const breakingIncidents = pool
    .filter((s) => s.content_kind === "incident" || s.category === "Incidents" || s.is_breaking)
    .slice(0, 4)
    .map((s) => toBriefingItem(s, articles));

  const developingStories = pool
    .filter((s) => s.is_developing || s.source_count >= 2)
    .slice(0, 4)
    .map((s) => toBriefingItem(s, articles));

  const officialAnnouncements = pool
    .filter(
      (s) =>
        s.verification_status === "officially_confirmed" ||
        s.content_kind === "announcement"
    )
    .slice(0, 4)
    .map((s) => toBriefingItem(s, articles));

  const trendingDiscussions = pool
    .filter(
      (s) => s.content_kind === "discussion" || s.verification_status === "unverified"
    )
    .slice(0, 3)
    .map((s) => toBriefingItem(s, articles));

  const worthFollowing = pool
    .filter(
      (s) =>
        s.category === "Economy" ||
        s.category === "Politics" ||
        s.category === "Tourism" ||
        s.category === "Environment"
    )
    .slice(0, 4)
    .map((s) => toBriefingItem(s, articles));

  const hasLive = pool.some((s) => s.origin === "live");
  const typeLabel =
    briefingType === "morning"
      ? "Morning Intelligence Briefing"
      : briefingType === "evening"
      ? "Evening Desk Wrap"
      : "Weekly Archipelago & Indian Ocean Overview";

  const periodLabel = new Date().toLocaleString("en-US", {
    timeZone: "Indian/Maldives",
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }) + " MVT";

  let executiveSummary = `Compiled ${pool.length} active stories (${
    pool.filter((s) => s.scope === "national").length
  } national, ${
    pool.filter((s) => s.scope === "international").length
  } international; ${
    pool.filter((s) => s.verification_status === "officially_confirmed").length
  } officially confirmed). `;

  if (topNational[0]) {
    executiveSummary += `Leading domestic focus: ${topNational[0].headline}. `;
  }
  if (breakingIncidents[0]) {
    executiveSummary += `Key incident watch: ${breakingIncidents[0].headline}.`;
  }

  let generatedBy: Briefing["generated_by"] = "structured_engine";
  const apiKey = process.env.OPENAI_API_KEY?.trim();

  if (apiKey && pool.length > 0) {
    try {
      const headlinesList = pool
        .slice(0, 12)
        .map(
          (s, idx) =>
            `${idx + 1}. [${s.scope.toUpperCase()} | ${s.category} | ${s.verification_status}] ${s.headline} — ${s.summary}`
        )
        .join("\n");

      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini",
          temperature: 0.2,
          messages: [
            {
              role: "system",
              content:
                "Write a crisp, factual 3-sentence newsroom executive summary for a Maldives journalist based strictly on the provided stories. Never invent details. Mention verification caveats if any item is unverified.",
            },
            {
              role: "user",
              content: headlinesList,
            },
          ],
        }),
      });
      if (res.ok) {
        const json = (await res.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
        };
        const text = json.choices?.[0]?.message?.content?.trim();
        if (text) {
          executiveSummary = text;
          generatedBy = "openai";
        }
      }
    } catch {
      // Keep deterministic summary
    }
  }

  const briefing: Briefing = {
    id: `brief-${briefingType}-${Date.now()}`,
    briefing_type: briefingType,
    title: `Maldives Intelligence — ${typeLabel}`,
    period_label: periodLabel,
    executive_summary: executiveSummary,
    generated_by: generatedBy,
    sections: {
      top_national: topNational,
      international_developments: internationalDevs,
      breaking_incidents: breakingIncidents,
      developing_stories: developingStories,
      official_announcements: officialAnnouncements,
      trending_discussions: trendingDiscussions,
      worth_following: worthFollowing,
    },
    delivered_to_telegram: false,
    created_at: new Date().toISOString(),
    origin: hasLive ? "live" : "demo",
  };

  await db.saveBriefing(briefing);
  await db.addLog({
    stage: "briefing",
    level: "info",
    source_name: null,
    message: `Generated ${typeLabel} covering ${pool.length} stories (${generatedBy}).`,
  });

  return briefing;
}
