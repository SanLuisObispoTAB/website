import Image from "next/image";
import {
  SPONSOR_TIERS,
  alphaFor,
  tierSlug,
  type Sponsor,
} from "../../data/sponsors";
import { versioned } from "../../data/sponsor-version";

type Props = {
  /** "compact" hides the lowest (Varsity) tier on the homepage.
   * "full" shows everything. */
  mode?: "compact" | "full";
};

function Tile({ s }: { s: Sponsor }) {
  // Tile and logo sizing is shared with the /membership wall — see
  // SPONSOR WALL SIZING in slotab.css.
  //
  // A sponsor with no artwork yet gets their name set as a wordmark. They
  // have paid; being absent from the wall is the one outcome that is
  // actually wrong. This is also why alphaFor() is only called inside the
  // branch — an absent logo has no twin to look up.
  const inner = s.logo ? (
    <Image
      // The alpha twin, looked up rather than guessed — the set is mixed
      // WebP/PNG since #281, and a guessed extension is a silent 404. Falls
      // back to the opaque original, which on a white tile is only boxier.
      // `?v=<content hash>`, so the year-long immutable header on
      // /sponsors/ is honest — change the bytes, get a new URL (#282).
      src={versioned(alphaFor(s.logo) ?? s.logo)}
      alt={s.name}
      width={300}
      height={144}
      // Served as-is, NOT through Vercel's image optimizer (#281). This wall
      // renders 26 logos on one homepage view (31 sponsors have artwork;
      // "compact" hides Varsity's 5), about half of the page's optimized
      // image requests, against Hobby's 300k/month cache-read allowance. That
      // meter counts REQUESTS and ignores file size, so the only thing that
      // moves it is not making them. The files are pre-encoded to ~2x their
      // largest on-page size (#278) and stored as WebP where that is smaller,
      // so there is nothing left for the optimizer to do anyway.
      unoptimized
      // Same sizing as SponsorWall's tiles, so a logo renders at the same
      // size on both walls; the per-tier cap is --sp-logo-max-h (slotab.css).
      style={{
        objectFit: "contain",
        width: "100%",
        height: "100%",
      }}
    />
  ) : (
    <span className="tiger-sponsor-wordmark">{s.name}</span>
  );
  if (s.website) {
    return (
      <a
        href={s.website}
        target="_blank"
        rel="noopener noreferrer"
        className="tiger-sponsor-tile"
        aria-label={`${s.name} (opens in a new tab)`}
      >
        {inner}
      </a>
    );
  }
  return (
    <div className="tiger-sponsor-tile" aria-label={s.name}>
      {inner}
    </div>
  );
}

export default function TigerSponsorWall({ mode = "full" }: Props) {
  // Drop empty tiers as well as the compact-mode Varsity cut. Early in a
  // season the wall is sparse — the 2026-27 rebuild opened with no Champion
  // sponsor at all — and an empty tier would render a heading over nothing.
  const tiers = SPONSOR_TIERS.filter(
    (t) =>
      t.sponsors.length > 0 && (mode !== "compact" || t.tier !== "Varsity"),
  );

  return (
    <div className="tiger-sponsor-wall">
      {tiers.map(({ tier, sponsors }) => {
        const cls = tierSlug(tier);
        return (
          <div key={tier} className={`tiger-sponsors-tier ${cls}-tier`}>
            <div className="tiger-sponsors-tier-label">{tier} Sponsors</div>
            <div className={`tiger-sponsors-grid ${cls}`}>
              {sponsors.map((s) => (
                <Tile key={`${tier}-${s.name}`} s={s} />
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
