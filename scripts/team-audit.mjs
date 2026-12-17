#!/usr/bin/env node
// Team page completeness audit for the SLOTAB site.
//
// Reports what each team page is still missing — coach bios, squad
// portraits, action shots, liaisons, rosters, captains, wishlists — and writes the result to
// `docs/team-page-gaps.md` so the board has one list to work from.
//
// It also tracks the candid photo drive (#297): how many informal athlete
// shots and staff shots each team has. Those two columns are counted but do
// not decide "Fully complete": a page reads fine without them (the section
// hides), and they are a collection effort, not a page requirement.
//
// WHY THIS EXISTS: /teams/cross-country is the reference page (decisions
// #108, #109) — head coaches with roles and bios, assistants listed, a
// labelled squad portrait, and action shots only in the action slots. The
// other pages should reach the same bar. The gaps are all *content* the
// board has to supply, not code, so they need tracking between meetings
// rather than fixing in a commit.
//
// The two large programs (football, track & field) are deliberately held to
// a lower bar and reported separately: football is a three-level program and
// track & field spans ~18 events with a 10-coach staff, so neither fits the
// single-squad template. See decision #110.
//
// USAGE
//   node scripts/team-audit.mjs            # print the report
//   node scripts/team-audit.mjs --write    # also regenerate docs/team-page-gaps.md
//   npm run team-audit -- --write

import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { photoKind, isActionKind } from "./lib/photo-kinds.mjs";

const TEAM_DIR = "src/app/data/teams";
const CANDIDS = JSON.parse(readFileSync("src/app/data/candids.json", "utf8")).photos ?? [];
const OUT = "docs/team-page-gaps.md";

/** Held to a lower bar — too large/complex for the single-squad template. */
const LARGE_PROGRAMS = new Set(["football", "track-field"]);

/** Programs that field more than one squad on a single page, and the squads
 *  we expect a portrait for. A squad listed here with no matching entry in
 *  `teamPhotos` is reported as a missing photo rather than silently omitted.
 *  Match is on the `label`. */
const EXPECTED_SQUADS = {
  football: ["Varsity", "JV", "Frosh"],
  "girls-volleyball": ["Varsity", "JV", "Frosh"],
  "cross-country": ["Boys", "Girls"],
  "track-field": ["Boys", "Girls"],
};

/** The only fields a roster row may carry. Publishing is cleared for
 *  athletes' names and grade levels (AD, 2026-09-29) and the board chose to
 *  publish exactly that — so a jersey number, position or student ID in a
 *  team file is a violation even though TeamPage would not render it. */
const ROSTER_FIELDS = new Set(["name", "year", "squad"]);

/** Anything but game action sitting in an action slot (#108): a posed
 *  `-team-` portrait, or a `-candid-` / `-staff-` shot (#297). The kind is
 *  read from the filename marker; see scripts/lib/photo-kinds.mjs. */
const notAction = (p) => typeof p === "string" && !isActionKind(p);

function loadTeams() {
  return readdirSync(TEAM_DIR)
    .filter((f) => f.endsWith(".json"))
    .sort()
    .map((f) => JSON.parse(readFileSync(join(TEAM_DIR, f), "utf8")));
}

