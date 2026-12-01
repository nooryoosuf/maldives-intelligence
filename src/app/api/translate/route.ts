import { NextRequest, NextResponse } from "next/server";
import { translateTextToDhivehi } from "@/lib/i18n/news-translator";
import { db } from "@/lib/db/repository";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => ({}))) as {
      limit?: number;
    };
    const maxStories = Math.min(40, body.limit ?? 24);
    const stories = await db.listStories({ includeDismissed: false });

    const missing = stories
      .filter((s) => !s.headline_dv || !s.summary_dv)
      .slice(0, maxStories);

    // Translate in small parallel batches of 5 for fast response
    let translatedCount = 0;
    const batchSize = 5;
    for (let i = 0; i < missing.length; i += batchSize) {
      const batch = missing.slice(i, i + batchSize);
      await Promise.all(
        batch.map(async (s) => {
          const [headlineDv, summaryDv] = await Promise.all([
            translateTextToDhivehi(s.headline),
            translateTextToDhivehi(s.summary.slice(0, 300)),
          ]);
          if (headlineDv) {
            await db.updateStoryPatch(s.id, {
              headline_dv: headlineDv,
              summary_dv: summaryDv || headlineDv,
            });
            translatedCount += 1;
          }
        })
      );
    }

    return NextResponse.json({
      ok: true,
      translatedCount,
      totalStories: stories.length,
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Translation error" },
      { status: 500 }
    );
  }
}
