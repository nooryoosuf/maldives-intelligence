import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db/repository";

export const dynamic = "force-dynamic";

export async function GET() {
  const topics = await db.listTopics();
  return NextResponse.json({ topics });
}

export async function POST(req: NextRequest) {
  const body = (await req.json()) as {
    action?: "add_keyword";
    topicId?: string;
    term?: string;
    language?: "en" | "dv";
    aliases?: string[];
    name?: string;
    scope?: "national" | "international";
    description?: string;
    priority_boost?: boolean;
    keywords?: Array<{ term: string; language: "en" | "dv"; aliases?: string[] }>;
  };

  if (body.action === "add_keyword") {
    if (!body.topicId || !body.term) {
      return NextResponse.json(
        { error: "topicId and keyword term are required" },
        { status: 400 }
      );
    }
    const keyword = await db.addKeywordToTopic({
      topicId: body.topicId,
      term: body.term,
      language: body.language || "en",
      aliases: body.aliases ?? [],
    });
    return NextResponse.json({ keyword });
  }

  if (!body.name) {
    return NextResponse.json({ error: "Topic name is required" }, { status: 400 });
  }
  const topic = await db.upsertTopic({
    name: body.name,
    scope: body.scope || "national",
    description: body.description || "",
    priority_boost: body.priority_boost ?? false,
    keywords: body.keywords ?? [],
  });
  return NextResponse.json({ topic });
}

export async function PATCH(req: NextRequest) {
  const body = (await req.json()) as { id?: string; enabled?: boolean };
  if (!body.id || typeof body.enabled !== "boolean") {
    return NextResponse.json({ error: "id and enabled boolean required" }, { status: 400 });
  }
  await db.toggleTopic(body.id, body.enabled);
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: NextRequest) {
  const id = req.nextUrl.searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Missing topic id" }, { status: 400 });
  }
  await db.deleteTopic(id);
  return NextResponse.json({ ok: true });
}
