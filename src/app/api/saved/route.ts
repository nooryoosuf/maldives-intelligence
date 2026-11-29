import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db/repository";

export const dynamic = "force-dynamic";

export async function GET() {
  const savedStories = await db.listSavedStories();
  return NextResponse.json({ savedStories });
}

export async function POST(req: NextRequest) {
  const body = (await req.json()) as {
    action: "toggle" | "note" | "meta";
    storyId: string;
    collectionName?: string;
    tags?: string[];
    content?: string;
    authorLabel?: string;
  };

  if (!body.storyId) {
    return NextResponse.json({ error: "storyId is required" }, { status: 400 });
  }

  if (body.action === "toggle") {
    const res = await db.toggleSaveStory({
      storyId: body.storyId,
      collectionName: body.collectionName,
      tags: body.tags,
    });
    return NextResponse.json(res);
  }

  if (body.action === "meta") {
    const updated = await db.updateSavedStoryMeta({
      storyId: body.storyId,
      collectionName: body.collectionName,
      tags: body.tags,
    });
    return NextResponse.json({ savedStory: updated });
  }

  if (body.action === "note" && body.content?.trim()) {
    const note = await db.addResearchNote({
      storyId: body.storyId,
      content: body.content,
      authorLabel: body.authorLabel,
    });
    return NextResponse.json({ note });
  }

  return NextResponse.json({ error: "Invalid action" }, { status: 400 });
}
