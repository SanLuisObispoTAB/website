import PageHeader from "../components/PageHeader";
import TeamsIndexList from "../components/TeamsIndexList";
import teamsIndex from "../data/teams.json";
import { orderedSeasons, teamSeasons } from "../data/seasons";

// Shows something that depends on today's date, so it regenerates hourly
// instead of waiting for a deploy (#284). See src/app/data/event-dates.ts.
export const revalidate = 3600;

type TeamIndexEntry = {
  slug: string;
  name: string;
  /** Absent for a team with no gender designation. */
  gender?: string;
  season: string;
  /** Set when a team runs across more than one season — see seasons.ts. */
  seasons?: string[];
  hasPage: boolean;
};

type Group = { season: string; teams: TeamIndexEntry[] };

function groupBySeason(teams: TeamIndexEntry[]): Group[] {
  // Lead with the current/upcoming season, then the next two in calendar order
  // (Year-round last). Computed at build from the date — see data/seasons.ts.
  const order = orderedSeasons();
  const map = new Map<string, TeamIndexEntry[]>();
  for (const t of teams) {
    // A multi-season team is listed under each season it competes in, so a
    // parent scanning the Winter block still finds Tiger Cheer there.
    for (const s of teamSeasons(t)) {
      if (!map.has(s)) map.set(s, []);
      map.get(s)!.push(t);
    }
  }
  return order
    .filter((s) => map.has(s))
    .map((s) => ({ season: s, teams: map.get(s)! }))
    .map((g) => ({
      ...g,
      teams: g.teams
        .slice()
        .sort(
          (a, b) =>
            a.name.localeCompare(b.name) ||
            (a.gender ?? "").localeCompare(b.gender ?? ""),
        ),
    }));
}

export const metadata = {
  title: "Teams — SLOTAB",
};

export default function TeamsIndexPage() {
  const groups = groupBySeason(teamsIndex.teams as TeamIndexEntry[]);

  return (
    <>
      <PageHeader kicker="Every SLOHS Program" title="Tiger Teams" />
      <section className="slotab-section">
        <div
          className="slotab-container slotab-prose"
          style={{ textAlign: "center" }}
        >
          <p style={{ fontSize: "1.15rem" }}>
            Every CIF-sanctioned varsity program SLOTAB supports. Scroll
            through the seasons — each section blooms with team photos as it
            comes into focus.
          </p>
        </div>
      </section>

      <TeamsIndexList groups={groups} />
    </>
  );
}
