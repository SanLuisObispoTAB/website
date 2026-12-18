#!/usr/bin/env node
// Photo library audit for public/photos.
//
// Answers three questions the intake script can't, because they're about the
// library as a whole rather than a single dropped file:
//
//   1. WHICH PHOTOS ARE UNUSED?  Photos have repeatedly been sitting in
//      public/photos while the page that wants them renders nothing — the
//      girls-volleyball JV/Frosh portraits and four of the five flag-football
//      action shots were both found that way (decisions #110, #112).
//   2. WHICH ARE THE SAME IMAGE UNDER TWO NAMES?  bwpolo-2.jpg and
//      bwpolo-teitge-2022.jpg are byte-different but pixel-identical, and both
//      sat in the same gallery, so the page showed one photo twice (#112).
//   3. DOES ANY ONE PAGE REPEAT A PHOTO?  Same file — or same image under two
//      names — in a hero and its own gallery, or in a team's candids.
//   4. WHAT KIND OF PHOTOS DOES THE LIBRARY HOLD?  Action, posed portraits,
//      candids and staff shots, read from the filename marker (#297,
//      scripts/lib/photo-kinds.mjs). The library was almost all action and
//      portraits; this is the count the candid photo drive is moving.
//
// Duplicate detection downscales each image to a 16x16 grayscale signature, so
// it catches re-crops and re-exports, not just byte-identical copies.
//
// USAGE
//   node scripts/photo-usage.mjs           # full report
//   node scripts/photo-usage.mjs --unused  # just the unused list
//   npm run photo-usage

import { readFileSync, readdirSync, statSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join, basename } from "node:path";
import { photoKind, photoSide } from "./lib/photo-kinds.mjs";

const PHOTOS = "public/photos";
const SEARCH_DIRS = ["src", "public/admin"];
const IMG = /\.(jpe?g|png|webp|avif)$/i;

/** Every file that could reference a photo path. */
function sourceFiles(dir, acc = []) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) sourceFiles(p, acc);
    else if (/\.(tsx?|jsx?|json|ya?ml|css|md)$/i.test(e.name)) acc.push(p);
  }
  return acc;
}

const corpus = SEARCH_DIRS.flatMap((d) => sourceFiles(d))
  .map((f) => readFileSync(f, "utf8"))
  .join("\n");

const photos = readdirSync(PHOTOS)
  .filter((f) => IMG.test(f) && statSync(join(PHOTOS, f)).isFile())
  .sort();

/** 16x16 grayscale signature — catches re-crops and re-exports. */
function signature(file) {
  try {
    const out = execFileSync(
      "magick",
      [file, "-colorspace", "gray", "-resize", "16x16!", "-depth", "8", "txt:-"],
      { encoding: "utf8", maxBuffer: 1 << 24 },
    );
    return out.split("\n").slice(1).join("|");
  } catch {
    return null;
  }
}

const rows = photos.map((f) => {
  const used = corpus.includes(`/photos/${f}`);
  return { file: f, used, kind: photoKind(f), sig: signature(join(PHOTOS, f)) };
});

// --- unused -----------------------------------------------------------------
const unused = rows.filter((r) => !r.used);

// --- duplicate images (same signature, different filename) ------------------
const bySig = new Map();
for (const r of rows) {
  if (!r.sig) continue;
  if (!bySig.has(r.sig)) bySig.set(r.sig, []);
  bySig.get(r.sig).push(r.file);
}
const dupes = [...bySig.values()].filter((g) => g.length > 1);

// --- a single page using the same image twice -------------------------------
const sigOf = new Map(rows.map((r) => [r.file, r.sig]));
const TEAM_DIR = "src/app/data/teams";
// Candids live in one catalog tagged by team slug (#297), not in the team file.
const CANDIDS = JSON.parse(readFileSync("src/app/data/candids.json", "utf8")).photos ?? [];
const repeats = [];
for (const f of readdirSync(TEAM_DIR).filter((f) => f.endsWith(".json"))) {
  const t = JSON.parse(readFileSync(join(TEAM_DIR, f), "utf8"));
  const slots = [];
  if (t.heroPhoto) slots.push(["heroPhoto", t.heroPhoto]);
  // Same normalisation as team-audit: a captioned entry is an object, and
  // basename() on an object would silently produce a bogus signature.
  (t.gallery ?? []).forEach((g, i) =>
    slots.push([`gallery[${i}]`, typeof g === "string" ? g : g.photo]),
  );
  const portraits = t.teamPhotos ?? (t.teamPhoto ? [{ photo: t.teamPhoto }] : []);
  portraits.forEach((p, i) => slots.push([`teamPhotos[${i}]`, p.photo]));
  CANDIDS.filter((c) => (c.teams ?? []).includes(t.slug)).forEach((c) =>
    slots.push(["candids.json", c.photo]),
  );

  const seen = new Map();
  for (const [slot, path] of slots) {
    const name = basename(path);
    const sig = sigOf.get(name) ?? `missing:${name}`;
    if (seen.has(sig)) {
      repeats.push({
        slug: t.slug,
        a: seen.get(sig),
        b: `${slot} (${name})`,
        identical: seen.get(sig).includes(name),
      });
    } else seen.set(sig, `${slot} (${name})`);
  }
}

// --- report -----------------------------------------------------------------
const onlyUnused = process.argv.includes("--unused");

console.log(`\nPhoto library: ${photos.length} files in ${PHOTOS}`);
console.log(`  used: ${rows.length - unused.length}   unused: ${unused.length}\n`);