function assess(t) {
  const heads = t.headCoaches ?? (t.headCoach ? [t.headCoach] : []);
  const portraits =
    t.teamPhotos ?? (t.teamPhoto ? [{ photo: t.teamPhoto }] : []);
  // Gallery entries are either a bare path or { photo, caption } — normalise
  // to paths, or `notAction` silently passes an object and the "no posed
  // portraits in action slots" rule (#108) stops catching anything.
  const gallery = (t.gallery ?? []).map((g) =>
    typeof g === "string" ? g : g.photo,
  );
  const liaisons = (t.liaisons ?? []).filter(
    (l) => l.name && !/TBD/i.test(l.name),
  );

  const roster = t.roster ?? [];
  const extraRosterFields = [
    ...new Set(
      roster.flatMap((r) => Object.keys(r).filter((k) => !ROSTER_FIELDS.has(k))),
    ),
  ];

  // Squads we expect a portrait for but don't have one for yet.
  const expected = EXPECTED_SQUADS[t.slug] ?? [];
  const haveLabels = new Set(
    portraits.map((p) => (p.label ?? "").toLowerCase()).filter(Boolean),
  );
  const missingSquads = expected.filter(
    (sq) => !haveLabels.has(sq.toLowerCase()),
  );

  // Candid photo drive (#297). Candids come only from the catalog; a staff
  // shot counts wherever the page shows it, since a posed staff group photo
  // (cross country's state-meet staff) rightly sits in teamPhotos.
  const tagged = CANDIDS.filter((c) => (c.teams ?? []).includes(t.slug));
  const candids = tagged.filter((c) => photoKind(c.photo) === "candid").length;
  const staffShots =
    tagged.filter((c) => photoKind(c.photo) === "staff").length +
    portraits.filter((p) => photoKind(p.photo) === "staff").length;

  return {
    slug: t.slug,
    name: t.name,
    large: LARGE_PROGRAMS.has(t.slug),
    missingSquads,
    // Content the board still owes us.
    missing: {
      "action hero": !t.heroPhoto,
      "action gallery": gallery.length === 0,
      "squad portrait": portraits.length === 0,
      "head coach": heads.length === 0,
      "coach bio": heads.length > 0 && heads.some((c) => !c.bio),
      "coach email": heads.length > 0 && heads.some((c) => !c.email),
      liaison: liaisons.length === 0,
      roster: roster.length === 0,
      captains: (t.captains ?? []).length === 0,
      wishlist: (t.wishlist ?? []).length === 0,
      candids: candids === 0,
      "staff shot": staffShots === 0,
    },
    // Rule violations — these are bugs, not missing content.
    violations: [
      ...(notAction(t.heroPhoto)
        ? [`heroPhoto is a ${photoKind(t.heroPhoto)} shot, not action (${t.heroPhoto})`]
        : []),
      ...gallery
        .filter(notAction)
        .map((g) => `gallery contains a ${photoKind(g)} shot, not action (${g})`),
      ...(extraRosterFields.length
        ? [
            `roster carries fields beyond name + grade (${extraRosterFields.join(", ")}) — strip them at intake`,
          ]
        : []),
      ...(roster.some((r) => !r.name || !String(r.year ?? "").trim())
        ? ["roster has a row missing a name or grade"]
        : []),
      ...(t.heroPhoto && t.heroPhoto === t.teamPhoto
        ? ["heroPhoto and teamPhoto are the same file (shows twice)"]
        : []),
    ],
    counts: {
      squads: portraits.length,
      coaches: heads.length,
      bios: heads.filter((c) => c.bio).length,
      assistants: (t.assistantCoaches ?? []).length,
      gallery: gallery.length,
      portraits: portraits.length,
      liaisons: liaisons.length,
      roster: roster.length,
      candids,
      staff: staffShots,
    },
  };
}

const teams = loadTeams().map(assess);
const standard = teams.filter((t) => !t.large);
const large = teams.filter((t) => t.large);

const FIELDS = [
  "action hero",
  "action gallery",
  "squad portrait",
  "head coach",
  "coach bio",
  "coach email",
  "liaison",
  "roster",
  "captains",
  "wishlist",
  "candids",
  "staff shot",
];

/** Tracked for the candid photo drive (#297), not part of "Fully complete". */
const DRIVE = new Set(["candids", "staff shot"]);

function table(rows) {
  const head = `| Team | ${FIELDS.map((f) => (DRIVE.has(f) ? `${f} †` : f)).join(" | ")} |`;
  const sep = `|---|${FIELDS.map(() => "---").join("|")}|`;
  const body = rows.map(
    (t) =>
      `| \`${t.slug}\` | ` +
      FIELDS.map((f) => (t.missing[f] ? "❌" : "✅")).join(" | ") +
      " |",
  );
  return [head, sep, ...body].join("\n");
}

const complete = standard.filter(
  (t) => !FIELDS.some((f) => !DRIVE.has(f) && t.missing[f]),
);
const tally = Object.fromEntries(
  FIELDS.map((f) => [f, standard.filter((t) => t.missing[f]).length]),
);
const violations = teams.filter((t) => t.violations.length);

