// Has a one-off event already happened?
//
// Event pages, the home Booster Bash band, the Hall of Fame ceremony strip and
// the volunteer list all switch from "come to this" to "thanks for coming"
// once the day is over (#260). They share this one test so they flip together.
//
// "Today" is taken on every call, never at module load (#284). The pages that
// use this regenerate on a timer (`export const revalidate`), and a module-level
// date would freeze at whenever the server instance started rather than move
// with each regeneration. Until #284 these pages only learned the date from a
// redeploy, which is why the events cron's daily commit was load-bearing.
// An event is still upcoming on its own day and counts as past from the
// following morning.

export function hasPassed(isoDate?: string): boolean {
  if (!isoDate) return false;
  const day = new Date(isoDate);
  if (Number.isNaN(day.getTime())) return false;
  day.setHours(0, 0, 0, 0);
  return day < startOfToday();
}

/** Midnight at the start of today, freshly computed. Shared so every page
 *  draws the "past" line in the same place. */
export function startOfToday(): Date {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

// Pages that show something date-dependent declare `export const revalidate =
// 3600` (hourly) themselves. Next requires that value to be a literal in the
// page file, so it can't be imported from here. Keep them all at 3600 so they
// agree on how stale "today" may get. Current list: /, /news, /volunteer,
// /teams, /upcoming, /hall-of-fame, /hall-of-fame/donate, /booster-bash,
// /back-to-school.
