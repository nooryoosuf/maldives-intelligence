import { defineConfig, triggers } from "cf/config";
import * as entrypoint from "./src/index.ts" with { type: "cf-worker" };

export default defineConfig({
  worker: {
    name: "maldives-intel-collector",
    compatibilityDate: "2026-11-29",
    entrypoint,
    triggers: [
      triggers.scheduled({ schedule: "*/15 * * * *" }), // collect
      triggers.scheduled({ schedule: "0 2 * * *" }), // morning briefing 07:00 MVT
      triggers.scheduled({ schedule: "0 14 * * *" }), // evening briefing 19:00 MVT
      triggers.scheduled({ schedule: "0 3 * * 0" }), // weekly overview
    ],
  },
});