const lines = [];
lines.push("# Team page gaps");
lines.push("");
lines.push(
  "**Generated — do not edit by hand.** Re-run `npm run team-audit -- --write` after adding photos or coach info.",
);
lines.push("");
lines.push(
  "`/teams/cross-country` is the reference page (decisions #108, #109): head coaches with roles and bios, assistants listed, a labelled squad portrait, and action shots only in the action slots. Everything below is content the board supplies — no code change is needed for any of it.",
);
lines.push("");
lines.push(
  "**Rosters are name + grade only** (AD approval 2026-09-29, decision #235). Strip jersey numbers, positions and student IDs at intake; the audit flags any that reach a team file.",
);
lines.push("");
lines.push(
  "**Candids and staff shots** (decision #297) are informal photos: athletes off the field, and coaches, the AD and trainers. They live in `src/app/data/candids.json`, and each needs a recorded clearance before it goes up (`docs/candid-photo-drive.md`). The two † columns track that collection drive and do not count toward *Fully complete*.",
);
lines.push("");
lines.push(`## Standard teams (${standard.length})`);
lines.push("");
lines.push(table(standard));
lines.push("");
lines.push("† Candid photo drive (#297): tracked, not required for *Fully complete*.");
lines.push("");
lines.push("### What's missing, by count");
lines.push("");
for (const [f, n] of Object.entries(tally).sort((a, b) => b[1] - a[1])) {
  lines.push(
    `- **${f}**${DRIVE.has(f) ? " †" : ""} — missing on ${n} of ${standard.length} teams${n === 0 ? " ✅" : ""}`,
  );
}
lines.push("");
if (complete.length) {
  lines.push(
    `Fully complete: ${complete.map((t) => `\`${t.slug}\``).join(", ")}`,
  );
} else {
  lines.push("No standard team is fully complete yet.");
}
lines.push("");
lines.push("### Per team");
lines.push("");
for (const t of standard) {
  const miss = FIELDS.filter((f) => !DRIVE.has(f) && t.missing[f]);
  const drive = FIELDS.filter((f) => DRIVE.has(f) && t.missing[f]);
  lines.push(
    `- \`${t.slug}\` — ${miss.length ? `needs **${miss.join("**, **")}**` : "complete ✅"}` +
      (drive.length ? ` · photo drive: no ${drive.join(", no ")}` : "") +
      ` _(${t.counts.coaches} head coach${t.counts.coaches === 1 ? "" : "es"}, ` +
      `${t.counts.assistants} assistant${t.counts.assistants === 1 ? "" : "s"}, ` +
      `${t.counts.gallery} action shot${t.counts.gallery === 1 ? "" : "s"}, ` +
      `${t.counts.portraits} portrait${t.counts.portraits === 1 ? "" : "s"}, ` +
      `${t.counts.candids} candid${t.counts.candids === 1 ? "" : "s"}, ` +
      `${t.counts.staff} staff shot${t.counts.staff === 1 ? "" : "s"}, ` +
      `${t.counts.roster} on roster)_`,
  );
}
lines.push("");
lines.push(`## Large programs (${large.length}) — held to a lower bar`);
lines.push("");
lines.push(
  "Football is a three-level program and track & field spans ~18 events with a large staff, so neither fits the single-squad template. Listed for visibility only; not counted above.",
);
lines.push("");
lines.push(table(large));
lines.push("");
lines.push("## Department-wide staff shots");
lines.push("");
const deptStaff = CANDIDS.filter(
  (c) => photoKind(c.photo) === "staff" && !(c.teams ?? []).length,
);
lines.push(
  deptStaff.length
    ? `${deptStaff.length} in \`candids.json\` with no team (the AD, athletic trainers): ${deptStaff.map((c) => `\`${c.photo.split("/").pop()}\``).join(", ")}.`
    : "None yet. The AD and the athletic trainers serve every team, so their photos are named `cathletics-staff-<moment>.jpg` and go in `candids.json` with no team.",
);
lines.push("");
lines.push("## Missing squad photos");
lines.push("");
const squadGaps = teams.filter((t) => t.missingSquads.length);
if (squadGaps.length === 0) {
  lines.push("None — every multi-squad program has a portrait for each squad.");
} else {
  lines.push(
    "Multi-squad programs show one captioned portrait per squad. These squads have no photo in `public/photos` yet — drop them through `photo-inbox/` and add a `teamPhotos` entry:",
  );
  lines.push("");
  for (const t of squadGaps) {
    lines.push(
      `- \`${t.slug}\` — missing **${t.missingSquads.join("**, **")}** _(has ${t.counts.squads})_`,
    );
  }
}
lines.push("");
lines.push("## Rule violations");
lines.push("");
if (violations.length === 0) {
  lines.push(
    "None. No posed portrait, candid or staff shot is sitting in an action slot, no page shows the same photo twice, and every roster is name + grade only.",
  );
} else {
  for (const t of violations) {
    for (const v of t.violations) lines.push(`- \`${t.slug}\` — ${v}`);
  }
}
lines.push("");

const doc = lines.join("\n");

if (process.argv.includes("--write")) {
  writeFileSync(OUT, doc + "\n");
  console.log(`Wrote ${OUT}`);
}

// Console summary — the same data, shorter.
console.log(`\nStandard teams: ${standard.length}   Large programs: ${large.length}`);
console.log(`Fully complete: ${complete.length}/${standard.length}\n`);
for (const [f, n] of Object.entries(tally).sort((a, b) => b[1] - a[1])) {
  const bar = "█".repeat(n).padEnd(standard.length, "·");
  console.log(`  ${f.padEnd(16)} ${bar} ${n} missing${DRIVE.has(f) ? "  (photo drive, #297)" : ""}`);
}
if (squadGaps.length) {
  console.log(`\nMissing squad photos:`);
  for (const t of squadGaps)
    console.log(`   ${t.slug}: ${t.missingSquads.join(", ")}`);
}
if (violations.length) {
  console.log(`\n⚠  ${violations.length} team(s) with rule violations:`);
  for (const t of violations)
    for (const v of t.violations) console.log(`   ${t.slug}: ${v}`);
} else {
  console.log("\n✓ No rule violations — only action shots in action slots, rosters name + grade only.");
}
console.log("");
