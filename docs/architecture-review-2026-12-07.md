# SLOTAB website — architecture review, 2026-12-07

Asked by Erik after a run of one-at-a-time fixes: Vercel meters at 75%
(#278, #281), the Monday Tiger News import stalling (#271, #274, #277,
#279), a build-time font fetch (#272), and the events scraper pointed at a
dead sheet (#193). The question: is it time to re-architect?

Everything below was checked against `main` at `fe0acb9` (#281 merged), the
live site, and the Vercel project, on 2026-12-07. Numbers carry the command
that produced them in [§7](#7-how-to-re-check-the-numbers), because they
will move.

> **Added later the same day.** While this review was being written, another
> session merged #282 to `main`: sponsor logos now carry a content hash
> (`?v=…`) and are cached for a year. That took decision #282, so this
> review is **#283** and its Phase 1 is **#284**. That is the renumbering
> problem in §4.4, happening to the review itself. #282 also changes §3.2:
> `/sponsors/` already has a browser cache lifetime, and Phase 1 deals only
> with photos, merch and logos. Phase 1's outcome, including the preview
> header test, is the #284 row in `docs/project-status.md`.

## 1. Verdict

**Don't re-architect the site. Fix four seams.**

The core shape is right for a volunteer-run club, and it is the reason the
site is healthy:

- static pages built from JSON in git;
- Decap for board edits;
- a small set of serverless routes for money and the Board Hub;
- Square's hosted checkout, so the site never handles card data.

As of today, all 57 pages build in about 6 seconds, every public page is
prerendered, Vercel shows no runtime errors in the last 7 days, `tsc` is
clean and `npm audit` reports 0 vulnerabilities. A rewrite, a database or a
headless CMS would add moving parts and fix none of the incidents.

The incidents come from four places where the site does work at the wrong
time or in the wrong place:

1. **Every content change is a production deployment**, and the daily
   redeploy is quietly load-bearing: it is how pages learn what "today" is.
2. **Images are resized on every request through a metered optimizer**, and
   browsers are told never to keep the result.
3. **Scheduled work runs in three systems.** One of them is a Claude task on
   Erik's Mac, with an LLM copying text the page promises is verbatim.
4. **Production runs on a personal Vercel Hobby account.** The Hobby limits
   are what actually binds, and one person's account holds the club's
   payment credentials.

Items 1 and 2 are a few small changes each. Item 3 is the one piece of real
re-plumbing worth doing. Item 4 is a board decision, not a code change.

## 2. What the recent incidents have in common

| Incident | Fix applied | Underlying cause |
|---|---|---|
| #278 Deployment Storage at 75% of 10 GB | Payload cut by about 126 MB | About 4 deploys a day: the cron commits every day, including days with no change (§3.1) |
| #281 Image Optimization cache reads at 75% of 300k | Sponsor logos taken off the optimizer | Optimized images are sent with `max-age=0`, so no browser keeps them between visits (§3.2) |
| #271 / #274 / #277 Tiger News stalled 3 weeks | Fixed commands, allow rules | A laptop-bound task that stops at permission prompts (§3.3) |
| #257 / #279 `SecurityFatalError` | Bumped `next` | Next's advisory check stops builds only when an AI agent runs them, and the news task runs a full build (§3.3) |
| #272 Production build failed | Self-hosted fonts | The build depended on a network fetch (fixed properly) |
| #193 Scraper read an abandoned sheet for 2 weeks | Repointed | A silent fallback with no health readout (§3.3) |
| #266 Ticker ran dry | Cron made daily | GitHub starts scheduled jobs 5–8 h late, and data only refreshes by deploy (§3.1) |
| #141 "Still seeing the old site" | `Clear-Site-Data` in the proxy | One-time cutover issue, now expired (§3.2, proxy) |

## 3. The four structural problems

### 3.1 Content refresh = deployment, and the daily deploy is load-bearing

**What happens.** The `update-events.yml` Action scrapes the school's sheet
daily and commits `weekly-events.json`. Each commit is a full production
build and deployment. The Board Hub donor-wall Accept/Dismiss (GitHub
Contents API), every Decap save and every Tiger News import all redeploy
too.

**What it costs:**

- **Commits.** In the 30 days to 2026-12-07, 27 of the 40 commits on `main`
  were the events cron. **10 of those 27 changed only `fetchedAt`**, a
  timestamp nothing in `src/` reads. The workflow's own comment says "a day
  with no change costs one ~20s run and no commit"; that hasn't been true,
  because `fetchedAt` always changes.
- **Deployments.** The Vercel deployments API lists 29 deployments for
  Nov 30 – Dec 7 alone (13 production, 16 preview). That volume, times the
  payload, is what #278 hit.

**The catch.** Several pages compute "today" on the server at build time:

- the home page's upcoming-events filter (`page.tsx:68`);
- the Hall of Fame thermometer's staleness check (`HofThermometer.tsx:44`);
- the donate-drive switch (`campaign.ts:32`);
- the season ordering on `/teams`.

`HofThermometer.tsx:35-43` says so outright: it is safe "because deploys and
the events cron rebuild this site regularly." So the wasted timestamp-only
deploys are what keep those pages current. **Fixing the `fetchedAt` churn
on its own would make them go stale.**

**Recommended fix, in order:**

1. **Time-based revalidation on the date-dependent routes.** Add
   `export const revalidate = 3600` (or `86400`) to `/`, `/upcoming`,
   `/teams` and `/hall-of-fame`, or once in the root layout. "Today" then
   stops depending on deploys. Watch out for `BUILT_AT_MS` at module scope:
   under ISR it freezes when a function instance starts, so the age check
   must move into the render.
2. **Then stop the churn.** The scraper should not write when `tabs` and
   `events` are unchanged (or should drop `fetchedAt`). That is about ten
   lines.
3. **Optional, larger: fetch the schedule at request time instead of
   committing it.** Move the scraper's parsing into `src/lib/`. `/upcoming`,
   the home page and the ticker would then fetch the sheet with
   `next: { revalidate: 3600 }`, and the committed `weekly-events.json`
   would become the build-time fallback.
   - Removed: the GitHub Action, the commits made as Erik
     (`update-events.yml` hard-codes his identity), the 5–8 h cron lateness,
     and roughly 25 deploys a month.
   - Error handling: if Google fails, ISR keeps serving the last good page.
   - Cost: parse failures show up in Vercel logs instead of Action logs, so
     pair it with the health readout in §3.3.

### 3.2 Images: request-time optimization with browser caching defeated

**Measured on the live site:**

- `/_next/image` responses carry `cache-control: public, max-age=0,
  must-revalidate`. Example: the 48px nav roundel, served from Vercel's
  cache (`x-vercel-cache: HIT`, `age` ≈ 3 days).
- Files under `/photos/` are served the same way.

So Vercel caches each optimized image, but **no browser keeps one between
visits**. Every new visit (a link from a text or email, a new tab, a
reload) asks Vercel again for every image on the page. Each of those
requests counts against the 300k "cache reads" meter. #281 cut the number
of images per page. The other lever is how often each one is asked for, and
it is untouched.

After #281 the home page still references **20 optimized source images**
(photos, merch, logos). The nav roundel is one of them, and it is on every
page of the site.

**Why `minimumCacheTTL` won't fix it.** Next 16 already defaults it to
14400 s (`.next/images-manifest.json`), yet the live header says
`max-age=0`. On Vercel the browser header evidently follows the source
file's caching, not that setting. *That reading is inferred from the
headers; it needs a preview test before relying on it.*

**Recommended fix, in order:**

1. **Now:** take the nav roundel and the merch thumbnails off the optimizer
   (`unoptimized`, small files), the same way #281 did the sponsor walls.
   The roundel alone is one cache read per page view, site-wide.
2. **Test on a preview:** add `headers()` rules giving `/photos/*`,
   `/merch/*` and `/logos/*` a cache lifetime, e.g. `public, max-age=86400,
   stale-while-revalidate=604800`. Do not use `immutable`: filenames aren't
   content-hashed, and photos get replaced in place. Then run `curl -sI` on
   a `/_next/image?url=/photos/…` URL on the preview. If the optimizer
   passes the longer `max-age` through, the meter drops with repeat visits
   and nothing else changes.
3. **If it doesn't pass through:** resize at intake instead of at request
   time. `photo-intake` already runs `magick`. Have it also write a ~640px
   WebP next to each 1200px file, and render plain `srcset`. That means
   zero optimizer use and static files with real cache headers. It is the
   same "do it once at write time" move as #281, applied to the photos.

**The proxy runs on every page view.** Unrelated to images, but the same
kind of cost:

- **What it does.** `src/proxy.ts`'s matcher catches every non-file path,
  including each `<Link>` prefetch. Real work happens only for `/board`,
  `/admin-portal` and 12 WordPress-era redirects. Everything else gets an
  `X-Robots-Tag` check.
- **Why it can shrink.** The `Clear-Site-Data` trick it exists for has done
  its job: the old host's 31-day browser cache (#141) expired by mid-
  September.
- **The change.** Move the WordPress redirects into `next.config.ts`. Set
  the noindex header there with a `missing: [{ type: "host", … }]`
  condition. Narrow the matcher to `/board` and `/admin-portal`.
- **The gain.** A function invocation per page view and per prefetch,
  gone. Low urgency.

### 3.3 Scheduled work in three places, one of them a laptop

| Job | Runs on | Failure seen |
|---|---|---|
| Weekly events scrape (daily) | GitHub Actions | Starts 5–8 h late (#266); read a dead sheet silently for 2 weeks (#193) |
| Weekly donation report (Mon) | Vercel cron | None seen |
| Tiger News import (Mon 7:05) | Claude desktop task on Erik's Mac | Stalled 3 weeks at permission prompts (#271); stopped by the agent-only security check (#279); needs the Mac awake and the app open (#265) |

The Tiger News task has a design problem beyond reliability. Its step 3
has the model **copy the newsletter "CHARACTER FOR CHARACTER" into a
file**, then compare the result word for word. The page promises the
school's words verbatim. A deterministic extractor is the right tool for
that promise; a model is the wrong one.

**Recommended shape (cloud, deterministic, no laptop):**

1. **A Google Apps Script** in the mailbox that receives the ParentSquare
   digest (free; runs in Google's cloud on a schedule).
   - It finds unprocessed "SLOHS Newsletter" digests and takes
     `getPlainBody()`.
   - It posts that text to a GitHub `repository_dispatch` event, using a
     fine-grained token with access to this repo only, kept in Script
     Properties.
   - It then labels the thread as processed.
2. **A GitHub Action on that event** runs the existing
   `npm run news-import`, then `tsc --noEmit` and a schema check. It does
   **not** run a full `next build`: Vercel's own build is already the
   fail-safe, since a failed deploy leaves the previous one live.
   - A clean run commits to `main`.
   - Any parser warning opens a PR instead, for a person (or Claude) to
     review.
   - A failure emails the repo admins, which GitHub does by default.

This removes the laptop, the permission prompts, the model in the copy
path and the agent-only build check in one move. The parser in
`scripts/import-athletics-news.mjs` stays exactly as it is.

**One dependency to name.** The digest arrives in Erik's personal Gmail
because he is a parent. Long term, forward it with a Gmail filter to a club
mailbox and run the script there, so the pipeline isn't tied to one
family's inbox.

**Add one health readout on `/board`**, in the #188 pattern (a readout
can't go stale because it *is* the state). It would show:

- the newest `weekly-events.json` tab name and its age;
- the newest Tiger News date;
- the last weekly report send.

All three are readable from data already in the repo or from Resend. #193's
two silent weeks and #271's three stalled weeks would each have been a red
line on that page.

### 3.4 Hosting: production on a personal Hobby account

**The situation.**

- The production project (`slo-tab-website`) lives on
  `eramberg-9955s-projects`, a personal Hobby account.
- That account holds every production secret (Square token, board password,
  Resend key, GitHub token), the `slotab.org` domain binding and all deploy
  rights.
- #67 recorded that a club-owned Vercel project was flagged for the paid
  tier, and the nonprofit question was never closed.

**Why it matters.**

- **The meters are Hobby meters.** Both #278 (10 GB deployment storage) and
  #281 (300k image cache reads) are Hobby limits. §3.1 and §3.2 should
  bring both well down, but the club stays one traffic spike from the next
  warning.
- **Plan terms.** Vercel positions Hobby for personal, non-commercial use,
  and this site takes payments through Square. *I could not confirm
  Vercel's current fair-use wording from here; read it before the board
  decides.*
- **Bus factor.** The club's donation site depends on one volunteer's
  personal account.

**Options for the board:**

1. A club-owned Vercel Pro team. One seat was quoted at $20/month in #68.
   It raises the limits by roughly an order of magnitude, and ownership
   becomes the club's.
2. Stay on Hobby with this review's fixes, and accept the ownership risk.
3. Move hosts. **Not recommended:** the proxy, functions and cron are
   Vercel-shaped, and moving them is real work for no user-facing gain.

## 4. Code-level debt

### 4.1 Payments and integrations

**Bugs, in order of confidence.**

- **Duplicate donor-wall entry: live in production.** "Sofia & Nathaniel"
  appears twice in `donors.json` (lines 21 and 24) and twice on the live
  `/membership` page.
  - Cause: two Accept clicks 17 seconds apart on 2026-08-28 (commits
    `24eab3c`, `01c4620`). `api/board/donor-wall/route.ts:243-249` (and the
    fund branch at `:170-176`) appends without checking the freshly read
    file.
  - The window is wide because the board page reads the *build-time*
    bundle. A donor shows as pending until the redeploy finishes, which is
    §3.1 again.
  - Fix: dedupe against the file just read from GitHub, and remove the
    duplicate.
- **Refunds are invisible.**
  - *Verified in code:* the Treasurer's report counts gross `total_money`
    and ignores refunds.
  - *Inferred, medium confidence:* the donor-wall queue still offers
    refunded payments, since they stay COMPLETED in Square. A refund more
    than 24 h after payment may re-fire the webhook and send a second "New
    donation" email, because Resend's dedupe key lasts 24 h.
- **Report date ranges are UTC.** `/board/square-report` treats dates as
  UTC midnight with an exclusive "To". A gift after about 4 pm Pacific on a
  month's last day lands in the next month.
- **Silent-loss paths in the Square webhook.**
  - A `skipped` email is acknowledged with a 200, so Square never retries
    it. `email.ts:69-70` says the handoff "regenerates" later; nothing does
    that.
  - A missing `SQUARE_ACCESS_TOKEN` makes every event look "not from the
    website", while `/board`'s notification readout
    (`notification-config.ts`) doesn't check that variable, so it would
    still show ✅.

**Duplication** (each copy is a place a rule can drift):

- **75/25 split.** `allocateCents` in `square-report.ts` is canonical;
  `DonateForm.tsx:223` recomputes it in floating-point dollars.
- **Team display label.** Five copies across the payment route,
  fulfilment, report, `DonateForm` and `SportPicker`.
- **Square API base URL and API version.** Re-implemented in
  `square-report.ts` (the drift `square.ts:149` warns about), and the
  version is written in three places.
- **Gift amount bounds.** Defined separately in the route and in the three
  forms.

**Dead or legacy code:**

- `/api/springly/member` and `/api/springly/sponsor` have no live callers.
  `JoinForm.tsx` is imported nowhere. Both routes are still publicly
  reachable, in stub mode.
- `/donate/preview/[slug]` says to delete itself once the production token
  landed (#181 says it has).
- `/api/webhook` is a deliberate alias of `/api/square/webhook`, not a
  duplicate. Per #191/#195 (as of 2026-08-24, unverified) Square posts to
  the alias. Confirm in the Square dashboard before removing either.

**Other:**

- **Square metadata keys.** Square allows 10; a Hall of Fame gift uses all
  10, and three of them (`source`, `split`, `qbClass`) are never read.
- **Rate limiter.** `rate-limit.ts` is a per-instance in-memory `Map`, so
  limits reset across serverless instances (self-documented).
- **Hard-coded recipients.** Email recipients, including a personal Gmail,
  are hard-coded in a public repo (`cron/weekly-report/route.ts:40`,
  `square/webhook/route.ts:47,56`).

### 4.2 Front end and content layer

**Build-time "today."** §3.1 named four places. The full list of surfaces
evaluated once per build:

- home calendar and `BASH_PAST` (`page.tsx:68,103`);
- `isDonateDriveActive`;
- `featuredWrap` (`season-wraps.ts:55`);
- `isRecentIssue` (`athletics-news.ts:128`);
- `hasPassed` (`event-dates.ts:12`);
- the volunteer page flags;
- the thermometer;
- the ticker pre-filter;
- the `ALL_EVENTS` month filter (`events.ts:169`).

The browser corrects only some of them. `TopBar` re-filters the ticker
properly with `useSyncExternalStore`. `TigerNav`'s and `TeamsCarousel`'s
season are computed during render, so they can disagree with the server
HTML on a season-boundary day. The cron's commits land around 21:30 UTC,
7½ hours after its 14:00 schedule, so each Pacific morning the build-time
surfaces show the previous day.

**Two design systems, both on every page.**

- `layout.tsx` imports `slotab.css` (5,467 lines) and `tiger.css` (2,645),
  and the body carries both `slotab-scope tiger-scope`, so neither scope
  isolates anything.
- The tokens disagree: `--slotab-gold` is `#ffcd38` in one file and
  re-aliased to `#f5b800` in the other.
- Most inner pages still use `slotab-*`, eight files mix both, and there are
  two page-header components (`PageHeader`, 22 users; `TigerPageHeader`, 4).

This is the biggest front-end debt. It is also the only place where a
"re-architecture" of sorts pays: converge on one token set and one header,
page by page, as pages are touched. Not as a project.

**Dead code:**

- **CSS.**
  - About 100 of `slotab.css`'s 509 class names are referenced nowhere, and
    23 more are used only by dead components: roughly 1,700 lines of rules
    that can't match.
  - Examples: the TNN catalog (TNN dropped 2026-04-23); `slotab-proto-*`
    from the `/preview/passes` prototype, which was deleted in `8638d96`
    while its 30 CSS references stayed; the old header and masthead; team
    comms styles (contrary to #40).
  - `tiger.css` has about 25 unused classes, including the old custom
    `/watch` catalog that #59 replaced.
- **Components.** `HeroCarousel.tsx`, `HomeMasthead.tsx` and
  `JoinForm.tsx` are imported nowhere.
- **Data exports.** Several are unused: in `passes.ts`, `sponsor-tiers.ts`
  (`passesForLevel`), `hof-donors.ts` (`fundsWithoutWalls`) and
  `square-donate.ts` (`squareItemLabel`).
- **Tailwind 4** is installed and wired into PostCSS, but no CSS imports
  it and no component uses a utility class. Remove it.
- **`LayoutShell.tsx`** is a client component only for an `/admin` check
  that can't fire, since `/admin` is rewritten to static `admin.html`.
  Every page's chrome ships as client code because of it.
- **Stale notes.** `sitemap.ts:9-12` still describes `/preview/passes`.
  `events.ts:54` says `events.json` is "emptied" (it holds 16 past fall
  games), and `trackEvents = []` does nothing.

**Duplication:**

- **Team routes.** The 23 `src/app/teams/<slug>/page.tsx` files are
  identical apart from slug and title. One `teams/[slug]/page.tsx` with
  `generateStaticParams` + `dynamicParams = false` replaces them;
  `news/[wrap]` already uses that pattern. It would also give team pages
  the meta descriptions they lack, and remove one step from CLAUDE.md's
  "creating a team page" recipe.
- **Per-team facts are kept in sync by hand across six places:**
  `teams.json`, `teams/<slug>.json`, the route folder, `team-photos.ts`,
  `lib/team-liaisons.ts`, and the `EventCategory` union.
  - They have already drifted: `team-liaisons.ts` lacks `boys-swim-dive`,
    and the two fallback photos differ.
- **Repeated helpers and types:**
  - the `teams.json` row type is declared in 10 files;
  - "Boys X" vs "X (Boys)" label logic appears 7 times in two formats;
  - a USD formatter is built 18 times;
  - "today at midnight" is computed 5 times, with mixed UTC and local
    handling.

**Decap coverage and drift:**

- **Coverage.** 15 data files have a Decap collection. The 22 other team
  JSONs do not, and neither does content written in TypeScript
  (`team-photos.ts`, `passes.ts`, `sponsor-tiers.ts`, the home page's
  stats and featured merch).
- **Drift found by comparing `config.yml` to the JSON:**
  - `teams.json`'s load-bearing `seasons` field has no Decap field.
  - `football.json` marks `captains`, `roster` and `wishlist` as required,
    though they are omitted on purpose.
  - `eventCategory` promises an automatic schedule that nothing reads.
  - `slotab-events.json` uses a category value that isn't among the
    select options.
  - `featured-events` lacks `photoWidth`/`photoHeight`.
  - `media_folder: public/uploads` doesn't exist, and would bypass
    `photo-intake`.
- **Two risks to test before the board edits more** (*inferred*):
  - Decap may drop keys it doesn't know on save.
  - The `datetime` widgets have no `format`, so the first save may rewrite
    offset-less local times as UTC and shift displayed times.

  To test: save once in `/admin`, then diff.
- **Nothing validates the JSON.** About 40 `as T` casts sit over JSON
  imports.
  - Because the root layout pulls in `ticker.ts` → `events.ts`,
    `athletics-news.ts` and `teams.json`, a structural mistake in any of
    those fails *every* page's build.
  - Other mistakes fail silently. Examples: `hasPage: true` without a route
    puts a 404 in the nav and sitemap; a missing `date` means an event
    never flips to past.
  - The schema check in §4.3 covers both cases.

### 4.3 Quality gates

- **No tests.** No test runner at all, and money flows through this code.
  Already pure and easy to test (Vitest handles the JSON imports):
  - `allocateCents`, `isUnsplitDesignation`, `levelForGift`,
    `sportsAllowedForLevel`, `isMisdesignatedGift`;
  - `reportToCsv`, including its formula-injection guard;
  - the board-auth cookie functions;
  - the notification composers.

  The payment-link handler (`payment-link/route.ts:122-455`) is worth
  extracting into a pure `buildCheckout(body)` and testing.
- **Lint runs nowhere.** Next 16's `next build` no longer lints. `npm run
  lint` reports 4 errors and 2 warnings today. None is a real bug: two are
  setState-in-effect, one is a false positive on `window.location.href`, and
  one is a TypeScript `namespace`.
- **No PR check besides Vercel's build.** Add a `ci.yml` on
  `pull_request`: `npm ci`, `tsc`, `lint`, `vitest`, and a schema check
  over `src/app/data/*.json`. That makes a bad Decap edit or importer
  output fail the PR, not the page.
- **Three different Node versions.** The Action uses Node 20, Vercel 24.x,
  and `@types/node` is `^20`. Pin one with `engines` and `.nvmrc`.

### 4.4 Docs and process

- **`docs/project-status.md` is 714 KB.**
  - The Decisions Log holds 280 rows averaging 241 words (max 1,316).
  - CLAUDE.md requires every change to append to it.
  - So every parallel branch conflicts on the same lines and renumbers on
    merge. The Vercel log shows four "renumber" merge commits in the last
    eight days (#275, #276, #279, #281), each a preview deployment.
  - It is also a large read for every AI session that works on the repo.
- **Suggested split:**
  - Keep `project-status.md` to *current* state: backlog, External Inputs,
    open questions.
  - Move the Decisions Log to `docs/decisions/YYYY-QN.md`.
  - Let a row's number be assigned at merge, or use a date-based ID.
- **"Current Build State" is stale.** That section (around line 313) still
  says:
  - the repo is "not pushed to GitHub yet";
  - the primary URL is the Raven's Peak alias;
  - `robots: noindex` stays on until the cutover;
  - `/watch` shows "6 placeholder Hudl cards".

  All four contradict CLAUDE.md and the Decisions Log. Rewrite it, or
  delete it in favour of the README.
- **Repository size.** History reachable from `main` is about 293 MB of
  blobs: 54 MB of photo originals and 21 MB of `docs/design` mock-up
  copies. Neither is deployed (`.vercelignore`), so this is clone time only.
  Low priority.

## 5. Recommended plan

**Phase 1: this week (each item small, low risk).**

1. Remove the duplicate "Sofia & Nathaniel" entry. Make the donor-wall
   Accept idempotent.
2. Add `revalidate` to the date-dependent routes and move `BUILT_AT_MS`
   into the render. *Then* skip no-change writes in the events scraper.
3. Take the nav roundel and merch thumbnails off the optimizer. Run the
   `headers()` cache test on a preview.
4. Add `ci.yml` (tsc + lint + schema check) and fix the 4 lint errors.

**Phase 2: next month.**

5. Move Tiger News to Apps Script → GitHub Action, and retire the
   desktop task.
6. Add the `/board` health readout (events age, news age, last report).
7. Add Vitest and tests for the split, levels, CSV and checkout builder.
   Extract `buildCheckout`. Collapse the duplicated label, split and
   Square-config helpers.
8. Narrow the proxy matcher. Delete the Springly routes and the preview
   page (after confirming the Square webhook URL).
9. Replace the 23 team routes with one `teams/[slug]` route. Delete the
   three dead components, the dead CSS blocks and Tailwind. Make
   `LayoutShell` a server component.
10. Fix the Decap field drift, and test one save for key loss and date
    shift.
11. Split the status doc.

**Phase 3: decide.**

12. Board: a club-owned Vercel Pro team, or stay on Hobby.
13. Fetch the schedule at request time (§3.1 option 3), if the cron still
    misbehaves after Phase 1.
14. Pre-sized photo variants (§3.2 step 3), if the image meter still
    climbs after Phase 1.
15. Converge `slotab.css` and `tiger.css` onto one token set and one page
    header, page by page as pages are touched.

**Explicitly not recommended:** a framework rewrite, a database, a hosted
CMS, or a move off Vercel for its own sake. The static-first design is the
site's main strength.

## 6. What's sound and should be kept

- Static prerendering of every public page, a 6-second build, and no
  runtime errors in the last 7 days.
- JSON in git as the content store. It gives free history and review, and
  Decap gives the board a UI on top of it.
- Square hosted checkout. No card data touches the site.
- Security posture: the #240/#246 headers, OAuth hardening (#244), Board
  Hub throttling and origin checks (#241/#242), Dependabot, and
  `npm audit` at 0.
- Self-hosted fonts (#272) and the slimmer deploy payload (#278, #281).
- The convention, from #188 onward, of building readouts that *are* the
  state instead of writing rows about it. §3.3's health readout is more of
  the same.

## 7. How to re-check the numbers

| Claim | Check |
|---|---|
| Timestamp-only cron commits | For each `git log origin/main --since=<30d> --grep='refresh weekly events'` commit, see whether `git show <sha> -- src/app/data/weekly-events.json` changes anything besides `fetchedAt` |
| `fetchedAt` unused | `grep -rn fetchedAt src` (only the JSON itself) |
| Image headers | `curl -sI 'https://slotab.org/_next/image?url=%2Flogos%2Fslotab-roundel.png&w=48&q=75' \| grep -i cache-control` |
| Optimized images on home | `curl -s https://slotab.org/ \| grep -o '/_next/image?url=[^"&]*' \| sort -u \| wc -l` |
| Duplicate donor | `curl -s https://slotab.org/membership \| grep -o 'Sofia &amp; Nathaniel' \| wc -l` (2 today) |
| Build-time "today" | `HofThermometer.tsx:35-44`; `page.tsx:68`; `campaign.ts:32` |
| Lint | `npm run lint` |
| Status doc size | `wc -c docs/project-status.md` |
