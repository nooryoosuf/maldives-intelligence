import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db/repository";
import { generateEditorialBriefing } from "@/lib/ai/briefing-generator";
import {
  formatBriefingForTelegram,
  sendTelegramHtmlMessage,
} from "@/lib/telegram/bot-service";

export const dynamic = "force-dynamic";

export async function GET() {
  const briefings = await db.listBriefings();
  return NextResponse.json({ briefings });
}

export async function POST(req: NextRequest) {
  const body = (await req.json()) as {
    action?: "generate" | "send_telegram";
    briefingType?: "morning" | "evening" | "weekly";
    briefingId?: string;
    deliverToTelegram?: boolean;
  };

  if (body.action === "send_telegram" && body.briefingId) {
    const all = await db.listBriefings();
    const target = all.find((b) => b.id === body.briefingId);
    if (!target) {
      return NextResponse.json({ error: "Briefing not found" }, { status: 404 });
    }
    const subscribers = await db.listSubscribers();
    const chatIds = new Set(
      subscribers.filter((s) => s.is_active).map((s) => s.chat_id)
    );
    const defaultChat = process.env.TELEGRAM_DEFAULT_CHAT_ID?.trim();
    if (defaultChat) chatIds.add(defaultChat);

    if (chatIds.size === 0 || !process.env.TELEGRAM_BOT_TOKEN?.trim()) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "Configure TELEGRAM_BOT_TOKEN and TELEGRAM_DEFAULT_CHAT_ID (or send /start to your bot) to deliver briefings via Telegram.",
        },
        { status: 400 }
      );
    }

    const html = formatBriefingForTelegram(target);
    let sent = 0;
    for (const cid of chatIds) {
      const r = await sendTelegramHtmlMessage(cid, html);
      if (r.ok) sent += 1;
    }
    if (sent > 0) {
      target.delivered_to_telegram = true;
      await db.saveBriefing(target);
    }
    return NextResponse.json({ ok: sent > 0, sent });
  }

  const kind = body.briefingType || "morning";
  const briefing = await generateEditorialBriefing(kind);

  if (body.deliverToTelegram && process.env.TELEGRAM_BOT_TOKEN?.trim()) {
    const defaultChat = process.env.TELEGRAM_DEFAULT_CHAT_ID?.trim();
    const subscribers = await db.listSubscribers();
    const chatIds = new Set(
      subscribers.filter((s) => s.is_active).map((s) => s.chat_id)
    );
    if (defaultChat) chatIds.add(defaultChat);
    const html = formatBriefingForTelegram(briefing);
    for (const cid of chatIds) {
      const r = await sendTelegramHtmlMessage(cid, html);
      if (r.ok) briefing.delivered_to_telegram = true;
    }
    await db.saveBriefing(briefing);
  }

  return NextResponse.json({ briefing });
}
