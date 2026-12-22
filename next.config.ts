import type { NextConfig } from "next";
import imageVariants from "./src/lib/image-variants.json";

// ---------------------------------------------------------------------------
// LEGACY `.htm` URLS — the pre-WordPress slotab.org
//
// Before the WordPress site, slotab.org was a hand-built `.htm` site. These
// URLs survive only in search results and long-lived bookmarks, and every one
// of them was landing on a bare 404 after the 2026-08-15 cutover.
//
// These live here rather than in `src/proxy.ts` (where the WordPress-era URLs
// are handled) for two reasons. The proxy's matcher deliberately skips any
// path containing a dot, so `.htm` never reaches it. And the cache-eviction
// header the proxy attaches would be wasted here anyway: a visitor following a
// decade-old bookmark is not someone holding a fresh cached copy of the
// pre-cutover homepage.
//
// Every entry is a URL verified to have existed, from the Internet Archive's
// record of the domain — none of these are guesses.
const LEGACY_HTM_URLS: Array<[source: string, destination: string]> = [
  ["/home.htm", "/"],
  ["/about-us.htm", "/about"],
  // Board roster lives on /contact. NOT /board — that's the password-gated
  // Board Hub, and sending the public there would be a dead end behind a
  // login prompt.
  ["/board.htm", "/contact"],
  ["/sport-liaisons.htm", "/contact"],
  ["/contact.htm", "/contact"],
  ["/membership.htm", "/membership"],
  ["/calendar.htm", "/upcoming"],
  ["/meetings.htm", "/upcoming"],
  ["/booster-bash.htm", "/booster-bash"],
  ["/casino-night.htm", "/booster-bash"],
  ["/booster-funds.htm", "/impact"],
  // Photos now live on the team pages rather than in one gallery.
  ["/photos.htm", "/teams"],
  ["/youth-sports-camp.htm", "/"],
  // Salient theme demo posts, all dated 2014-05-13 and never real content.
  // Indexed anyway, so they're worth catching rather than 404ing.
  ["/2014/:path*", "/"],
];

// Routes a business is likely to *guess* rather than be given. The Sponsorship
// lead directs businesses to "the website" verbally, so /sponsors is a very
// plausible first try — and it 404'd. Unlike LEGACY_HTM_URLS above these were
// never live URLs; they are here because sponsorship enrolment is an active
// campaign and a guessed URL should land on the page that serves it.
const GUESSED_URLS: Array<[source: string, destination: string]> = [
  ["/sponsors", "/membership"],
  ["/sponsor", "/membership"],
  ["/sponsorship", "/membership"],
  ["/sponsorships", "/membership"],
];

