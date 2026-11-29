import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db/repository";
import { dispatchStoryAlertToTelegram } from "@/lib/telegram/bot-service";

export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const bundle = await db.getStoryWithArticles(id);
  if (!bundle) {
    return NextResponse.json({ error: "Story not found" }, { status: 404 });
  }
  return NextResponse.json(bundle);
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const body = (await req.json()) as {
    action?: "dismiss" | "restore" | "notify_telegram" | "dismiss_article";
    articleId?: string;
  };

  if (body.action === "dismiss") {
    await db.dismissItem({ storyId: id, dismissed: true });
    return NextResponse.json({ ok: true });
  }
  if (body.action === "restore") {
    await db.dismissItem({ storyId: id, dismissed: false });
    return NextResponse.json({ ok: true });
  }
  if (body.action === "dismiss_article" && body.articleId) {
    await db.dismissItem({ articleId: body.articleId, dismissed: true });
    return NextResponse.json({ ok: true });
  }
  if (body.action === "notify_telegram") {
    const bundle = await db.getStoryWithArticles(id);
    if (!bundle) {
      return NextResponse.json({ error: "Story not found" }, { status: 404 });
    }
    const result = await dispatchStoryAlertToTelegram(
      bundle.story,
      bundle.articles.at(-1)
    );
    return NextResponse.json({ ok: true, result });
  }

  return NextResponse.json({ error: "Unsupported action" }, { status: 400 });
}
