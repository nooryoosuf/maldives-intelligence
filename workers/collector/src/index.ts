/**
 * Cloudflare Worker: scheduled triggers for Maldives Intelligence.
 * Calls the Next.js app's authenticated /api/cron/collect endpoint.
 * Secrets (set via `wrangler secret put` / cf secrets, never in config):
 *   APP_URL      - public base URL of the deployed dashboard
 *   CRON_SECRET  - must match CRON_SECRET in the app
 */
interface WorkerEnv {
  APP_URL: string;
  CRON_SECRET: string;
}

type Job = "collect" | "morning_briefing" | "evening_briefing" | "weekly_briefing";

function jobForCron(cron: string): Job {
  switch (cron) {
    case "0 2 * * *": // 07:00 MVT
      return "morning_briefing";
    case "0 14 * * *": // 19:00 MVT
      return "evening_briefing";
    case "0 3 * * 0": // Sunday 08:00 MVT
      return "weekly_briefing";
    default:
      return "collect";
  }
}

async function callApp(env: WorkerEnv, job: Job, attempts = 3): Promise<void> {
  let lastError = "";
  for (let i = 0; i < attempts; i++) {
    try {
      const res = await fetch(`${env.APP_URL.replace(/\/$/, "")}/api/cron/collect`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${env.CRON_SECRET}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ job }),
      });
      if (res.ok) {
        console.log(JSON.stringify({ message: "cron ok", job, status: res.status }));
        return;
      }
      lastError = `HTTP ${res.status}`;
    } catch (e) {
      lastError = e instanceof Error ? e.message : String(e);
    }
    await new Promise((r) => setTimeout(r, 1000 * 2 ** i));
  }
  console.error(JSON.stringify({ message: "cron failed", job, error: lastError }));
}

export default {
  async scheduled(controller, env, ctx): Promise<void> {
    ctx.waitUntil(callApp(env, jobForCron(controller.cron)));
  },
} satisfies ExportedHandler<WorkerEnv>;
