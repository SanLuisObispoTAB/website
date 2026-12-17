// What kind of photo a file is, read from its name (decision #297).
//
// The photo convention in CLAUDE.md is <b|g|c><sport>-<descriptor>.jpg. The
// descriptor carries one marker word when the photo is not game action:
//
//   -team-     posed squad portrait        bfball-varsity-team-2025.jpg
//   -candid-   informal, athletes in it    gswim-candid-pool-float.jpg
//   -staff-    coaches, AD, trainers       cXC-staff-state-2025.jpg
//              (no athlete identifiable)   cathletics-staff-trainer-tape.jpg
//   (none)     game action                 gvball-ahopple.jpg
//
// Department-wide staff (the AD, athletic trainers) belong to no one team, so
// they use the co-ed prefix with the pseudo-sport `athletics`, the same way
// `cstudent-section.jpg` uses `student`.
//
// Precedence is candid > staff > portrait. "Any identifiable athlete makes it
// a candid" is the consent rule (docs/candid-photo-drive.md): photos of minors need
// the stricter check, so a file that somehow carries two markers is treated
// as the stricter kind. And `gvball-candid-team-dinner.jpg` must read as a
// candid, not as a portrait because its descriptor contains "team".
//
// Shared by photo-intake, photo-usage, team-audit and check-data. The site's
// own copy is `photoKind()` in src/app/data/candids.ts: keep the two in step.

import { basename } from "node:path";

/** A marker is a whole hyphen-delimited segment of the file's stem. */
const segment = (word) => new RegExp(`-${word}(?=-|\\.|$)`, "i");

export const CANDID = segment("candid");
export const STAFF = segment("staff");
export const PORTRAIT = segment("team");

/** Site art and legacy files that predate the <b|g|c><sport> convention:
 *  hof-*.jpg, tigers-*.jpg, about-hero.jpg and so on. */
const CONVENTION = /^[bgc][A-Za-z0-9]*-[A-Za-z0-9]/;

/**
 * @param {string} file  a path or bare filename
 * @returns {"candid" | "staff" | "portrait" | "action" | "other"}
 */
export function photoKind(file) {
  const name = basename(file);
  if (CANDID.test(name)) return "candid";
  if (STAFF.test(name)) return "staff";
  if (PORTRAIT.test(name)) return "portrait";
  return CONVENTION.test(name) ? "action" : "other";
}

/** Photos that may sit in an action slot (heroPhoto, gallery) per #108. */
export const isActionKind = (file) => {
  const k = photoKind(file);
  return k === "action" || k === "other";
};
