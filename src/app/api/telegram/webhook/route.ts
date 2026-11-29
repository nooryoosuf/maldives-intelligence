import { timingSafeEqual, createHash } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  handleTelegramBotInput,
  sendTelegramHtmlMessage,
} from "@/lib/telegram/bot-service";
import { db } from "@/lib/db/repository";

export const dynamic = "force-dynamic";

function constantTimeEquals(a: string, b: string): boolean {
  const hashA = createHash("sha256").update(a).digest();
  const hashB = createHash("sha256").update(b).digest();
  return timingSafeEqual(hashA, hashB);
}

export async function POST(req: NextRequest) {
  const configuredSecret = process.env.TELEGRAM_WEBHOOK_SECRET?.trim();
  if (configuredSecret) {
    const incomingSecret =
      req.headers.get("x-telegram-bot-api-secret-token") || "";
    if (!incomingSecret || !constantTimeEquals(incomingSecret, configuredSecret)) {
      return NextResponse.json({ error: "Unauthorized webhook" }, { status: 401 });
    }
  }

  const update = (await req.json().catch(() => null)) as {
    message?: {
      chat?: { id: number | string };
      from?: { username?: string; first_name?: string };
      text?: string;
    };
  } | null;

  const message = update?.message;
  if (!message?.text || !message.chat?.id) {
    return NextResponse.json({ ok: true });
  }

  const chatId = String(message.chat.id);
  const replyHtml = await handleTelegramBotInput({
    text: message.text,
    chatId,
    username: message.from?.username ?? null,
    firstName: message.from?.first_name ?? null,
  });

  const sent = await sendTelegramHtmlMessage(chatId, replyHtml);
  await db.addLog({
    stage: "telegram",
    level: sent.ok ? "info" : "warn",
    source_name: null,
    message: `Processed Telegram webhook input "${message.text.slice(0, 50)}" from chat ${chatId}.`,
  });

  return NextResponse.json({ ok: true });
}
