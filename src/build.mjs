// Builds the 7 static pages from src/content.json. No dependencies: `node src/build.mjs`.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { render } from "./render.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const content = JSON.parse(readFileSync(join(root, "src/content.json"), "utf8"));
const posthogKey = process.env.POSTHOG_KEY || "";
const out = render(content, { posthogKey, posthogHost: process.env.POSTHOG_HOST });
for (const [name, html] of Object.entries(out)) writeFileSync(join(root, name), html);
console.log(`Built ${Object.keys(out).length} pages${posthogKey ? " with PostHog" : " (no POSTHOG_KEY: analytics off)"}.`);
