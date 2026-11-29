import { createHash, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { runCollectionPipeline } from "@/lib/collector/pipeline";
import { generateEditorialBriefing } from "@/lib/ai/briefing-generator";
import {
  formatBriefingForTelegram,
  sendTelegramHtmlMessage,
} from "@/lib/telegram/bot-service";
import { db } from "@/lib/db/repository";

export const dynamic = "force-dynamic";

function verifyCronSecret(req: NextRequest): boolean {
  const configured = process.env.CRON_SECRET?.trim();
  if (!configured) return false;
  const authHeader = req.headers.get("authorization") || "";
  const candidate = authHeader.replace(/^Bearer\s+/i, "").trim();
  if (!candidate) return false;
  const digestA = createHash("sha256").update(candidate).digest();
  const digestB = createHash("sha256").update(configured).digest();
  return timingSafeEqual(digestA, digestB);
}

export async function POST(req: NextRequest) {
  if (!verifyCronSecret(req)) {
    return NextResponse.json({ error: "Unauthorized cron trigger" }, { status: 401 });
  }

  const body = (await req.json().catch(() => ({}))) as {
    job?: "collect" | "morning_briefing" | "evening_briefing" | "weekly_briefing";
  };
  const job = body.job || "collect";

  if (job === "collect") {
    const summary = await runCollectionPipeline({ maxItemsPerSource: 8 });
    return NextResponse.json({ ok: true, job, summary });
  }

  const briefingKind =
    job === "weekly_briefing"
      ? "weekly"
      : job === "evening_briefing"
      ? "evening"
      : "morning";

  const briefing = await generateEditorialBriefing(briefingKind);
  if (process.env.TELEGRAM_BOT_TOKEN?.trim()) {
    const subscribers = await db.listSubscribers();
    const chatIds = new Set(
      subscribers.filter((s) => s.is_active).map((s) => s.chat_id)
    );
    const defaultChat = process.env.TELEGRAM_DEFAULT_CHAT_ID?.trim();
    if (defaultChat) chatIds.add(defaultChat);
    const html = formatBriefingForTelegram(briefing);
    for (const cid of chatIds) {
      const r = await sendTelegramHtmlMessage(cid, html);
      if (r.ok) briefing.delivered_to_telegram = true;
    }
    await db.saveBriefing(briefing);
  }

  return NextResponse.json({ ok: true, job, briefingId: briefing.id });
}
