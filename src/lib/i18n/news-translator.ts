/**
 * News translation helper (English -> Dhivehi Thaana).
 * Uses OpenAI when OPENAI_API_KEY is configured, otherwise falls back to
 * Google Translate's public endpoint which natively supports Dhivehi (dv).
 */

const translationCache = new Map<string, string>();
const THAANA_RE = /[\u0780-\u07BF]/;

export async function translateTextToDhivehi(text: string): Promise<string> {
  const clean = text.trim();
  if (!clean) return "";
  if (THAANA_RE.test(clean)) return clean;

  const cached = translationCache.get(clean);
  if (cached) return cached;

  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (apiKey) {
    try {
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        signal: AbortSignal.timeout(10000),
        body: JSON.stringify({
          model: process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini",
          temperature: 0.1,
          messages: [
            {
              role: "system",
              content:
                "Translate the following news text accurately into natural Dhivehi (Thaana script). Return ONLY the Dhivehi translation, no explanations.",
            },
            { role: "user", content: clean.slice(0, 600) },
          ],
        }),
      });
      if (res.ok) {
        const json = (await res.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
        };
        const out = json.choices?.[0]?.message?.content?.trim();
        if (out) {
          translationCache.set(clean, out);
          return out;
        }
      }
    } catch {
      // Fall through to public translator
    }
  }

  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=dv&dt=t&q=${encodeURIComponent(
      clean.slice(0, 500)
    )}`;
    const res = await fetch(url, {
      headers: { "User-Agent": "MaldivesIntelligenceNewsroom/1.0" },
      signal: AbortSignal.timeout(8000),
    });
    if (res.ok) {
      const data = (await res.json()) as Array<Array<[string]>>;
      if (Array.isArray(data?.[0])) {
        const translated = data[0]
          .map((seg) => (Array.isArray(seg) ? seg[0] : ""))
          .join("")
          .trim();
        if (translated) {
          translationCache.set(clean, translated);
          return translated;
        }
      }
    }
  } catch {
    // Keep original if offline
  }

  return clean;
}
