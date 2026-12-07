import sponsorsJson from "./sponsors.json";
import alphaMap from "./sponsor-alpha.json";

export type Sponsor = {
  name: string;
  /** Optional. A sponsor is on the wall the moment they pay, which is often
   *  well before anyone chases them for artwork — 4 of the 8 in the 2026-27
   *  rebuild had none. Without a logo the tile renders the business name as
   *  a wordmark instead, so a paying sponsor is never simply missing. Note
   *  the homepage wall needs a matching transparent copy under
   *  /sponsors/alpha/ whenever this IS set. */
  logo?: string;
  /** Optional sponsor website. When present, the tile on the sponsor wall
   * is wrapped in an external link. */
  website?: string;
};

// Tier names follow the 2026-27 sponsorship offering. The wall is
// re-tiered fresh each season; these labels replaced the prior
// Platinum/Gold/Silver/Bronze ladder (Platinum→Champion, Bronze→Varsity).
export type SponsorTier = {
  /** Ladder order, top down: Champion $10,000 · Gold $5,000 · Silver $2,500 ·
   *  Tiger Pride $1,000 · Varsity $500. "Tiger Pride" is the only one whose
   *  label contains a space, so anywhere a tier name becomes a CSS class it
   *  must be slugified rather than lower-cased — see tierSlug(). */
  tier: "Champion" | "Gold" | "Silver" | "Tiger Pride" | "Varsity";
  sponsors: Sponsor[];
};

/** The homepage wall's transparent copy of a logo — whites removed with
 *  `magick -fuzz 18% -transparent white -trim` so the logo sits on the dark
 *  section without a white box.
 *
 *  This is a LOOKUP, not a string rewrite, and that is the point (#279). It
 *  used to be `logo.replace(/^\/sponsors\//, "/sponsors/alpha/").replace(
 *  /\.(jpe?g|png|webp)$/i, ".png")` — which assumed every twin was a PNG.
 *  Since the walls left the image optimizer, each file is stored in whichever
 *  of WebP / its original format is smaller, so the set is mixed on purpose
 *  (`silver/Quaglino-Roofing.png` is smaller as a PNG), and a twin can win on
 *  a different format from its original because `-trim` changes the image.
 *  Guessing the extension there yields a 404 — a blank tile at runtime, with
 *  no build error. The map is generated from disk by `npm run sponsor-assets`.
 *
 *  Returns undefined when a logo has no twin on record. Callers should fall
 *  back to the opaque original rather than render a broken image; both wall
 *  tiles are white (`.tiger-sponsor-tile`, `.slotab-sponsor-logo`), so an
 *  untrimmed logo looks slightly boxier but is never missing. */
export function alphaFor(logo: string): string | undefined {
  return (alphaMap as Record<string, string>)[logo];
}

/** Tier label → CSS-safe class fragment. `"Tiger Pride".toLowerCase()` yields
 *  a string with a space, which silently splits into two class names. */
export function tierSlug(tier: SponsorTier["tier"]): string {
  return tier.toLowerCase().replace(/\s+/g, "");
}

// Sponsor tiers are editable via Decap CMS at
// /admin/#/collections/sponsors
export const SPONSOR_TIERS: SponsorTier[] =
  sponsorsJson.tiers as SponsorTier[];

export const SPONSOR_SEASON: string = sponsorsJson.season;
