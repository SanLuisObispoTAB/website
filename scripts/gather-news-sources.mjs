#!/usr/bin/env node
// Gather this week's outside coverage of SLO High teams for review
// (decision #299). Runs Monday mornings from
// `.github/workflows/news-sources.yml`, which posts the result as a GitHub
// issue. Ticking items and closing the issue publishes them to
// `src/app/data/news-sources.json` (`scripts/apply-news-sources.mjs`).
//
//   node scripts/gather-news-sources.mjs [--days 8] [--body issue.md] [--json out.json]
//
// It reads only public RSS feeds, once a week, and keeps only the headline,
// outlet, date and link. The feeds carry whole articles (KSBY's does); the
// text is used to decide whether SLO High is mentioned and then dropped.
//
// Deliberately not here:
//   - CIF Central Section: its terms bar any "robot, spider, or other
//     automatic device", and the news is in PDFs anyway. By hand, in season.
//   - The Tribune: it blocks scripts. By hand, through a Google News search.
//   - Hudl and Instagram: no feed without a login. By hand.
// The issue lists all of those as a checklist under the automatic finds.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  SENSITIVE,
  SPORT,
  guessTeams,
  headlineKey,
  hostAllowed,
  mentionsSloHigh,
} from "./news-sources-lib.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DATA = path.join(ROOT, "src/app/data/news-sources.json");

/** needsSlo: the feed covers many schools, so SLO High must be mentioned.
 *  strictSlo: …and by name, not just "San Luis Obispo" (see the KSBY city feed).
 *  needsSport: the feed covers more than sports, so a sport must be named. */
const FEEDS = [
  {
    outlet: "Expressions",
    url: "https://slohsexpressions.com/category/health-and-sports/feed/",
    media: "article",
    needsSlo: false,
    needsSport: true,
  },
  {
    outlet: "TNN",
    url: "https://www.youtube.com/feeds/videos.xml?channel_id=UCXaQ-dg8puLPODUU5szes8Q",
    media: "video",
    needsSlo: false,
    needsSport: true,
    // Its daily show's description lists everything in the episode, sports
    // included, so match on the title alone or every episode qualifies.
    titleOnly: true,
  },
  {
    outlet: "KSBY",
    url: "https://www.ksby.com/sports/friday-night-highlights.rss",
    media: "video",
    needsSlo: true,
    needsSport: false,
    // Friday Night Highlights is football; its headlines rarely say so.
    defaultTeams: ["football"],
  },
  {
    outlet: "KSBY",
    url: "https://www.ksby.com/san-luis-obispo.rss",
    media: "article",
    needsSlo: true,
    needsSport: true,
    // City news: "San Luis Obispo" there is the city, and "track" or "dive"
    // turn up in road and harbor stories. The school must be named outright.
    strictSlo: true,
  },
  {
    outlet: "Santa Maria Times",
    url: "https://santamariatimes.com/search/?f=rss&t=article&c=sports/local/high-school&l=50&s=start_time&sd=desc&q=%22San+Luis+Obispo%22",
    media: "article",
    needsSlo: true,
    needsSport: false,
  },
];

const MAX_CANDIDATES = 40;
const UA = "SLOTAB-news-sources/1.0 (+https://slotab.org)";

// --- args -------------------------------------------------------------------
const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
};
const days = Number(opt("days", "8"));
if (!Number.isFinite(days) || days < 1 || days > 60) {
  console.error("--days must be a number from 1 to 60");
  process.exit(1);
}
const bodyOut = opt("body", null);
const jsonOut = opt("json", null);

// --- feed parsing (RSS 2.0 and Atom, no dependencies) -------------------------
const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
function clean(s = "") {
  return s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/<[^>]*>/g, " ")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&([a-z]+);/gi, (m, n) => ENTITIES[n.toLowerCase()] ?? m)
    .replace(/<[^>]*>/g, " ") // entity-escaped markup, once decoded
    .replace(/\s+/g, " ")
    .trim();
}
const tag = (block, name) =>
  block.match(new RegExp(`<${name}\\b[^>]*>([\\s\\S]*?)</${name}>`, "i"))?.[1] ?? "";

