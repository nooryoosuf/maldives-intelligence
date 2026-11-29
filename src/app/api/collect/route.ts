import { NextRequest, NextResponse } from "next/server";
import { runCollectionPipeline } from "@/lib/collector/pipeline";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => ({}))) as {
      sourceId?: string;
      maxItemsPerSource?: number;
    };
    const summary = await runCollectionPipeline({
      sourceId: body.sourceId,
      maxItemsPerSource: body.maxItemsPerSource ?? 6,
    });
    return NextResponse.json({ ok: true, summary });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : "Collection pipeline failed",
      },
      { status: 500 }
    );
  }
}
