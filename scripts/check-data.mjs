#!/usr/bin/env node
// Data check for the JSON that drives the site (#284, architecture review
// Phase 1). Runs in CI on every pull request and every push to main, and
// locally with `npm run check-data`.
//
// The site's content is JSON in git, edited three ways: by hand, by the board
// in Decap CMS (/admin), and by scheduled jobs (the events scraper, the Tiger
// News import, the donor-wall Accept button). None of those paths ran any
// check before this script, and `next build` only catches a JSON problem if it
// happens to break a type. Each check below is a mistake that has shipped, or
// a rule in CLAUDE.md that was only enforced by someone remembering it.
//
//   1. Every data file parses.
//   2. Every image or PDF path a data file names exists under public/. A
//      rename that misses one reference (e.g. the #284 merch PNG -> WebP move)
//      fails here instead of rendering a broken image.
//   3. Every team marked hasPage in teams.json has its data file and route,
//      and each team file's slug matches its filename (decision #74).
//   4. No donor wall lists the same name twice. "Sofia & Nathaniel" sat on
//      /membership twice from 2026-08-28 until #284.
//   5. Team action slots hold action shots: no posed "-team-" portrait, and
//      no "-candid-" or "-staff-" shot, in heroPhoto or gallery, and
//      heroPhoto is never the teamPhoto (#108, #297).
//   6. "Also in the News" (news-sources.json, #299): every link goes to an
//      allowed site over https, carries no copied article text, and names
//      only real team slugs. The Monday publish step runs this same check
//      before it pushes, and the board can also edit the file at /admin.
//   7. The candid catalog (candids.json, #297) holds only candid and staff
//      photos, each tagged with real team slugs and carrying a `cleared`
//      record of who approved it. Candids show minors; an entry nobody
//      cleared is the one mistake this file must never ship.
//
// Exit code 1 with a list of problems if anything fails; 0 otherwise.

import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join, basename } from "node:path";
import { hostAllowed, itemProblems } from "./news-sources-lib.mjs";
import { photoKind, isActionKind } from "./lib/photo-kinds.mjs";

const DATA = "src/app/data";
const problems = [];
const fail = (file, msg) => problems.push(`${file}: ${msg}`);

// --- 1. every data file parses ----------------------------------------------
function jsonFiles(dir, acc = []) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) jsonFiles(p, acc);
    else if (e.name.endsWith(".json")) acc.push(p);
  }
  return acc;
}

const data = new Map();
for (const file of jsonFiles(DATA)) {
  try {
    data.set(file, JSON.parse(readFileSync(file, "utf8")));
  } catch (err) {
    fail(file, `does not parse as JSON (${err.message})`);
  }
}

