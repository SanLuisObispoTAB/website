# SLOTAB website — instructions for Claude

This is the Next.js static site for the San Luis Obispo Tiger Athletic
Booster Club (slotab.org). Auto-deploys to Vercel on push to `main`.
See `README.md` for build/run, and `docs/project-status.md` for the
living state of decisions, backlog, and pending external inputs.

## Always keep `docs/project-status.md` current

This is the single most important convention for working on this repo.
The status doc is the board's source of truth between meetings — every
decision, every shipped chunk, every external blocker lives there.
After **every** substantive change you ship:

1. **Append a row to the Decisions Log** with today's date, a sequential
   `#`, a one-line summary that explains *why* (not just *what*), and
   the owner. Never edit prior rows.
2. **Move done items** from the *Active Backlog* sections to the *Built*
   block at the bottom (or mark them ✅ in place if they have history
   worth preserving). Update status emoji: ✅ done · 🟡 in progress ·
   🔴 blocked · ⏳ deferred · ❌ removed.
3. **Refresh External Inputs Pending** — strike through resolved rows
   with a date and a one-line "what unblocked it"; add new rows for
   anything new the change surfaced.
4. **Update the `Last updated:` line** at the top of the doc with
   today's date and a short parenthetical of what landed.
5. **Add a session narrative** if the work spans more than 2-3
   decisions in a sitting. Follow the existing `## 2026-05-13 / 14
   session` pattern: short subsections per area with bullets that
   include filenames, decision numbers, and the *narrative* of how the
   work landed (not just outcomes).
6. **Commit the doc update in the same commit** as the code change when
   the change is small. For larger sessions, a separate
   `docs: status update — <thing>` commit after the work commits is
   fine.

If the user has to ask you whether you updated this doc, you missed
the convention.

## External Inputs rows are DATED CLAIMS, not facts

