import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db/repository";
import { verifyTelegramBotConnection } from "@/lib/telegram/bot-service";

export const dynamic = "force-dynamic";

export async function GET() {
  const [status, tgLive, logs] = await Promise.all([
    db.getSystemStatus(),
    verifyTelegramBotConnection(),
    db.listLogs(50),
  ]);

  if (tgLive.connected) {
    status.telegram.connected = true;
    status.telegram.bot_username = tgLive.username;
    status.telegram.detail = `Connected to @${tgLive.username} via official Telegram Bot API`;
  } else if (status.telegram.token_configured && tgLive.error) {
    status.telegram.connected = false;
    status.telegram.detail = `Token verification error: ${tgLive.error}`;
  }

  return NextResponse.json({ status, logs });
}

export async function POST(req: NextRequest) {
  const body = (await req.json()) as { action?: "clear_demo" };
  if (body.action === "clear_demo") {
    const result = await db.clearDemoData();
    await db.addLog({
      stage: "system",
      level: "info",
      source_name: null,
      message: `Cleared baseline DEMO records (${result.removedStories} demo stories removed). Showing strictly live-collected items.`,
    });
    return NextResponse.json({ ok: true, result });
  }
  return NextResponse.json({ error: "Unknown system action" }, { status: 400 });
}
