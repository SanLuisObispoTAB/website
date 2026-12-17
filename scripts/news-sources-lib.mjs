// Shared rules for the "Also in the News" links (decision #299): which sites
// may be linked, how an entry must look, and how a headline is matched to a
// team. Used by the Monday gather script, the step that publishes approved
// links, and `npm run check-data`, so all three enforce the same rules.

/** Sites a news link may point at. Adding one is a decision: it should be a
 *  real outlet whose pages anyone can open, and whose terms allow linking. */
export const ALLOWED_HOSTS = [
  "slohsexpressions.com",
  "ksby.com",
  "youtube.com",
  "santamariatimes.com",
  "sanluisobispo.com",
  "cifcs.org",
  "cifstate.org",
  "fan.hudl.com",
  "instagram.com",
  "slohs.slcusd.org",
  "slcusd.org",
  "keyt.com",
];

export function hostAllowed(url) {
  let u;
  try {
    u = new URL(url);
  } catch {
    return false;
  }
  if (u.protocol !== "https:") return false;
  const host = u.hostname.replace(/^www\./, "");
  return ALLOWED_HOSTS.some((h) => host === h || host.endsWith(`.${h}`));
}

/** Words that keep an item out of the public review list, whatever else it
 *  says. This fall, broad "SLO High" searches were dominated by coverage of
 *  a student's death (#302). Those stories are not sports news, and a list
 *  of them should not sit in a public GitHub issue. */
export const SENSITIVE =
  /\b(died|dies|death|killed|fatal|arrest(ed)?|police|sheriff|charged|lawsuit|sued|misconduct|abuse|assault|lockdown|investigation|shooting|weapon|suicide|overdose|vigil|funeral)\b/i;

/** SLO High by name, beyond doubt. */
const SLO_HIGH = /\b(SLO High|SLOHS|San Luis Obispo High|San Luis Obispo Tigers|SLO Tigers)\b/i;

/** "San Luis Obispo" alone, as score lists write the school ("San Luis
 *  Obispo 35, Arroyo Grande 7"). It also means the county, the city, and the
 *  home town of three other schools, so those are struck out first. A
 *  roundup naming both Mission Prep and SLO High still counts; one naming
 *  only Mission Prep "(San Luis Obispo)" does not. A person reviews every
 *  match, so this leans toward letting a doubtful one through. */
const SLO_NAME = /\bSan Luis Obispo\b(?!\s+(County|Classical|Unified|Coastal|Police|Fire|City|Sheriff))/i;
const OTHER_SLO_SCHOOLS =
  /\b(SLO Classical Academy|SLO Classical|SLOCA|Classical Academy|Mission College Prep|Mission Prep|Cal Poly|Cuesta College|Cuesta)\b/gi;

/** Is this text about SLO High? `strict` wants the school by name: for a
 *  feed of city news, where "San Luis Obispo" is nearly always the city. */
export function mentionsSloHigh(text, { strict = false } = {}) {
  if (SLO_HIGH.test(text)) return true;
  if (strict) return false;
  const rest = text
    .replace(OTHER_SLO_SCHOOLS, " ")
    .replace(/\(\s*San Luis Obispo\s*\)/gi, " ")
    .replace(/\b(in|at|near|from|around) San Luis Obispo\b/gi, " ");
  return SLO_NAME.test(rest);
}

export const SPORT =
  /\b(football|volleyball|water polo|basketball|soccer|wrestl\w*|cross[- ]country|XC|track|swim\w*|div(e|ing)|tennis|golf|baseball|softball|cheer\w*|dance|stunt|CIF|playoffs?|varsity|JV|league title|section title)\b/i;

const GENDERED = [
  ["water polo", "boys-water-polo", "girls-water-polo"],
  ["basketball", "boys-basketball", "girls-basketball"],
  ["soccer", "boys-soccer", "girls-soccer"],
  ["wrestl", "boys-wrestling", "girls-wrestling"],
  ["swim", "boys-swim-dive", "girls-swim-dive"],
  ["dive", "boys-swim-dive", "girls-swim-dive"],
  ["diving", "boys-swim-dive", "girls-swim-dive"],
  ["tennis", "boys-tennis", "girls-tennis"],
  ["golf", "boys-golf", "girls-golf"],
];

/** Best guess at the team slugs a headline is about. Empty when it can't
 *  tell; the reviewer can tag it at /admin. Never guesses a gender. */
export function guessTeams(text) {
  const t = ` ${text.toLowerCase()} `;
  const girls = /\b(girls|girls'|women'?s|lady)\b/.test(t);
  const boys = /\b(boys|boys'|men'?s)\b/.test(t);
  const out = new Set();
  if (/flag football/.test(t)) out.add("flag-football");
  else if (/football/.test(t)) out.add("football");
  if (/beach volleyball/.test(t)) out.add("beach-volleyball");
  else if (/volleyball/.test(t)) {
    if (girls) out.add("girls-volleyball");
    if (boys) out.add("boys-volleyball");
  }
  if (/cross[- ]country|\bxc\b/.test(t)) out.add("cross-country");
  if (/track( and |&| & )field|\btrack\b/.test(t)) out.add("track-field");
  if (/baseball/.test(t)) out.add("baseball");
  if (/softball/.test(t)) out.add("softball");
  if (/stunt/.test(t)) out.add("stunt");
  if (/\bdance(r|rs|r's)?\b/.test(t)) out.add("dance");
  if (/cheer/.test(t)) out.add("cheer");
  for (const [word, b, g] of GENDERED) {
    if (!t.includes(word)) continue;
    if (girls) out.add(g);
    if (boys) out.add(b);
  }
  return [...out];
}

/** For spotting the same story twice: case, punctuation and spacing ignored. */
export function headlineKey(s) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Problems with one entry, as strings; empty when it is fine. */
export function itemProblems(item, teamSlugs) {
  const p = [];
  if (!DATE.test(item.date ?? "") || Number.isNaN(Date.parse(item.date)))
    p.push(`date "${item.date}" is not YYYY-MM-DD`);
  if (item.kind !== "link" && item.kind !== "note") p.push(`kind must be "link" or "note"`);
  if (!item.outlet?.trim()) p.push("has no outlet");
  if (!item.headline?.trim()) p.push("has no headline");
  if ((item.headline ?? "").length > 200) p.push("headline is over 200 characters");
  if (!hostAllowed(item.url ?? ""))
    p.push(`url ${item.url} is not https on an allowed site (scripts/news-sources-lib.mjs)`);
  if (item.kind === "link" && item.body)
    p.push("a link carries no body: we never copy an outlet's text (#299)");
  if (item.kind === "note" && !item.body?.trim()) p.push("a note needs a body in SLOTAB's words");
  if ((item.body ?? "").length > 600) p.push("body is over 600 characters; a note is a fact, not a story");
  if (item.media && item.media !== "article" && item.media !== "video")
    p.push(`media must be "article" or "video"`);
  for (const s of item.teams ?? []) if (!teamSlugs.has(s)) p.push(`unknown team slug "${s}"`);
  return p;
}
