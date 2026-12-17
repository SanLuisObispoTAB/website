#!/usr/bin/env node
// Publish the links ticked in a Monday "Tiger News sources" review issue
// (decision #299). Run by `.github/workflows/news-sources-apply.yml` when
// that issue is closed as completed; the workflow has already checked that
// the issue came from the gather workflow and that whoever closed it can
// write to the repo.
//
//   node scripts/apply-news-sources.mjs --event "$GITHUB_EVENT_PATH" [--summary out.md]
//   node scripts/apply-news-sources.mjs --body issue.md [--dry-run]     (local test)
//
// The candidates travel in the issue body as base64 JSON, written there by
// `gather-news-sources.mjs`. A ticked line `- [x] … <!-- c:N -->` selects
// candidate N. Every selected item is checked again with the same rules as
// `npm run check-data` (allowed sites, no article text, known teams), so an
// edited issue body cannot put anything on the site those rules would refuse.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { headlineKey, itemProblems } from "./news-sources-lib.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DATA = path.join(ROOT, "src/app/data/news-sources.json");
const TEAMS = path.join(ROOT, "src/app/data/teams.json");

const args = process.argv.slice(2);
const opt = (name) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : undefined;
};
const dryRun = args.includes("--dry-run");
const summaryOut = opt("summary");

let body;
if (opt("event")) body = JSON.parse(fs.readFileSync(opt("event"), "utf8")).issue?.body ?? "";
else if (opt("body")) body = fs.readFileSync(opt("body"), "utf8");
else {
  console.error("usage: apply-news-sources.mjs --event <github-event.json> | --body <issue.md>");
  process.exit(1);
}

const blob = body.match(/<!-- candidates:([A-Za-z0-9+/=]+) -->/)?.[1];
if (!blob) {
  console.error("No candidate list in the issue body; was it written by gather-news-sources.mjs?");
  process.exit(1);
}
const candidates = JSON.parse(Buffer.from(blob, "base64").toString("utf8"));
if (!Array.isArray(candidates)) {
  console.error("The candidate list is not an array.");
  process.exit(1);
}

const ticked = [
  ...new Set(
    [...body.matchAll(/^\s*[-*] \[[xX]\] .*<!-- c:(\d+) -->\s*$/gm)].map((m) => Number(m[1])),
  ),
];

const teamSlugs = new Set(JSON.parse(fs.readFileSync(TEAMS, "utf8")).teams.map((t) => t.slug));
const doc = JSON.parse(fs.readFileSync(DATA, "utf8"));
const urls = new Set(doc.items.map((i) => i.url));
const heads = new Set(doc.items.map((i) => headlineKey(i.headline)));

const added = [];
const skipped = [];
for (const n of ticked) {
  const c = candidates[n];
  if (!c) {
    skipped.push(`#${n}: no such candidate`);
    continue;
  }
  // Only the fields a link has, whatever else the blob carries.
  const item = {
    date: c.date,
    kind: "link",
    outlet: String(c.outlet ?? ""),
    headline: String(c.headline ?? ""),
    url: String(c.url ?? ""),
    teams: Array.isArray(c.teams) ? c.teams.map(String) : [],
    media: c.media === "video" ? "video" : "article",
  };
  const problems = itemProblems(item, teamSlugs);
  if (problems.length) {
    skipped.push(`${item.headline || `#${n}`}: ${problems.join("; ")}`);
    continue;
  }
  if (urls.has(item.url) || heads.has(headlineKey(item.headline))) {
    skipped.push(`${item.headline}: already on the site`);
    continue;
  }
  urls.add(item.url);
  heads.add(headlineKey(item.headline));
  doc.items.push(item);
  added.push(item);
}

doc.items.sort((a, b) => b.date.localeCompare(a.date));
if (!dryRun && added.length) fs.writeFileSync(DATA, JSON.stringify(doc, null, 2) + "\n");

const lines = [];
if (ticked.length === 0) lines.push("Nothing was ticked, so nothing was added.");
if (added.length) {
  lines.push(`Added ${added.length} link${added.length === 1 ? "" : "s"} to Tiger News:`, "");
  for (const a of added) lines.push(`- **${a.outlet}** · ${a.date} · ${a.headline}`);
}
if (skipped.length) {
  lines.push("", `Skipped ${skipped.length}:`, "");
  for (const s of skipped) lines.push(`- ${s}`);
}
const summary = lines.join("\n");
if (summaryOut) fs.writeFileSync(summaryOut, summary + "\n");
console.log(summary);
console.error(`apply-news-sources: ${added.length} added, ${skipped.length} skipped${dryRun ? " (dry run)" : ""}`);
