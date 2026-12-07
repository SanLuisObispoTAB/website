#!/usr/bin/env node
/**
 * Keeps sponsors.json's `logo` paths and the homepage's alpha-twin lookup
 * honest against what is actually on disk.
 *
 * WHY THIS EXISTS (#281)
 * The sponsor walls were taken out of Vercel's image optimizer and now serve
 * static files, so the files are encoded ahead of time rather than on demand.
 * Each image is stored in whichever of WebP / its original format is smaller,
 * which means the set is deliberately MIXED — `silver/Quaglino-Roofing.png`
 * is smaller as a PNG than as a WebP, and a logo's trimmed alpha twin can win
 * on a different format from the opaque original, because `-trim` changes the
 * image.
 *
 * That mix is what broke the old `alphaPath()`, which string-replaced any
 * extension with `.png` and so assumed every twin was a PNG. A wrong guess
 * there is a 404 at runtime, not a build error — it shows up as a blank tile
 * on the homepage and nothing else. So the mapping is generated from the
 * filesystem and committed, rather than derived at render time.
 *
 * Run `npm run sponsor-assets` after adding, re-encoding or renaming anything
 * under public/sponsors/. It is idempotent. It exits non-zero if a sponsor's
 * logo or its alpha twin is missing, so CI and a human both notice.
 *
 * Writes:
 *   src/app/data/sponsors.json      — `logo` repointed to the file on disk
 *   src/app/data/sponsor-alpha.json — logo path -> alpha twin path
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DATA = path.join(ROOT, "src/app/data/sponsors.json");
const MAP = path.join(ROOT, "src/app/data/sponsor-alpha.json");
const PUBLIC = path.join(ROOT, "public");

// Order matters only for determinism; the first existing file wins and a
// logo is stored in exactly one format.
const EXTS = [".webp", ".png", ".jpg", ".jpeg"];

/** The file actually on disk for a /sponsors/... path, whatever its
 *  extension. Returns the public-rooted URL, or null if nothing is there. */
function resolveOnDisk(urlPath) {
  const stem = urlPath.replace(/\.(jpe?g|png|webp)$/i, "");
  for (const ext of EXTS) {
    if (fs.existsSync(path.join(PUBLIC, stem + ext))) return stem + ext;
  }
  return null;
}

/** The alpha twin of a logo path: same tier and stem under /sponsors/alpha/.
 *  Deliberately NOT ".png" — see the header. */
function alphaUrlFor(logoUrl) {
  return resolveOnDisk(logoUrl.replace(/^\/sponsors\//, "/sponsors/alpha/"));
}

const data = JSON.parse(fs.readFileSync(DATA, "utf8"));
const alphaMap = {};
const problems = [];
let repointed = 0;

for (const tier of data.tiers) {
  for (const s of tier.sponsors) {
    // A sponsor without artwork renders as a wordmark — not a problem.
    if (!s.logo) continue;

    const onDisk = resolveOnDisk(s.logo);
    if (!onDisk) {
      problems.push(`${tier.tier} / ${s.name}: no file for ${s.logo}`);
      continue;
    }
    if (onDisk !== s.logo) {
      s.logo = onDisk;
      repointed++;
    }

    const alpha = alphaUrlFor(onDisk);
    if (!alpha) {
      problems.push(
        `${tier.tier} / ${s.name}: no alpha twin for ${onDisk} — the homepage ` +
          `wall will show a blank tile. Make one with: magick <src> ` +
          `-fuzz 18% -transparent white -trim <public/sponsors/alpha/...>`,
      );
      continue;
    }
    alphaMap[onDisk] = alpha;
  }
}

if (problems.length) {
  console.error("sponsor-assets: problems found\n");
  for (const p of problems) console.error("  - " + p);
  console.error("");
  process.exit(1);
}

fs.writeFileSync(DATA, JSON.stringify(data, null, 2) + "\n");
fs.writeFileSync(MAP, JSON.stringify(alphaMap, null, 2) + "\n");

const byExt = {};
for (const v of Object.values(alphaMap)) {
  const e = path.extname(v);
  byExt[e] = (byExt[e] || 0) + 1;
}
console.log(
  `sponsor-assets: ${Object.keys(alphaMap).length} logos mapped` +
    (repointed ? `, ${repointed} repointed to a new extension` : "") +
    `; alpha twins by format: ${JSON.stringify(byExt)}`,
);
