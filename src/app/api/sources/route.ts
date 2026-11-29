import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db/repository";
import type { Source } from "@/types/intelligence";

export const dynamic = "force-dynamic";

export async function GET() {
  const sources = await db.listSources();
  return NextResponse.json({ sources });
}

export async function POST(req: NextRequest) {
  const body = (await req.json()) as Partial<Source> & { name?: string; url?: string };
  if (!body.name || !body.url) {
    return NextResponse.json(
      { error: "Source name and website URL are required" },
      { status: 400 }
    );
  }
  const source = await db.upsertSource({
    ...body,
    name: body.name,
    url: body.url,
  });
  await db.addLog({
    stage: "system",
    level: "info",
    source_name: source.name,
    message: `Configured source "${source.name}" (${source.display_kind}, every ${source.fetch_interval_minutes}m).`,
  });
  return NextResponse.json({ source });
}

export async function PATCH(req: NextRequest) {
  const body = (await req.json()) as { id?: string } & Partial<Source>;
  if (!body.id) {
    return NextResponse.json({ error: "Missing source id" }, { status: 400 });
  }
  const { id, ...patch } = body;
  const updated = await db.updateSourcePatch(id, patch);
  return NextResponse.json({ source: updated });
}

export async function DELETE(req: NextRequest) {
  const id = req.nextUrl.searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Missing source id" }, { status: 400 });
  }
  const deleted = await db.deleteSource(id);
  return NextResponse.json({ deleted });
}
