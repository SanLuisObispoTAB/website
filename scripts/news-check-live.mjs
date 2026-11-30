#!/usr/bin/env node
// Wait for a newsletter to appear on the live Tiger News page (#274).
//
//   npm run news-check-live -- "SLOHS Newsletter, 11.29.26"
//
// Polls https://slotab.org/news every 30 s for up to 8 minutes. Exit 0 once
// the title is on the page, 1 if it never shows up.
//
// Why a script: the weekly import task runs unattended, and a shell polling
// loop (for … sleep … curl) is a compound command that stops at a permission
// prompt nobody is there to answer — which is how the Nov 16 and Nov 23 runs
// stalled (#271). One fixed command can be allow-listed exactly.

const URL = "https://slotab.org/news";
const INTERVAL_MS = 30_000;
const LIMIT_MS = 8 * 60_000;

const title = process.argv.slice(2).join(" ").trim();
if (!title) {
  console.error('usage: npm run news-check-live -- "SLOHS Newsletter, M.D.YY"');
  process.exit(1);
}

const started = Date.now();
for (;;) {
  try {
    const res = await fetch(URL, { cache: "no-store" });
    if (res.ok && (await res.text()).includes(title)) {
      console.log(`live: "${title}" is on ${URL} after ${Math.round((Date.now() - started) / 1000)}s`);
      process.exit(0);
    }
  } catch (err) {
    console.log(`fetch failed (${err.message}), retrying`);
  }
  if (Date.now() - started + INTERVAL_MS > LIMIT_MS) break;
  await new Promise((r) => setTimeout(r, INTERVAL_MS));
}
console.error(`not live: "${title}" did not appear on ${URL} within 8 minutes`);
process.exit(1);
