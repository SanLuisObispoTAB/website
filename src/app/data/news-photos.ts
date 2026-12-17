// Photos for Tiger News: two per week on /news, and the second photo in the
// weekly update email (decision #300). Erik: "people like photos!"
//
// The pool for a team is its own page's action shots, `heroPhoto` first and
// then the `gallery`, the same photos its page already shows (#108: action
// slots hold action shots). Posed `-team-` portraits are left out, as they
// are from every news teaser. A team with no action shot simply gets no
// photo, and the week falls through to its next team.
//
// Photos come from these imports, never from listing `public/photos` at
// runtime: reading `public/` from a server function makes Vercel bundle the
// whole library into it (the 57 MB problem, #284).

import teamsData from "./teams.json";
import baseball from "./teams/baseball.json";
import boysBasketball from "./teams/boys-basketball.json";
import boysSoccer from "./teams/boys-soccer.json";
import boysSwimDive from "./teams/boys-swim-dive.json";
import boysWaterPolo from "./teams/boys-water-polo.json";
import boysWrestling from "./teams/boys-wrestling.json";
import cheer from "./teams/cheer.json";
import competitiveCheer from "./teams/competitive-cheer.json";
import crossCountry from "./teams/cross-country.json";
import dance from "./teams/dance.json";
import flagFootball from "./teams/flag-football.json";
import football from "./teams/football.json";
import girlsBasketball from "./teams/girls-basketball.json";
import girlsGolf from "./teams/girls-golf.json";
import girlsSoccer from "./teams/girls-soccer.json";
import girlsSwimDive from "./teams/girls-swim-dive.json";
import girlsTennis from "./teams/girls-tennis.json";
import girlsVolleyball from "./teams/girls-volleyball.json";
import girlsWaterPolo from "./teams/girls-water-polo.json";
import girlsWrestling from "./teams/girls-wrestling.json";
import stunt from "./teams/stunt.json";
import trackField from "./teams/track-field.json";
import winterCheer from "./teams/winter-cheer.json";
import { TEAM_PHOTO_BY_SLUG } from "./team-photos";
import type { NewsIssue } from "./athletics-news";

type GalleryEntry = string | { photo: string };
type TeamPhotos = { slug: string; heroPhoto?: string; gallery?: GalleryEntry[] };

const TEAM_FILES: TeamPhotos[] = [
  baseball, boysBasketball, boysSoccer, boysSwimDive, boysWaterPolo,
  boysWrestling, cheer, competitiveCheer, crossCountry, dance, flagFootball,
  football, girlsBasketball, girlsGolf, girlsSoccer, girlsSwimDive,
  girlsTennis, girlsVolleyball, girlsWaterPolo, girlsWrestling, stunt,
  trackField, winterCheer,
];

/** A posed squad portrait, by the library's naming convention — the same
 *  test `team-audit` and the email draft use. */
export function isPortrait(path: string): boolean {
  return /-team[-.]/i.test(path);
}

const POOL = new Map<string, string[]>();
for (const t of TEAM_FILES) {
  const gallery = (t.gallery ?? []).map((g) => (typeof g === "string" ? g : g.photo));
  const all = [t.heroPhoto, TEAM_PHOTO_BY_SLUG[t.slug], ...gallery].filter(
    (p): p is string => Boolean(p) && !isPortrait(p as string),
  );
  POOL.set(t.slug, [...new Set(all)]);
}

/** A team's action shots, best first. Empty when it has none. */
export function actionPhotosFor(slug: string): string[] {
  return POOL.get(slug) ?? [];
}

type TeamEntry = { slug: string; name: string; gender?: string };
const TEAMS = teamsData.teams as TeamEntry[];

/** "Girls Volleyball" where the gender tells two squads apart, plain
 *  "Football" or "Softball" where it doesn't. */
export function teamLabel(slug: string): string {
  const t = TEAMS.find((x) => x.slug === slug);
  if (!t) return slug;
  const shared = TEAMS.filter((x) => x.name === t.name).length > 1;
  return shared && t.gender ? `${t.gender} ${t.name}` : t.name;
}

export type NewsPhoto = { photo: string; slug: string; label: string };

/** "Basketball" for both basketball squads: two photos of one sport side by
 *  side read as one story told twice. */
export function sportOf(slug: string): string {
  return TEAMS.find((x) => x.slug === slug)?.name ?? slug;
}

/** Up to `perIssue` photos for each issue, of different teams in that week's
 *  recaps, in the newsletter's order, preferring different sports. No photo
 *  appears twice on the page: weeks are filled newest first, and a team that
 *  is in the news every week moves through its gallery instead of repeating
 *  its hero shot. */
export function photosForIssues(
  issues: NewsIssue[],
  perIssue = 2,
): Map<string, NewsPhoto[]> {
  const used = new Set<string>();
  const out = new Map<string, NewsPhoto[]>();
  for (const issue of issues) {
    const picks: NewsPhoto[] = [];
    const slugs = [...new Set(issue.items.flatMap((i) => i.teams ?? []))];
    // First pass: one photo per sport. Second: any team still unpicked.
    for (const sameSportOk of [false, true]) {
      for (const slug of slugs) {
        if (picks.length >= perIssue) break;
        if (picks.some((p) => p.slug === slug)) continue;
        if (!sameSportOk && picks.some((p) => sportOf(p.slug) === sportOf(slug))) continue;
        const photo = actionPhotosFor(slug).find((p) => !used.has(p));
        if (!photo) continue;
        used.add(photo);
        picks.push({ photo, slug, label: teamLabel(slug) });
      }
    }
    out.set(issue.date, picks);
  }
  return out;
}