// --- by kind (#297) -----------------------------------------------------------
const KINDS = [
  ["action", "game action (no marker)"],
  ["portrait", "posed squad portraits (-team-)"],
  ["candid", "candids, athletes in frame (-candid-)"],
  ["staff", "staff: coaches, AD, trainers (-staff-)"],
  ["other", "site art and pre-convention names"],
];
console.log("BY KIND — read from the filename marker:");
for (const [k, label] of KINDS) {
  const of = rows.filter((r) => r.kind === k);
  const idle = of.filter((r) => !r.used).length;
  console.log(
    `  ${String(of.length).padStart(4)}  ${label.padEnd(42)}${idle ? `${idle} unused` : ""}`,
  );
}
const informal = rows.filter((r) => r.kind === "candid" || r.kind === "staff");
console.log(`\nCANDIDS AND STAFF SHOTS (${informal.length}):`);
if (informal.length === 0) console.log("  none yet — see docs/candid-photo-drive.md");
for (const r of informal) {
  const placed = CANDIDS.find((c) => basename(c.photo ?? "") === r.file);
  const where = placed
    ? `candids.json → ${(placed.teams ?? []).join(", ") || "department-wide"}`
    : r.used
      ? "on the site (team file)"
      : "in the library, not placed";
  console.log(`  ${r.file.padEnd(40)} ${r.kind.padEnd(7)} ${where}`);
}
console.log("");

// --- girls and boys (#303) ------------------------------------------------------
// Tiger News keeps girls and boys even over each season, but only with the
// photos team pages have. This is the pool it picks from, by season: a team's
// action shots (heroPhoto, its card photo, gallery), the same set as
// actionPhotosFor() in src/app/data/news-photos.ts.
{
  const TEAMS = JSON.parse(readFileSync("src/app/data/teams.json", "utf8")).teams;
  const cards = Object.fromEntries(
    [...readFileSync("src/app/data/team-photos.ts", "utf8").matchAll(
      /^\s*"?([a-z-]+)"?:\s*"(\/photos\/[^"]+)"/gm,
    )].map((m) => [m[1], m[2]]),
  );
  const pools = [];
  for (const t of TEAMS.filter((t) => t.hasPage)) {
    let d;
    try {
      d = JSON.parse(readFileSync(join(TEAM_DIR, `${t.slug}.json`), "utf8"));
    } catch {
      continue;
    }
    const gallery = (d.gallery ?? []).map((g) => (typeof g === "string" ? g : g.photo));
    const pool = [...new Set([d.heroPhoto, cards[t.slug], ...gallery])].filter(
      (p) => p && photoKind(p) !== "portrait",
    );
    const seasons = t.seasons?.length ? t.seasons : [t.season];
    pools.push({ t, pool, seasons });
  }
  console.log("GIRLS AND BOYS (#303) — action shots Tiger News can pick from, by season:");
  for (const season of ["Fall", "Winter", "Spring"]) {
    const inSeason = pools.filter(
      (p) => p.seasons.includes(season) || p.seasons.includes("Year-round"),
    );
    const count = { girls: 0, boys: 0, neither: 0 };
    const byTeam = new Map();
    for (const { t, pool } of inSeason) {
      for (const photo of pool) {
        const side = photoSide(photo, t.gender) ?? "neither";
        count[side]++;
        if (side !== "neither") {
          const k = `${side}:${t.slug}`;
          byTeam.set(k, (byTeam.get(k) ?? 0) + 1);
        }
      }
      // A girls' or boys' team with no action shot still belongs on the list.
      const own = photoSide("", t.gender);
      if (own && !byTeam.has(`${own}:${t.slug}`)) byTeam.set(`${own}:${t.slug}`, 0);
    }
    const short =
      count.girls < 0.75 * count.boys ? "girls" : count.boys < 0.75 * count.girls ? "boys" : null;
    console.log(
      `  ${season.padEnd(7)} girls ${String(count.girls).padStart(3)} · boys ${String(count.boys).padStart(3)}` +
        (count.neither ? ` · neither ${count.neither}` : "") +
        (short ? `   ← short on the ${short}' side` : ""),
    );
    if (short) {
      const thin = [...byTeam]
        .filter(([k, n]) => k.startsWith(`${short}:`) && n <= 2)
        .sort((a, b) => a[1] - b[1])
        .map(([k, n]) => `${k.split(":")[1]} ${n}`);
      if (thin.length) console.log(`          most needed: ${thin.join(", ")}`);
    }
  }
  const placed = { girls: 0, boys: 0 };
  for (const c of CANDIDS) {
    const t = TEAMS.find((x) => x.slug === (c.teams ?? [])[0]);
    const side = photoSide(c.photo ?? "", t?.gender);
    if (side) placed[side]++;
  }
  console.log(`  Candids placed: girls ${placed.girls} · boys ${placed.boys}`);
}
console.log("");

console.log(`UNUSED (${unused.length}) — in the library, referenced nowhere:`);
if (unused.length === 0) console.log("  none");
for (const r of unused) console.log(`  ${r.file}`);

if (onlyUnused) process.exit(0);

console.log(`\nSAME IMAGE, DIFFERENT FILENAME (${dupes.length} group(s)):`);
if (dupes.length === 0) console.log("  none");
for (const g of dupes) console.log(`  ${g.join("  ==  ")}`);

console.log(`\nONE PAGE SHOWING A PHOTO TWICE (${repeats.length}):`);
if (repeats.length === 0) console.log("  none");
for (const r of repeats)
  console.log(
    `  ${r.slug}: ${r.a} and ${r.b}` +
      (r.identical ? " — same file" : " — different filenames, same image"),
  );
console.log("");
