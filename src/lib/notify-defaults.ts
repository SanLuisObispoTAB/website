// A ready-to-send draft of this week's teaser, so the board edits rather than
// writes (#289).
//
// The site's weekly update is Tiger News (the Monday import, #265), so the
// draft is built from the newest issue: its first recap as the teaser, that
// team's action photo, a second team's photo after the text (#300), and a
// link to the week on /news. Anything else worth a teaser — a new team page,
// an event — is the same form with different words.
//
// Photos come from the curated team map, never from listing `public/photos`
// on disk: reading `public/` from a server function makes Vercel bundle the
// whole photo library into it (the 57 MB problem #284 fixed).

import {
  LATEST_ISSUE,
  formatIssueDateShort,
  issueAnchor,
  teaserText,
} from "../app/data/athletics-news";
import {
  FALLBACK_TEAM_PHOTO,
  TEAM_PHOTO_BY_SLUG,
  teamPhotoFor,
} from "../app/data/team-photos";
import {
  actionPhotosFor,
  isPortrait,
  photoSide,
  sportOf,
  teamLabel,
} from "../app/data/news-photos";
import type { Teaser } from "./notify-email";

export type PhotoOption = { path: string; label: string };

export type TeaserDraft = {
  subject: string;
  teaser: Teaser;
  photoOptions: PhotoOption[];
  /** What the draft was built from, shown above the form. */
  source: string;
};

/** Up to two sentences and ~300 characters: a teaser, not the recap. */
function shorten(text: string, max = 300): string {
  const flat = text.replace(/\s+/g, " ").trim();
  const sentences = flat.match(/[^.!?]+[.!?]+\s*/g) ?? [flat];
  let out = "";
  for (const s of sentences.slice(0, 2)) {
    if (out && (out + s).length > max) break;
    out += s;
  }
  out = out.trim() || flat;
  if (out.length <= max) return out;
  return `${out.slice(0, max - 1).replace(/\s+\S*$/, "")}…`;
}

function photoOptions(
  leadSlugs: string[],
  extra: { photo: string; slug: string }[] = [],
): PhotoOption[] {
  const seen = new Set<string>();
  const out: PhotoOption[] = [];
  const add = (path: string, label: string) => {
    if (seen.has(path)) return;
    seen.add(path);
    out.push({ path, label: isPortrait(path) ? `${label} · team portrait` : label });
  };
  for (const slug of leadSlugs) add(teamPhotoFor(slug), `${teamLabel(slug)} (in this week's news)`);
  // The drafted second photo may be a gallery shot rather than the team's
  // map photo; list it so the form can show it as chosen.
  for (const e of extra) add(e.photo, `${teamLabel(e.slug)} (in this week's news)`);
  for (const [slug, path] of Object.entries(TEAM_PHOTO_BY_SLUG)) add(path, teamLabel(slug));
  add(FALLBACK_TEAM_PHOTO, "Student section");
  return out;
}

export function defaultTeaserDraft(siteUrl: string): TeaserDraft {
  const issue = LATEST_ISSUE;
  if (!issue || issue.items.length === 0) {
    return {
      subject: "What's new at SLOTAB",
      source: "No Tiger News issue yet, so this is a blank draft.",
      teaser: {
        kicker: "SLOTAB",
        headline: "",
        body: "",
        photo: FALLBACK_TEAM_PHOTO,
        photoAlt: "SLO High student section",
        link: siteUrl,
        cta: "See what's new",
      },
      photoOptions: photoOptions([]),
    };
  }

  // Lead with the first recap whose team has an ACTION shot, so the photo and
  // the headline are the same team and the photo is a game, not a yearbook
  // portrait (house rule, #58/#85/#108). The newsletter's own order carries
  // no ranking, so nothing is lost by moving one recap up.
  const hasAction = (i: (typeof issue.items)[number]) =>
    Boolean(i.teams?.[0]) && !isPortrait(teamPhotoFor(i.teams![0]));
  const first = issue.items.find(hasAction) ?? issue.items[0];
  const rest = issue.items.filter((i) => i !== first);
  const leadSlug = first.teams?.[0];
  const others = rest.map((i) => i.heading);
  const named = others.slice(0, 3);
  const more = others.length - named.length;
  const also =
    named.length === 0
      ? ""
      : `\n\nAlso this week: ${named.join(", ")}${more > 0 ? ` and ${more} more` : ""}.`;
  const lead = leadSlug ? [leadSlug] : [];
  const leadSlugs = [...lead, ...rest.flatMap((i) => i.teams ?? [])];
  const leadPhoto = leadSlug ? teamPhotoFor(leadSlug) : FALLBACK_TEAM_PHOTO;

  // The second photo: the next team in the week with an action shot, never
  // the lead team again, and a different sport when the week has one, so
  // the email shows two stories rather than both basketball squads. Then the
  // other side from the lead: a girls' lead gets a boys' second photo and the
  // reverse, so every email is even when its week allows (#303).
  const leadSide = leadSlug ? photoSide(leadPhoto, leadSlug) : null;
  const otherSide = leadSide === "girls" ? "boys" : leadSide === "boys" ? "girls" : null;
  let second: { photo: string; slug: string } | undefined;
  for (const sameSportOk of [false, true]) {
    for (const eitherSide of otherSide ? [false, true] : [true]) {
      for (const slug of leadSlugs) {
        if (second || slug === leadSlug) continue;
        if (!sameSportOk && leadSlug && sportOf(slug) === sportOf(leadSlug)) continue;
        const photo = actionPhotosFor(slug).find((p) => p !== leadPhoto);
        if (!photo) continue;
        if (!eitherSide && photoSide(photo, slug) !== otherSide) continue;
        second = { photo, slug };
      }
    }
  }

  return {
    subject: `Tiger News: ${[first.heading, ...others.slice(0, 1)].join(", ")}${others.length > 1 ? " & more" : ""}`,
    source: `Drafted from Tiger News, ${issue.title} (${issue.items.length} recaps). Edit anything.`,
    teaser: {
      kicker: `Tiger News · Week of ${formatIssueDateShort(issue.date)}`,
      headline: first.heading,
      body: shorten(teaserText(first)) + also,
      photo: leadPhoto,
      photoAlt: leadSlug ? `SLO High ${teamLabel(leadSlug)}` : "SLO High athletics",
      photo2: second?.photo ?? "",
      photo2Alt: second ? `SLO High ${teamLabel(second.slug)}` : "",
      link: `${siteUrl}/news#${issueAnchor(issue.date)}`,
      cta: `Read all ${issue.items.length} recaps`,
    },
    photoOptions: photoOptions(leadSlugs, second ? [second] : []),
  };
}