// --- 2. every referenced asset exists ---------------------------------------
const ASSET = /^\/[^\s?#]+\.(jpe?g|png|webp|avif|gif|svg|pdf)$/i;
let assetRefs = 0;
function checkAssets(value, file) {
  if (typeof value === "string") {
    if (ASSET.test(value)) {
      assetRefs++;
      if (!existsSync(join("public", value))) fail(file, `names ${value}, which is not in public/`);
    }
  } else if (value && typeof value === "object") {
    for (const v of Object.values(value)) checkAssets(v, file);
  }
}
for (const [file, json] of data) checkAssets(json, file);

// --- 3. team pages are wired up ---------------------------------------------
const teamsIndex = data.get(join(DATA, "teams.json"));
for (const t of teamsIndex?.teams ?? []) {
  if (!t.hasPage) continue;
  if (!data.has(join(DATA, "teams", `${t.slug}.json`)))
    fail(join(DATA, "teams.json"), `${t.slug} has hasPage: true but no ${DATA}/teams/${t.slug}.json`);
  if (!existsSync(join("src/app/teams", t.slug, "page.tsx")))
    fail(join(DATA, "teams.json"), `${t.slug} has hasPage: true but no src/app/teams/${t.slug}/page.tsx`);
}

// --- 5. (same loop) action slots hold action shots ---------------------------
const photoPath = (g) => (typeof g === "string" ? g : g?.photo);
for (const [file, team] of data) {
  if (!file.startsWith(join(DATA, "teams") + "/")) continue;
  const slug = basename(file, ".json");
  if (team.slug !== slug) fail(file, `slug is "${team.slug}" but the file is ${slug}.json`);

  const actionSlots = [
    ["heroPhoto", team.heroPhoto],
    ...(team.gallery ?? []).map((g, i) => [`gallery[${i}]`, photoPath(g)]),
  ].filter(([, p]) => p);
  for (const [slot, p] of actionSlots)
    if (!isActionKind(p))
      fail(
        file,
        `${slot} is a ${photoKind(p)} shot (${basename(p)}); action slots take action shots only (#108)` +
          (photoKind(p) === "portrait" ? "" : ". Candids and staff shots go in candids.json (#297)"),
      );

  const portraits = [team.teamPhoto, ...(team.teamPhotos ?? []).map(photoPath)].filter(Boolean);
  if (team.heroPhoto && portraits.includes(team.heroPhoto))
    fail(file, `heroPhoto and a team photo are the same file (${team.heroPhoto}), so the page shows it twice (#108)`);
}

// --- 7. the candid catalog --------------------------------------------------
{
  const an = (k) => (/^[aeiou]/.test(k) ? `an ${k}` : `a ${k}`);
  const file = join(DATA, "candids.json");
  const slugs = new Set((teamsIndex?.teams ?? []).map((t) => t.slug));
  const seen = new Set();
  for (const [i, c] of (data.get(file)?.photos ?? []).entries()) {
    const at = `photos[${i}]`;
    const kind = c.photo ? photoKind(c.photo) : null;
    if (kind !== "candid" && kind !== "staff")
      fail(file, `${at} (${c.photo}) is ${kind ? an(kind) : "a missing"} photo; only -candid- and -staff- files go here (#297)`);
    if (seen.has(c.photo)) fail(file, `${at} lists ${c.photo} twice`);
    seen.add(c.photo);
    for (const slug of c.teams ?? [])
      if (!slugs.has(slug)) fail(file, `${at} is tagged "${slug}", which is not a slug in teams.json`);
    if (!String(c.cleared ?? "").trim())
      fail(file, `${at} (${c.photo}) has no "cleared" record: say who approved it and when (docs/candid-photo-drive.md)`);
    if (kind === "candid" && !(c.teams ?? []).length)
      fail(file, `${at} is a candid of athletes with no team; only department-wide staff go untagged`);
  }
}

// --- 4. no donor wall lists a name twice ------------------------------------
// Same normalisation as donorKey() in src/app/data/donors.ts.
const donorKey = (name) =>
  name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
for (const wallFile of ["donors.json", "hof-donors.json"]) {
  const file = join(DATA, wallFile);
  const wall = data.get(file);
  const seen = new Map();
  for (const tier of wall?.tiers ?? []) {
    for (const d of tier.donors ?? []) {
      const key = donorKey(d.name ?? "");
      if (!key) continue;
      if (seen.has(key)) fail(file, `"${d.name}" is listed twice (${seen.get(key)} and ${tier.tier})`);
      else seen.set(key, tier.tier);
    }
  }
}

// --- 6. "Also in the News" links follow the rules ---------------------------
{
  const file = join(DATA, "news-sources.json");
  const doc = data.get(file);
  const slugs = new Set((teamsIndex?.teams ?? []).map((t) => t.slug));
  (doc?.items ?? []).forEach((item, i) => {
    for (const p of itemProblems(item, slugs)) fail(file, `items[${i}] ${p}`);
  });
  (doc?.follow ?? []).forEach((f, i) => {
    if (!f.name?.trim() || !f.about?.trim()) fail(file, `follow[${i}] needs a name and a line about it`);
    const internal = /^\/[a-z0-9/-]*$/i.test(f.url ?? "");
    if (!internal && !hostAllowed(f.url ?? ""))
      fail(file, `follow[${i}] ${f.url} is neither a page on this site nor https on an allowed site`);
  });
}

// --- report -----------------------------------------------------------------
if (problems.length) {
  console.error(`check-data: ${problems.length} problem(s)\n`);
  for (const p of problems) console.error(`  ${p}`);
  console.error("");
  process.exit(1);
}
console.log(
  `check-data: ok — ${data.size} data files parse, ${assetRefs} asset paths resolve, ` +
    `team pages wired, donor walls have no duplicates, news links follow the rules, ` +
    `candids cleared.`,
);
