// Other coverage of Tiger teams, shown beside the newsletter recaps on /news
// and on team pages (decision #299). The newsletter stays the backbone; this
// file adds what parents would otherwise have to hunt for.
//
// Two kinds of entry, and the difference matters:
//   link: someone else's story. We keep the outlet's headline, the date and
//         the URL, never the article text. The page sends readers there.
//   note: a fact we restate in SLOTAB's own words, with a link to where it
//         came from. Used for public records with no story attached, such as
//         the CIF Central Section's academic team awards (a PDF).
//
// A person approves every entry. Most arrive through the Monday review issue
// (`.github/workflows/news-sources.yml`), the rest by hand at /admin →
// "Also in the News". `npm run check-data` enforces the rules below
// (allowed sites, no article text on links, known team slugs).

import data from "./news-sources.json";
import type { NewsIssue } from "./athletics-news";

export type SourceItem = {
  /** Publication date, YYYY-MM-DD. */
  date: string;
  kind: "link" | "note";
  /** "KSBY", "Expressions", "TNN", "CIF Central Section"… */
  outlet: string;
  /** link: the outlet's own headline. note: our short heading. */
  headline: string;
  url: string;
  /** note only: the fact, in SLOTAB's words. */
  body?: string;
  teams?: string[];
  media?: "article" | "video";
};

export type FollowLink = { name: string; url: string; about: string };

/** "Where to follow the Tigers": the standing list at the foot of /news. */
export const FOLLOW_LINKS: FollowLink[] = data.follow as FollowLink[];

/** Newest first. */
export const SOURCE_ITEMS: SourceItem[] = [...(data.items as SourceItem[])].sort(
  (a, b) => b.date.localeCompare(a.date),
);

const DAY = 24 * 60 * 60 * 1000;
const dayNumber = (date: string) => Date.parse(`${date}T00:00:00Z`) / DAY;

/** Files each item under a newsletter week. An issue is dated the Sunday it
 *  went out and the page calls it "Week of <that Sunday>", so an item belongs
 *  to the newest issue dated on or before it. Anything a full week or more
 *  past the newest issue (a holiday with no newsletter) goes in `since`
 *  instead, so it isn't filed under a week it doesn't belong to. Items older
 *  than every issue are left off /news; their team pages still show them. */
export function sourcesByIssue(issues: NewsIssue[]): {
  since: SourceItem[];
  byIssue: Map<string, SourceItem[]>;
} {
  const dates = issues.map((i) => i.date).sort((a, b) => b.localeCompare(a));
  const since: SourceItem[] = [];
  const byIssue = new Map<string, SourceItem[]>();
  for (const item of SOURCE_ITEMS) {
    const home = dates.find((d) => d <= item.date);
    if (!home) continue;
    if (home === dates[0] && dayNumber(item.date) - dayNumber(home) >= 7) {
      since.push(item);
      continue;
    }
    byIssue.set(home, [...(byIssue.get(home) ?? []), item]);
  }
  return { since, byIssue };
}

/** A team's outside coverage from about the last six months, newest first.
 *  The team page heads it "this season", so last year's links drop off. */
export function recentSourcesForTeam(
  slug: string,
  limit = 3,
  maxAgeDays = 183,
): SourceItem[] {
  const cutoff = Date.now() / DAY - maxAgeDays;
  return SOURCE_ITEMS.filter(
    (i) => i.teams?.includes(slug) && dayNumber(i.date) >= cutoff,
  ).slice(0, limit);
}

/** Internal links ("/watch") stay in the tab; outside ones open a new one. */
export function isExternal(url: string): boolean {
  return /^https?:\/\//.test(url);
}
