import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

/**
 * Content-addressed URLs for the sponsor artwork, so the year-long
 * `immutable` cache header on `/sponsors/` is a promise this repo can
 * actually keep (#282).
 *
 * `versioned("/sponsors/gold/X.webp")` returns `"/sponsors/gold/X.webp?v=<8
 * hex>"`, where the hash is of the file's bytes. Change the bytes, get a new
 * URL; a browser holding the old one never has to be told to let go of it.
 *
 * WHY THIS IS NOT IN `scripts/sponsor-assets.mjs`, WHICH ALREADY BUILDS A
 * MANIFEST FROM DISK
 *
 * Because a committed manifest is only as fresh as the last time a human ran
 * the script, and `npm run build` is bare `next build` — nothing regenerates
 * it on Vercel. A re-encode that forgot the script would ship a stale hash
 * behind an `immutable` URL, which is worse than no hash at all: the stale
 * copy would then be pinned for a year. Wiring that script into `prebuild`
 * does not fix it either — it rewrites tracked source (`sponsors.json`) and
 * exits non-zero on a missing alpha twin, so deploys would mutate committed
 * source and a blank tile would become a failed production deploy.
 *
 * Hashing here instead means the hash is taken from the bytes actually being
 * deployed, on every build, with nothing to remember and nothing to commit.
 * It cannot go stale by construction.
 *
 * SERVER ONLY. This reads the filesystem at render time: build time for the
 * statically prerendered pages, and also each hourly regeneration of `/`
 * since #284. Importing it from a `"use client"` component will fail the
 * build on `node:fs` — which is the intended guard rail, not an accident. `PlatinumCarousel` is a client component for
 * its rotation timer, so it takes already-versioned sponsors as a prop rather
 * than calling this.
 *
 * A path with no file on disk returns UNCHANGED, with no `?v=`. That is
 * deliberate: a missing logo is already a blank tile (the walls fall back
 * rather than break), and it must not also become a build failure. The
 * unversioned URL then picks up the short-lived cache header instead of the
 * immutable one — see the `has`/`missing` pair in `next.config.ts`.
 */

// Rooted at public/sponsors, not public/, on purpose (#284). Next's file
// tracer copies whatever directory this names into the server function of
// every route that imports it, so `public` bundled all 57 MB of it (photos
// included) into `/` and `/membership`. Since #284 `/` regenerates hourly,
// so it really does read these files at request time on Vercel, and they
// must stay in its trace. Only the sponsor folder is needed.
const SPONSORS_DIR = path.join(process.cwd(), "public", "sponsors");

// One read per file per build, not one per tile. The same logo appears on
// /membership and (as its alpha twin) on the homepage, and `next build`
// renders both.
const cache = new Map<string, string>();

function hashOf(urlPath: string): string {
  const cached = cache.get(urlPath);
  if (cached !== undefined) return cached;

  let hash = "";
  try {
    // `urlPath` comes from committed JSON, never from a request, but resolve
    // it and check containment anyway so this can never read outside
    // public/sponsors/.
    const abs = path.resolve(SPONSORS_DIR, "." + urlPath.slice("/sponsors".length));
    if (abs.startsWith(SPONSORS_DIR + path.sep)) {
      hash = crypto
        .createHash("sha256")
        .update(fs.readFileSync(abs))
        .digest("hex")
        .slice(0, 8);
    }
  } catch {
    // No file there. Leave the URL alone — see the header comment.
    hash = "";
  }

  cache.set(urlPath, hash);
  return hash;
}

/** A `/sponsors/...` path with `?v=<content hash>` appended, or the path
 *  unchanged when there is no file on disk to hash. */
export function versioned(urlPath: string): string {
  if (!urlPath.startsWith("/sponsors/")) return urlPath;
  const hash = hashOf(urlPath);
  return hash ? `${urlPath}?v=${hash}` : urlPath;
}

/** `versioned()` over a sponsor's optional logo, for passing a ready-made
 *  list across the server/client boundary. */
export function versionedLogo<T extends { logo?: string }>(s: T): T {
  return s.logo ? { ...s, logo: versioned(s.logo) } : s;
}