This is the rule that was missing, and its absence cost three wrong
statements to the board in one sitting (decision #189).

The Decisions Log and *External Inputs Pending* look alike and behave
nothing alike:

- A **Decisions Log** row is **history**. "On 21 Aug we chose X" is true
  forever. Append-only is exactly right for it.
- An **External Inputs Pending** row is a **claim about the current state
  of something outside this repo** — a Vercel environment variable, a
  Square dashboard setting, whether a coach has replied. It is true on the
  day it is written and can be false an hour later, and *nothing in this
  repo will notice*.

So:

- **Never cite an External Inputs row as present-tense fact.** It tells you
  what was true when someone last looked. Before repeating it — in a commit
  message, a PR body, the `Last updated:` line, or to the user — either
  re-verify it or say "as of `<date>`, unverified".
- **Every row carries an as-of date and a "how to check now"** — the
  command, URL, or page that answers it authoritatively. A row that asserts
  a blocker without saying how to confirm it is how a stale row survives.
- **Check the repo before believing the doc.** The `RESEND_API_KEY` row
  that went stale was contradicted by `src/app/api/cron/weekly-report/`,
  which had been sitting in this repo using the same mailer for two days.
  A grep would have caught it.
- **If the check can be automated, build it and point the row at it.**
  `/board` reads the four notification variables and reports 🔴/🟡/✅
  (`lib/notification-config.ts`, #188). That readout cannot go stale,
  because it *is* the state. Prefer building one of those over writing a
  more carefully worded row.
- **Suspect any row older than the work around it.** If a row was written
  with decision #177 and #180 shipped the same week, assume #180 may have
  moved it and go and look.

## Other conventions worth knowing

- **Photo naming**: `<b|g|c><sport>-<descriptor>.jpg`. `b/g/c` =
  boys/girls/co-ed. Convention: `bfball`, `gvball`, `bbball` =
  basketball, `bbaseball` = baseball (`bball` was needed for
  basketball so baseball took a longer prefix), `wpolo`, `XC`, etc.
  Resize new photos to 1200px wide / 82% JPEG quality / metadata
  stripped via `magick <src> -resize 1200x\\> -quality 82 -strip <dst>`.
  **A marker word after the sport names the kind** (decision #297):
  none = game action, `-team-` = posed squad portrait, `-candid-` =
  informal with any athlete identifiable (`gswim-candid-pool-float.jpg`),
  `-staff-` = coaches, the AD, trainers with no athlete in frame
  (`cXC-staff-state-2025.jpg`; department-wide staff:
  `cathletics-staff-<moment>.jpg`). Describe the moment, never a
  student's name: filenames are public and git keeps them. The scripts
  read the kind through `scripts/lib/photo-kinds.mjs`.
- **Candids and staff shots live in `src/app/data/candids.json`**
  (#297, #298), one catalog tagged by team slug like Athletics News, not
  in the team files. They render as "Off the Field" on each tagged team
  page (hidden when empty); other features get them from
  `src/app/data/candids.ts` (`candidsFor(slug, kind?)`,
  `departmentStaffPhotos()`). **Every entry needs `cleared`** (who
  approved it, and when): candids show minors, the head coach clears each
  one, and `check-data` fails without the record. Clear a photo *before*
  importing it, because everything in `public/photos/` is served by URL.
  Rules, the request to families, and the open questions:
  `docs/candid-photo-drive.md`.
- **Girls and boys get even photo time over a season** (decision #303).
  Erik: *"do your best to keep the number of girls vs boys photos
  balanced, at least over the course of a season."* The Tiger News picker
  (`photosForIssues` in `src/app/data/news-photos.ts`) keeps a tally per
  season and gives each week's first photo to the side that is behind; the
  update email pairs a girls' lead with a boys' second photo and the
  reverse. Whose photo it is comes from the filename's first letter
  (`photoSide()`, mirrored in `scripts/lib/photo-kinds.mjs`), so the
  `b|g|c` prefix matters. Neither can balance photos that don't exist:
  `npm run photo-usage` prints each season's girls and boys action shots
  and names the teams most in need. Check it before asking for photos,
  and ask the short side's teams first. Any new feature that picks
  photos across teams should use the same tally.
- **Photos never go through Vercel's image optimizer** (decision #304).
  Its free Cache Reads meter counts 8 KB units, not requests, and we hit
  100%. `npm run build` first runs `scripts/image-variants.mjs`, which
  writes 480/828/1600px WebP copies to `public/img/` (gitignored), and
  `src/lib/image-loader.ts` points `next/image` at them. Use `next/image`
  as normal, with an accurate `sizes`. Build with `npm run build`, not bare
  `next build`, or every photo 404s. Widths and skipped folders live in
  `src/lib/image-variants.json`; each width adds to every deployment's
  storage (#278). In a carousel, mount only the slides shown so far plus
  the next: stacked slides all count as on screen, so lazy loading does
  not hold them back.
- **New photos go through `photo-inbox/`** (gitignored), not straight
  into `public/photos/`. Drop files there, then `npm run photo-intake`
  to audit (dup-check, name-convention check, dims),
  `npm run photo-intake -- --rename` to interactively rename misnamed
  drops (suggests sport + gender), and
  `npm run photo-intake -- --process` to resize the ready ones into
  `public/photos/`. See `photo-inbox/README.md` and
  `scripts/photo-intake.mjs` (decisions #77, #78).
- **Decap CMS** is at `/admin` — collections in `public/admin/config.yml`.
  Any new editable data file needs a matching collection there.
- **Custom worktrees** live under `.claude/worktrees/`. Commit from
  the worktree; push with `git push origin HEAD:main` (the worktree
  branch tracks `origin/main`, so a fast-forward push is the standard
  ship path).
- **Cron commits** to `weekly-events.json` and similar happen from the
  GitHub Actions workflow. If `git push` is rejected, fetch + rebase —
  don't force.
- **Indexing is host-aware** as of the 2026-08-11 cutover (decision #100).
  The blanket `robots: noindex` is gone from `src/app/layout.tsx`; instead
  `src/proxy.ts` sets `X-Robots-Tag: noindex` for any Host that isn't in
  `INDEXABLE_HOSTS` (`slotab.org`, `www.slotab.org`). Keep it that way —
  the `slotab.ravens-peak-consulting.com` alias still serves the site for
  the SLOHS firewall and must not be indexed as a duplicate. Add any new
  canonical host to that set.
- **Creating a team page** (decisions #74, #79): add
  `src/app/data/teams/<slug>.json` (mirror an existing one — `heroPhoto`
  = action shot, `teamPhoto` = posed portrait, `gallery` = array of extra
  action shots, one `"Liaison TBD"` placeholder so the quick-facts band
  isn't empty; omit roster/coach/wishlist — those sections self-hide),
  a thin route `src/app/teams/<slug>/page.tsx`, and flip `hasPage: true`
  in `teams.json`. The nav dropdown, home carousel, and `/teams` index
  all pick it up **automatically** — no manual menu edit. The nav lists
  only in-season teams (upcoming Fall during summer) via
  `src/app/data/seasons.ts`. Convention: a team with a posed team photo
  should have a page; show its action shots in the `gallery`.
- **Action slots take action shots only** (decision #108). `heroPhoto`
  and `gallery` are for real in-game photos; posed squad portraits go in
  `teamPhoto`/`teamPhotos`, and candid or staff shots in `candids.json`
  (#297; `check-data` keeps all of them out of the action slots).
  **If a team has no action shot, leave the slot empty** — `gallery`
  empty hides the whole "In Action" section, and an empty `heroPhoto`
  renders a plain black band (the `.slotab-team-hero.no-photo` rule,
  needed because the hero text is white and would vanish over the
  cream page). Never put a `-team-`
  portrait in an action slot to fill space, and never use the same file
  for `heroPhoto` and `teamPhoto` — that shows one photo twice. Audit
  with: `grep -l '"heroPhoto".*-team' src/app/data/teams/*.json`.
- **`npm run team-audit`** reports what every team page is still missing
  (coach bios, squad portraits, action shots, liaisons) and flags posed
  portraits sitting in action slots. Run it with `-- --write` to
  regenerate `docs/team-page-gaps.md`, and **re-run it after adding any
  team photo or coach info** — the doc is generated, never hand-edited.
  `/teams/cross-country` is the reference page. Football and track &
  field are held to a lower bar (`LARGE_PROGRAMS` in the script): a
  three-level program and an ~18-event program don't fit the
  single-squad template. Multi-squad expectations live in
  `EXPECTED_SQUADS` — add a slug there and the missing squads get
  tracked automatically.
- **"Notify me" update emails** (decision #289). Subscribers live in a
  **Resend segment** (`RESEND_SEGMENT_ID`). **Never put a subscriber address
  in this repo**: it is public, and git history is permanent. Signup is double
  opt-in (`/api/notify/subscribe` emails a link; `/notify/confirm` adds the
  address). The weekly teaser is sent by a board member from
  `/board/notify`, which drafts it from the newest Tiger News week. It is
  deliberately not automatic. The Monday Tiger News cloud task only *reminds*:
  its push notification ends with "Update email ready" and the link once a new
  week deploys (#294). Keep it a reminder, never a send. The email markup is
  `src/lib/notify-email.ts`,
  pure so the board preview and the real send share it. On the live site the
  signup (footer, `/notify`, pop-up) only renders when the four variables
  are set. **The list uses its own key, `RESEND_FULL_ACCESS_KEY`** (#291):
  `RESEND_API_KEY` is Sending access only, which is right for donation mail
  and which Resend refuses for contacts, segments and broadcasts. Don't
  "simplify" them into one key; previews always show it (`notifySignupVisible`,
  `lib/notify-config.ts`). The **sign-up pop-up** (#290,
  `components/NotifyPopup.tsx`) waits for the cookie banner to be answered,
  and remembers its answer in the `slotab_notify` cookie **only with
  consent**. Without consent it forgets on the next visit. That is Erik's
  rule, so don't "fix" it with localStorage. Keep it off payment and board
  pages (`QUIET_PATHS`).
- **The Treasurer's donation report lives at `/board/square-report`**, inside
  the password-gated Board Hub — not a CLI script, because the person who needs
  it is a volunteer Treasurer who will not run `node`. Pick a date range, read
  the per-designation table (gross · 75% team · 25% general), download CSV.
  It exists because **Trina reconciles from a QuickBooks connector, and those
  post a daily summary with no line detail** — so the sport a donor chose never
  reaches her ledger. Logic is in `src/lib/square-report.ts`; it keys on
  `metadata.designation` / `.level` / `.sports`, never the line item name, and
  excludes abandoned checkouts and anything tagged `metadata.test`. The CSV
  route under `/api/board/` **checks the session itself** — the proxy only gates
  paths starting with `/board`. See decisions #161 and #169.
- **`npm run photo-usage`** audits `public/photos` as a library: which
  photos nothing references, which are **the same image under two
  filenames** (16x16 grayscale signature, so it catches re-crops and
  re-exports), and whether any one page shows a photo twice. **Run it
  after every photo import** — `photo-intake`'s duplicate check is
  byte-based and will happily let a re-export of an existing photo in
  under a new name. That is exactly how six pages ended up showing the
  same shot twice in #111, and how a *basketball* huddle got imported as
  `ctrack-action-2023.jpg` (decision #112). Photos already in the library
  but unused are common — check the unused list before importing
  anything new.
- **Combined teams** (cross country runs boys + girls as one program):
  use `headCoaches: [...]` with a `role` on each ("Head Coach — Boys")
  and `teamPhotos: [{photo, label}]` with a label per squad. Both plural
  forms override their singular counterparts (`headCoach`, `teamPhoto`),
  which stay in place for the 18 single-squad teams.
- **Only `football.json` has a Decap collection.** The other 18 team
  JSONs are code-edit-only — the board cannot edit them at `/admin`.
  Worth fixing if a board member asks to edit a team page themselves.
- **No comms-channel features on team pages** — Home Campus is the
  source of truth for game schedules and changes (decision #40).
- **Athletics News** (`/news`, decision #255) comes from the "Athletics"
  section of the SLOHS weekly newsletter — a Sunday ParentSquare digest
  from `donotreply@parentsquare.com`. Data is
  `src/app/data/athletics-news.json` (editable at `/admin` → Athletics
  News), one entry per newsletter. **Paste paragraphs verbatim** — the
  page credits the school's words; only drop duplicate paragraphs and a
  team name run into itself ("Flag Football Flag Football…"). Tag each
  recap with its `teams` slugs so it reaches the team page. Keep
  `notices` on the newest week only. It is deliberately **not a
  scoreboard** — don't add a score field (#131, #193).
  **It updates itself** (#265, #288): a **cloud** scheduled task ("SLOTAB —
  weekly Tiger News import (cloud)", Mondays 10:23 AM Pacific, `trig_011S8u22oTH4Q21JwDCxL74h`,
  editable at claude.ai/code/routines) pulls the digest from Gmail, runs
  `npm run news-import -- <newsletter.txt>`, and merges its own PR once
  the checks pass. It replaced the Mac task, which only ran while the
  desktop app was awake. Routine weekly imports get no Decisions Log row. Never hand-write recaps into
  the JSON; feed the newsletter text to that script. When a new team
  name or opening style shows up, extend `TEAM_NAMES` in
  `scripts/import-athletics-news.mjs` and re-run, since re-running
  replaces the week.
- **"Also in the news"** (#299) is everyone else's coverage, kept apart from
  the newsletter in `src/app/data/news-sources.json` so the weekly import
  never touches it. A `link` stores outlet, headline, date and URL, **never
  the article's text**; a `note` is a fact in SLOTAB's own words with a
  source link (e.g. a CIF award PDF). **A person approves every entry:**
  the Monday workflow (`news-sources.yml`) only opens a GitHub issue of
  candidates, and closing it as completed publishes the ticked ones
  (`news-sources-apply.yml`). Don't make it publish on its own. Linkable
  sites, the sensitive-word filter and the team guesser live in
  `scripts/news-sources-lib.mjs`, shared by the gather script, the publish
  step and `check-data`. TNN is a link source again (#301, reversing #17);
  live video on `/watch` stays Hudl.
- **No carousel shows the same sport twice in a row** (#256). Any list
  of slides or team cards goes through `spreadBySport` in
  `src/app/data/spread-by-sport.ts` — don't hand-order to satisfy it.
- **/watch is the Hudl BlueFrame portal embed**, not a custom catalog.
  See decision #59. Don't recreate the custom catalog without the
  user explicitly asking for it back.
- **Centered text must not end on a short line** (decision #107). A
  centered block ending in fewer than ~4 words strands a word alone in
  the middle of an empty line. The rule is enforced in CSS, not per
  block: `.slotab-prose` gets `text-wrap: pretty`, and every centered
  container gets `text-wrap: balance` — see the *LINE BALANCING* block
  near the top of `src/app/slotab.css`. `text-wrap` inherits, so it's
  set on the container and new copy is covered automatically.
  **When you add a centered block, add its selector to that list**; the
  `[style*="text-align:center"]` selector already catches inline
  `style={{ textAlign: "center" }}`. CSS can't see phrase boundaries, so
  when specific words must never split (a date, a name, an address),
  join them with `&nbsp;` — `.slotab-mail-address` does this (#89).
- **A build that stops with `SecurityFatalError` means Next.js has a
  new advisory** (decisions #257, #279). Next's built-in check
  (`experimental.agentUpgrade`, on by default) stops `next build` and
  `next dev` **only when an AI agent runs them**, so Vercel keeps
  deploying while Claude and the Monday Tiger News task are blocked. Fix:
  `npm audit` names the affected range; bump `next` and
  `eslint-config-next` together, exact-pinned, to the newest patch on the
  current minor (`npm install --save-exact next@16.x.y
  eslint-config-next@16.x.y`), then build. Don't run the `next upgrade
  --agent=…` command the error suggests: it jumps to the latest release.
  Don't turn the check off either.
- **Fonts are self-hosted** (decision #272) in `src/app/fonts/` and loaded
  with `next/font/local` in `src/app/layout.tsx`. Don't switch back to
  `next/font/google`: its build-time fetch failed a production deploy
  (and `next dev` in #262). Manrope and JetBrains Mono list one variable
  file once per weight on purpose, so off-grid weights like 650 still
  snap the way they did on Google. A Vercel "deployment failed" email
  carrying the message *slotab: refresh weekly events* is a build
  failure, not a scraper failure — the Actions run will be green.
- **/watch Hudl venues**: streaming covers Holt Field (stadium), the Big
  Gym, and the baseball and softball fields — **not** the pool
  (confirmed 2026-08-11, decision #106). Coverage is also per-coach
  opt-in, so don't write copy promising every team is streamed.