const nextConfig: NextConfig = {
  // Photos are pre-sized static files, not Vercel image optimizer requests
  // (#304). See src/lib/image-loader.ts. `imageSizes` is empty because every
  // width listed here must be one the build script writes.
  images: {
    loader: "custom",
    loaderFile: "./src/lib/image-loader.ts",
    deviceSizes: imageVariants.widths,
    imageSizes: [],
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          // Force HTTPS for a year. Intentionally NO includeSubDomains:
          // these headers apply to every host this app serves, including
          // the slotab.ravens-peak-consulting.com alias — includeSubDomains
          // there would assert HSTS for all *.ravens-peak-consulting.com
          // subdomains, which we don't control here. Per-host is the safe
          // scope until the slotab.org cutover.
          {
            key: "Strict-Transport-Security",
            value: "max-age=31536000",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
          // A Content-Security-Policy, but only the three directives that
          // cannot break a page (#240). The full policy — `script-src` and
          // friends — is still the deferred #73 item, because the site loads
          // Decap from unpkg, Hudl from blueframetech, Google Fonts and
          // Vercel analytics, and Next itself needs inline scripts; getting
          // that list wrong blanks the page. These three touch none of it:
          //   frame-ancestors 'none' — the CSP form of X-Frame-Options DENY
          //     above, which browsers now prefer and which also covers the
          //     `/admin.html` and `/api/decap/*` pages that the Next headers
          //     reach but older clickjacking guidance sometimes misses.
          //   base-uri 'self'      — an injected <base> tag cannot redirect
          //     every relative script and form on the page elsewhere.
          //   object-src 'none'    — no Flash-era plugin embeds, which the
          //     site has never used.
          {
            key: "Content-Security-Policy",
            value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'",
          },
        ],
      },
      // -------------------------------------------------------------------
      // SPONSOR LOGOS — content-addressed, cached for a year (#282)
      //
      // Vercel serves everything in `public/` as
      // `cache-control: public, max-age=0, must-revalidate`, so every repeat
      // view of the homepage re-checked all 26 sponsor logos. Those come back
      // 304 with no body, but they are still 26 round trips to revalidate
      // bytes that had not changed. Since #281 took these walls off the image
      // optimizer they are plain static files — exactly the thing a browser
      // should be allowed to keep.
      //
      // Scoped to /sponsors/ and NOT to `public/` as a whole, deliberately.
      // `public/forms/slotab-2026-27-sponsorship-form.pdf` is replaced in
      // place at the same URL each season, and a long cache there would hand
      // a business last season's form.
      //
      // `:path+` rather than `:path*`, so this needs at least one segment
      // after /sponsors/. `:path*` also matches the bare `/sponsors`, which is
      // one of the GUESSED_URLS redirects below — deliberately a 307 because
      // it should stay cheap to change — and attaching a long cache to that
      // redirect response would undo that choice.
      //
      // TWO RULES, SPLIT ON WHETHER THE URL CARRIES A VERSION.
      //
      // `immutable` promises a browser it need not re-check for a year. That
      // is only honest when the URL changes whenever the bytes do, so it is
      // given ONLY to requests carrying `?v=`, which `versioned()` in
      // `src/app/data/sponsor-version.ts` appends as a hash of the file's
      // own bytes at build time. Re-encode a logo and its URL changes with
      // it; nobody is left holding a copy they cannot be told to drop.
      //
      // Everything else under /sponsors/ — a hand-written link, an `<img>`
      // somewhere that never went through `versioned()`, a logo whose file is
      // missing so it got no hash — falls to the short-lived rule instead.
      // That is the point of splitting rather than blanketing: an
      // unversioned URL can never accidentally inherit a year-long promise.
      // A day plus a week of `stale-while-revalidate` still removes nearly
      // all the revalidation, and the visitor is served from cache instantly
      // while the refresh happens behind them.
      //
      // Why the hash is computed in the Next build and not by
      // `npm run sponsor-assets`, which already generates a manifest from
      // disk: a committed manifest is only as fresh as the last time someone
      // ran the script, and `npm run build` is bare `next build`, so nothing
      // regenerates it on Vercel. A forgotten run would pin a STALE hash for
      // a year — worse than no hash. Hashing at build time takes the hash
      // from the bytes actually being deployed, every time, with nothing to
      // remember. See that file's header for why `prebuild` is not the fix.
      //
      // Worth recording so nobody re-derives it: a board member swapping
      // artwork at /admin cannot reach these URLs at all.
      // `public/admin/config.yml` sets `media_folder: public/uploads` /
      // `public_folder: /uploads` with no per-collection override, so an
      // upload lands at a NEW path under /uploads/ — outside both rules.
      {
        source: "/sponsors/:path+",
        has: [{ type: "query" as const, key: "v" }],
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
      {
        source: "/sponsors/:path+",
        missing: [{ type: "query" as const, key: "v" }],
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=86400, stale-while-revalidate=604800",
          },
        ],
      },
      // BROWSER CACHING FOR PHOTOS, MERCH AND LOGOS (#284)
      //
      // Vercel serves files in public/ with `max-age=0, must-revalidate`, and
      // measured on the live site, the optimizer's `/_next/image` responses
      // carried the same header. So no browser kept an image between visits.
      // Every new visit re-requested every image, and each optimizer request
      // counts against the Hobby "Image Optimization — Cache Reads" meter
      // (300k/month, at 75% in #281).
      //
      // A day fresh, then a week of stale-while-revalidate: a repeat visitor
      // gets images from their own cache and refreshes them in the background.
      // Deliberately NOT `immutable` with a long max-age. These filenames are
      // not content-hashed and photos do get replaced under the same name, so
      // a replaced photo can show its old version for at most a day.
      //
      // /sponsors/ is not in this list: #282 gave it its own two rules above,
      // a year for content-hashed `?v=` URLs and this same day for the rest.
      //
      // `:path+`, not `:path*`, for the reason #282 gives: `:path*` also
      // matches the bare directory, and `/merch` is a PAGE. `/merch/:path*`
      // would have put a day-long browser cache on the merch page's HTML.
      //
      // `img` holds the pre-sized copies that pages actually load (#304); they
      // keep their photo's name, so the same one-day rule applies.
      ...["img", "photos", "merch", "logos"].map((dir) => ({
        source: `/${dir}/:path+`,
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=86400, stale-while-revalidate=604800",
          },
        ],
      })),
    ];
  },
  async redirects() {
    return [
      // The Hall of Fame Fund got its own page at /hall-of-fame/donate (#210).
      // Before that, every link to it was the membership form with the fund
      // preselected — nine of them on /hall-of-fame alone, plus whatever the
      // Athletic Director and the alumni mail have already sent out. Those URLs
      // are in inboxes and text messages we cannot edit, and without this rule
      // they would land on /donate with the designation ignored (#209), so an
      // alumnus giving to the Hall of Fame would be asked to pick a sport.
      //
      // ONE rule, not two. A chosen rung from the giving ladder (`?amount=250`)
      // still arrives, because Next forwards query parameters the destination
      // does not itself consume — verified, not assumed. A second rule with a
      // named capture for the amount was written first and deleted: it made the
      // same URL by a longer route and implied an ordering dependency that does
      // not exist.
      //
      // The redirect does drag `team=` and `tab=` along with it. Both are inert
      // on the destination, which takes its designation from the page.
      //
      // Not permanent (307): this is a convenience for a live campaign rather
      // than a migration, and a cached 308 is the thing the /teams/dance note
      // below warns about — four days of exposure there, still visible weeks
      // later.
      {
        source: "/donate",
        has: [{ type: "query" as const, key: "team", value: "hall-of-fame" }],
        destination: "/hall-of-fame/donate",
        permanent: false,
      },
      // Boys and girls cross country merged into one page 2026-08-11 — the
      // program considers itself a single team. Keep the old slugs working.
      {
        source: "/teams/boys-cross-country",
        destination: "/teams/cross-country",
        permanent: true,
      },
      {
        source: "/teams/girls-cross-country",
        destination: "/teams/cross-country",
        permanent: true,
      },
      // NOTE: there is deliberately NO /teams/dance redirect here any more.
      // Cheer used to live on the Dance team's slug; when it moved to
      // /teams/cheer on 2026-08-16 a permanent redirect kept the old URL
      // working, on the stated condition that it would be withdrawn if the
      // real Dance team ever got a page. It did — 2026-08-20, from Coach
      // Mettler's own info — so /teams/dance now serves Dance itself.
      // Don't re-add the redirect: it would bury a live team page.
      //
      // The withdrawn rule was a 308, so browsers that hit /teams/dance
      // between 2026-08-16 and 2026-08-20 may have it cached and will still
      // land on /teams/cheer until their cache clears. Four days of exposure
      // on a site that went live 2026-08-15, and unavoidable once a
      // permanent redirect has shipped.
      // Permanent (308) so search engines transfer the old pages' standing to
      // the new ones rather than treating these as temporary detours.
      ...LEGACY_HTM_URLS.map(([source, destination]) => ({
        source,
        destination,
        permanent: true,
      })),
      // Not permanent: these are conveniences for a live campaign, not a
      // migration, so they should stay cheap to change if /sponsors ever
      // becomes a real page of its own.
      ...GUESSED_URLS.map(([source, destination]) => ({
        source,
        destination,
        permanent: false,
      })),
    ];
  },
  async rewrites() {
    return [
      // Decap CMS admin is served as a pure static HTML file at
      // public/admin.html so its runtime DOM takeover doesn't collide
      // with Next.js hydration. Both /admin and /admin/ resolve there.
      { source: "/admin", destination: "/admin.html" },
      { source: "/admin/", destination: "/admin.html" },
    ];
  },
};

export default nextConfig;
