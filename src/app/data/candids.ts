// Candid and staff photos: the informal half of the photo library (#297).
//
// The library used to hold two kinds of photo: game action (heroPhoto,
// gallery) and posed squad portraits (teamPhoto/teamPhotos), kept apart by
// decision #108. Erik asked for a third: informal shots of athletes and of
// staff (coaches, the AD, trainers). Those live here, in one catalog tagged
// by team slug, the same way Athletics News tags recaps, rather than in each
// team file. Three reasons:
//   - The AD and the athletic trainers belong to no one team, so a per-team
//     list would have nowhere to put them.
//   - One photo can belong to more than one page (a joint boys/girls moment,
//     a trainer on every sideline).
//   - Any feature can ask for a team's candids by slug without importing
//     all two dozen team files. The Tiger News photo picker is the first
//     intended user.
//
// The kind is read from the filename, never stored, so it cannot disagree
// with the file: `-candid-` = any athlete identifiable in frame, `-staff-` =
// staff only. `scripts/check-data.mjs` rejects an entry that is neither, an
// unknown team slug, or a missing `cleared` record, and keeps candids and
// staff shots out of the action slots.
//
// FOR OTHER FEATURES
//   candidsFor(slug)            everything for a team page, candids first
//   candidsFor(slug, "candid")  athletes only
//   candidsFor(slug, "staff")   that team's coaches
//   departmentStaffPhotos()     the AD, trainers: staff tagged with no team
//   photoKind(path)             what any /photos/ file is, by its name
// Everything returned has been cleared for publishing; nothing else is here.

import data from "./candids.json";

export type PhotoKind = "action" | "portrait" | "candid" | "staff" | "other";

/** What a photo is, read from its filename marker. Mirrors
 *  `scripts/lib/photo-kinds.mjs`, which the scripts share; keep the two in
 *  step. Candid wins over staff, and both over a `-team-` portrait, so
 *  `gvball-candid-team-dinner.jpg` is a candid. */
export function photoKind(path: string): PhotoKind {
  const name = path.slice(path.lastIndexOf("/") + 1);
  const marker = (word: string) =>
    new RegExp(`-${word}(?=-|\\.|$)`, "i").test(name);
  if (marker("candid")) return "candid";
  if (marker("staff")) return "staff";
  if (marker("team")) return "portrait";
  return /^[bgc][A-Za-z0-9]*-[A-Za-z0-9]/.test(name) ? "action" : "other";
}

type CandidEntry = {
  /** A /photos/ path, imported through photo-inbox like any other photo. */
  photo: string;
  /** Team page slugs from teams.json. Empty for department-wide staff. */
  teams?: string[];
  /** Describes the moment. Names staff freely; names an athlete only as the
   *  roster would (name and grade, #235), and only when the clearance covers
   *  it. */
  caption?: string;
  /** Who cleared it for publishing, and when: "Coach Heptig, 2026-12-20".
   *  Never rendered. It is the record that the consent check happened. */
  cleared: string;
};

export type CandidPhoto = {
  photo: string;
  teams: string[];
  caption?: string;
  kind: "candid" | "staff";
};

const ALL: CandidPhoto[] = (data.photos as CandidEntry[]).flatMap((p) => {
  const kind = photoKind(p.photo);
  // check-data fails the build on anything else; this is belt and braces so
  // a mis-named file can never reach a page as a "candid".
  if (kind !== "candid" && kind !== "staff") return [];
  return [{ photo: p.photo, teams: p.teams ?? [], caption: p.caption, kind }];
});

/** Every cleared candid and staff photo, in catalog order. */
export function allCandidPhotos(): CandidPhoto[] {
  return ALL;
}

/** A team's informal photos: athletes first, then staff, each in catalog
 *  order. Pass a kind to get only one. */
export function candidsFor(
  slug: string,
  kind?: CandidPhoto["kind"],
): CandidPhoto[] {
  const mine = ALL.filter((p) => p.teams.includes(slug));
  if (kind) return mine.filter((p) => p.kind === kind);
  return [
    ...mine.filter((p) => p.kind === "candid"),
    ...mine.filter((p) => p.kind === "staff"),
  ];
}

/** Staff shots tagged with no team: the AD, athletic trainers. */
export function departmentStaffPhotos(): CandidPhoto[] {
  return ALL.filter((p) => p.kind === "staff" && p.teams.length === 0);
}