function parseFeed(xml) {
  const blocks = xml.match(/<(item|entry)\b[\s\S]*?<\/\1>/g) ?? [];
  return blocks.map((b) => {
    const href =
      b.match(/<link[^>]*rel="alternate"[^>]*href="([^"]+)"/i)?.[1] ??
      b.match(/<link[^>]*href="([^"]+)"/i)?.[1];
    return {
      title: clean(tag(b, "title")),
      link: clean(tag(b, "link")) || (href ? clean(href) : ""),
      date: clean(tag(b, "pubDate") || tag(b, "published") || tag(b, "dc:date") || tag(b, "updated")),
      text: clean(
        [tag(b, "description"), tag(b, "content:encoded"), tag(b, "media:description")].join(" "),
      ),
      categories: [...b.matchAll(/<category[^>]*>([\s\S]*?)<\/category>/gi)].map((m) => clean(m[1])),
    };
  });
}

/** Calendar day in Pacific time, YYYY-MM-DD. */
function pacificDay(d) {
  return d.toLocaleDateString("en-CA", { timeZone: "America/Los_Angeles" });
}

/** Tracking parameters off, so the same story is the same URL. */
function cleanUrl(raw) {
  try {
    const u = new URL(raw);
    for (const k of [...u.searchParams.keys()]) if (/^(utm_|fbclid|gclid)/i.test(k)) u.searchParams.delete(k);
    u.hash = "";
    return u.toString();
  } catch {
    return raw;
  }
}

/** Safe inside a markdown link label and in a public issue: no markup, no
 *  brackets that could break the link, no way to fake a marker comment. */
function md(s) {
  return s.replace(/[<>]/g, "").replace(/\[/g, "(").replace(/\]/g, ")").replace(/\s+/g, " ").trim();
}

// --- gather -----------------------------------------------------------------
const existing = JSON.parse(fs.readFileSync(DATA, "utf8"));
const seenUrls = new Set(existing.items.map((i) => cleanUrl(i.url)));
const seenHeads = new Set(existing.items.map((i) => headlineKey(i.headline)));
const since = Date.now() - days * 24 * 60 * 60 * 1000;

const candidates = [];
const failures = [];
let heldBack = 0;

