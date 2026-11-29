import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db/repository";
import { MALDIVES_LOCATIONS } from "@/lib/maldives-gazetteer";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const originParam = req.nextUrl.searchParams.get("origin");
  const originFilter: "all" | "live" | "demo" =
    originParam === "live" || originParam === "demo" ? originParam : "all";

  const [
    stories,
    articles,
    incidents,
    sources,
    topics,
    savedStories,
    briefings,
    logs,
    preferences,
    subscribers,
    systemStatus,
  ] = await Promise.all([
    db.listStories({ includeDismissed: false, originFilter }),
    db.listArticles({ includeDismissed: false, originFilter }),
    db.listIncidents(originFilter),
    db.listSources(),
    db.listTopics(),
    db.listSavedStories(),
    db.listBriefings(),
    db.listLogs(40),
    db.getNotificationPreferences(),
    db.listSubscribers(),
    db.getSystemStatus(),
  ]);

  return NextResponse.json({
    stories,
    articles,
    incidents,
    sources,
    topics,
    savedStories,
    briefings,
    logs,
    preferences,
    subscribers,
    systemStatus,
    locations: MALDIVES_LOCATIONS,
    serverTime: new Date().toISOString(),
  });
}
