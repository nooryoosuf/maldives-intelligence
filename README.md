# Maldives Intelligence

Private news discovery & intelligence platform for a journalist covering the Maldives.
Next.js + TypeScript + Tailwind, Supabase (Postgres/Auth), Cloudflare Worker cron, Telegram Bot API, optional OpenAI.

## Quick start

```bash
npm install
cp .env.example .env.local     # fill in keys you have; everything is optional to start
npm run dev
```

With no keys the app runs on a local JSON store (`.data/`), real RSS collection, and a deterministic
(non-LLM) analyzer. Seeded items are labelled **Demo Seed**; purge them in Settings.

> On Windows machines where Node can't verify HTTPS certificates (`UNABLE_TO_VERIFY_LEAF_SIGNATURE`),
> run with `NODE_OPTIONS=--use-system-ca`.

## Going live
1. **Supabase**: run `supabase/migrations/0001_maldives_intelligence.sql`, then set the three `SUPABASE_*` vars.
2. **Telegram**: create a bot with @BotFather, set `TELEGRAM_BOT_TOKEN` (+ `TELEGRAM_WEBHOOK_SECRET`), deploy the app over HTTPS, then use Settings → Register Webhook. Send `/start` to the bot.
3. **OpenAI** (optional): `OPENAI_API_KEY` enables real summaries and Dhivehi translation.
4. **Cron**: `workers/collector` is a Cloudflare Worker that calls `/api/cron/collect` (set `APP_URL`, `CRON_SECRET`). Not yet deployed/validated.

## Known limitations
- Edition MV and Mihaaru have no reachable feed URL found; disabled until a correct one is added.
- Reddit rate-limits unauthenticated requests (429); use Reddit API credentials.
- Without OpenAI, romanized Dhivehi (e.g. sun.mv) is not translated, and classification is keyword-based.
- Location matching is a gazetteer heuristic; unmatched items are not shown on the map.
- The Supabase path is untested against a live project.