for (const feed of FEEDS) {
  let xml;
  try {
    const res = await fetch(feed.url, {
      headers: { "User-Agent": UA, Accept: "application/rss+xml, application/atom+xml, text/xml" },
      signal: AbortSignal.timeout(20000),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    xml = await res.text();
  } catch (err) {
    failures.push(`${feed.outlet} (${new URL(feed.url).hostname}): ${err.message}`);
    continue;
  }
  const entries = parseFeed(xml);
  if (entries.length === 0) {
    failures.push(`${feed.outlet} (${new URL(feed.url).hostname}): answered, but no items in it`);
    continue;
  }
  for (const e of entries) {
    const when = Date.parse(e.date);
    if (!e.title || !e.link || Number.isNaN(when) || when < since) continue;
    const url = cleanUrl(e.link);
    if (!hostAllowed(url)) continue;
    const haystack = feed.titleOnly ? e.title : [e.title, e.text, ...e.categories].join(" ");
    if (feed.needsSlo && !mentionsSloHigh(haystack, { strict: feed.strictSlo })) continue;
    if (feed.needsSport && !SPORT.test(haystack)) continue;
    if (SENSITIVE.test(`${e.title} ${e.text}`)) {
      heldBack++;
      continue;
    }
    const key = headlineKey(e.title);
    if (seenUrls.has(url) || seenHeads.has(key)) continue;
    seenUrls.add(url);
    seenHeads.add(key);
    candidates.push({
      date: pacificDay(new Date(when)),
      kind: "link",
      outlet: feed.outlet,
      headline: md(e.title).slice(0, 200),
      url,
      teams: (() => {
        const guess = guessTeams(feed.titleOnly ? e.title : `${e.title} ${e.categories.join(" ")}`);
        return guess.length ? guess : (feed.defaultTeams ?? []);
      })(),
      media: feed.media,
    });
  }
}

candidates.sort((a, b) => b.date.localeCompare(a.date));
const list = candidates.slice(0, MAX_CANDIDATES);

// --- the review issue ---------------------------------------------------------
const fmt = (d) =>
  new Date(`${d}T12:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
const today = pacificDay(new Date());

const lines = [];
lines.push(
  `Outside coverage of SLO High teams from the last ${days} days, for **Also in the News** on [/news](https://slotab.org/news) and the team pages.`,
  "",
  "**To publish:** tick the links worth sending parents to, then **close this issue as completed**. A workflow adds the ticked ones to `src/app/data/news-sources.json` and the site redeploys in a few minutes. To add nothing, close it as *not planned*.",
  "",
  "Only the headline, outlet, date and link are stored, never the article. Team tags are a guess from the headline; fix them afterwards at [/admin](https://slotab.org/admin) → Also in the News.",
  "",
  `### Found automatically (${list.length})`,
  "",
);
if (list.length === 0) lines.push("_Nothing new this week._", "");
list.forEach((c, i) => {
  const tags = c.teams.length ? ` · _${c.teams.join(", ")}_` : " · _no team tag_";
  const kind = c.media === "video" ? " · video" : "";
  lines.push(`- [ ] **${c.outlet}** · ${fmt(c.date)} · [${c.headline}](${c.url})${kind}${tags} <!-- c:${i} -->`);
});
if (candidates.length > list.length)
  lines.push("", `_${candidates.length - list.length} older items not shown (the list stops at ${MAX_CANDIDATES})._`);
if (heldBack > 0)
  lines.push(
    "",
    `**${heldBack} held back** because the story also uses words like "died", "police" or "investigation". This issue is public, so they are not listed. If one is genuinely sports news, add it by hand at /admin.`,
  );
if (failures.length > 0) {
  lines.push("", "**Feeds that didn't answer this week** (their items are missing above):", "");
  for (const f of failures) lines.push(`- ${f}`);
}

const q = encodeURIComponent('"San Luis Obispo High" site:sanluisobispo.com when:7d');
lines.push(
  "",
  "### By hand (about 5 minutes)",
  "",
  "These can't be gathered by a script. Add anything worth linking at [/admin](https://slotab.org/admin) → Also in the News before closing this issue.",
  "",
  `- [ ] **SLO Tribune:** [this week's SLO High stories on Google News](https://news.google.com/search?q=${q}&hl=en-US&gl=US&ceid=US%3Aen). The Tribune blocks scripts; some stories are for subscribers.`,
  "- [ ] **Hudl:** [Game Recap videos](https://fan.hudl.com/slotigers) posted this week.",
  "- [ ] **TNN:** anything the feed missed on [the channel](https://www.youtube.com/channel/UCXaQ-dg8puLPODUU5szes8Q) (game streams sometimes post under a generic title).",
  "- [ ] **CIF Central Section, end of each season (Nov, Mar, May):** section titles, [academic team awards](https://www.cifcs.org/general/academicchamps) and milestones. These are PDFs, so restate the fact in our own words as a **note** with a link to the source.",
  "- [ ] **Team Instagram** (for news worth a link, not every post): @slohsathletics, @slohsfb, @slovolleyball, @slohsboyswaterpolo, @slohsgirlswaterpolo, @slohsbasketball, @slohsbaseball, @slohs.softball, @slohs.xc, @slohs_tf, @slohighstunt, @slohsboysswim, @slohsmenstennis. Not official, never link: @sloboysxc, @slohighbaseball.",
  "",
  `<sub>Gathered ${today} by \`scripts/gather-news-sources.mjs\` (decision #299). Feeds: ${FEEDS.map((f) => `${f.outlet} (${new URL(f.url).hostname})`).join(", ")}.</sub>`,
  "",
  `<!-- candidates:${Buffer.from(JSON.stringify(list)).toString("base64")} -->`,
);

const body = lines.join("\n");
if (bodyOut) fs.writeFileSync(bodyOut, body + "\n");
if (jsonOut) fs.writeFileSync(jsonOut, JSON.stringify(list, null, 2) + "\n");
if (!bodyOut && !jsonOut) console.log(body);
console.error(
  `gather-news-sources: ${list.length} candidate(s), ${heldBack} held back, ${failures.length} feed(s) failed` +
    (failures.length ? `\n  ${failures.join("\n  ")}` : ""),
);
