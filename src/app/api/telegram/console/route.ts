import { NextRequest, NextResponse } from "next/server";
import {
  handleTelegramBotInput,
  sendTelegramHtmlMessage,
  verifyTelegramBotConnection,
} from "@/lib/telegram/bot-service";
import { db } from "@/lib/db/repository";
import type { NotificationPreferences } from "@/types/intelligence";

export const dynamic = "force-dynamic";

export async function GET() {
  const [botInfo, preferences, subscribers] = await Promise.all([
    verifyTelegramBotConnection(),
    db.getNotificationPreferences(),
    db.listSubscribers(),
  ]);
  return NextResponse.json({ botInfo, preferences, subscribers });
}

export async function POST(req: NextRequest) {
  const body = (await req.json()) as {
    action: "simulate" | "save_preferences" | "register_webhook" | "send_test";
    text?: string;
    preferences?: Partial<NotificationPreferences>;
    webhookUrl?: string;
    chatId?: string;
  };

  if (body.action === "simulate") {
    const replyHtml = await handleTelegramBotInput({
      text: body.text || "/help",
    });
    return NextResponse.json({ ok: true, replyHtml });
  }

  if (body.action === "save_preferences" && body.preferences) {
    const saved = await db.saveNotificationPreferences(body.preferences);
    return NextResponse.json({ ok: true, preferences: saved });
  }

  if (body.action === "send_test") {
    const targetChat =
      body.chatId?.trim() || process.env.TELEGRAM_DEFAULT_CHAT_ID?.trim() || "";
    if (!targetChat) {
      return NextResponse.json(
        { ok: false, error: "Provide a Telegram chat_id or configure TELEGRAM_DEFAULT_CHAT_ID" },
        { status: 400 }
      );
    }
    const html = await handleTelegramBotInput({ text: "/today", chatId: targetChat });
    const res = await sendTelegramHtmlMessage(targetChat, html);
    return NextResponse.json(res, { status: res.ok ? 200 : 400 });
  }

  if (body.action === "register_webhook") {
    const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
    if (!token) {
      return NextResponse.json(
        { ok: false, error: "TELEGRAM_BOT_TOKEN is not configured" },
        { status: 400 }
      );
    }
    const base = (body.webhookUrl || process.env.NEXT_PUBLIC_APP_URL || "").replace(
      /\/$/,
      ""
    );
    if (!base.startsWith("https://")) {
      return NextResponse.json(
        {
          ok: false,
          error: "Telegram requires an HTTPS public URL to register a webhook",
        },
        { status: 400 }
      );
    }
    const secret = process.env.TELEGRAM_WEBHOOK_SECRET?.trim();
    const res = await fetch(`https://api.telegram.org/bot${token}/setWebhook`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        url: `${base}/api/telegram/webhook`,
        secret_token: secret || undefined,
      }),
    });
    const data = (await res.json()) as { ok: boolean; description?: string };
    return NextResponse.json(data, { status: data.ok ? 200 : 400 });
  }

  return NextResponse.json({ error: "Unsupported action" }, { status: 400 });
}
