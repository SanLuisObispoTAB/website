import Link from "next/link";
import { getFeaturedEvent } from "../components/FeaturedEventPage";
import { hasPassed, startOfToday } from "../data/event-dates";
import PageHeader from "../components/PageHeader";
import slotabEvents from "../data/slotab-events.json";

export const metadata = {
  title: "Volunteer — SLOTAB",
  description:
    "Tiger athletics runs on parent volunteers. See where help is needed this season and sign up.",
};

// Meeting dates come from the same CMS-editable file that feeds /upcoming and
// the home calendar, so the board maintains them in one place. This replaced a
// hardcoded 2025-26 list that went stale the moment the year turned over.
type RawEvent = {
  id: string;
  title: string;
  date: string;
  categoryLabel: string;
  detail?: string;
  /** Short annotation for a meeting that breaks the usual cadence — e.g.
   *  September, which moves a week because the first Monday is Labor Day. */
  note?: string;
};
const MEETING_FMT = new Intl.DateTimeFormat("en-US", {
  month: "long",
  day: "numeric",
  year: "numeric",
});
// Home football game dates needing volunteers, from the board 2026-08-11.
// Kept here rather than in slotab-events.json on purpose: the games themselves
// arrive on the calendar from the SLOHS weekly sheet, and adding them again
// would double-list every Friday night.
const FOOTBALL_VOLUNTEER_DATES = [
  "2026-08-21",
  "2026-08-28",
  "2026-09-11",
  "2026-10-02",
  "2026-10-09",
  "2026-10-30",
];
const GAME_FMT = new Intl.DateTimeFormat("en-US", {
  weekday: "long",
  month: "long",
  day: "numeric",
  timeZone: "UTC",
});
const HOME_GAMES = FOOTBALL_VOLUNTEER_DATES.map((d) =>
  GAME_FMT.format(new Date(`${d}T00:00:00Z`)),
);

// Regenerated hourly so the dated asks below drop off on time, rather than on
// the next deploy (#284). See event-dates.ts.
export const revalidate = 3600;

// Everything that depends on today's date is worked out per render, not at
// module load: under `revalidate` a module-level date would freeze at whenever
// the server instance started (#284).
function volunteerState() {
  // Meetings already held are dimmed rather than dropped — the list doubles
  // as the year's schedule, so a parent should still see the full cadence.
  const today = startOfToday();

  return {
    // One-off dated calls to action drop off once they're past. Unlike the
    // meeting list there's no reason to keep showing them: "Grab a shift" for
    // an event that already happened is worse than silence.
    SHOW_BACK_TO_SCHOOL: new Date("2026-08-13T00:00:00") >= today,
    // Same rule for the Booster Bash, keyed off the event page's own date so
    // the two can't disagree (#260).
    SHOW_BOOSTER_BASH: !hasPassed(getFeaturedEvent("booster-bash")?.date),
    // The three football-night asks (home games, Tiger Bites, the Tiger Den
    // trailer) end with the last home game. They were still asking for help
    // "this fall" a month after it, so they now drop off at the Fall → Winter
    // turnover (#267). Next August, add the new dates above and they come back.
    SHOW_FOOTBALL_NIGHTS: !hasPassed(FOOTBALL_VOLUNTEER_DATES.at(-1)),
    MEETINGS: (slotabEvents.events as RawEvent[])
      .filter((e) => /meeting/i.test(e.categoryLabel))
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((e) => {
        const label = MEETING_FMT.format(new Date(e.date));
        const base = /monthly slotab meeting/i.test(e.title)
          ? label
          : `${label} — ${e.title}`;
        return {
          text: e.note ? `${base} — ${e.note}` : base,
          past: new Date(e.date) < today,
        };
      }),
  };
}

export default function VolunteerPage() {
  const {
    SHOW_BACK_TO_SCHOOL,
    SHOW_BOOSTER_BASH,
    SHOW_FOOTBALL_NIGHTS,
    MEETINGS,
  } = volunteerState();
  return (
    <>
      <PageHeader kicker="Get Involved" title="Volunteer" />
      <section className="slotab-section">
        <div className="slotab-container slotab-prose">
          <p>
            Would you like to get more involved with supporting SLOHS
            athletics? There are many ways to help — from attending a monthly
            board meeting to working a shift at the concession stand.
          </p>

          <h2>Monthly Meetings</h2>
          <p>
            SLOTAB holds monthly meetings, typically on the first Monday of
            each month at 6:00 PM (unless that date falls on a school
            holiday), at Cannon, 1050 Southwood Drive. A Zoom option is
            available. All are welcome to attend.
          </p>
          {MEETINGS.length > 0 ? (
            <ul>
              {MEETINGS.map((m) => (
                <li key={m.text} className={m.past ? "slotab-meeting-past" : undefined}>
                  {m.text}
                </li>
              ))}
            </ul>
          ) : (
            <p style={{ color: "var(--slotab-muted)" }}>
              The 2026-27 meeting dates are being set and will be listed here
              and on the{" "}
              <Link href="/upcoming">events calendar</Link> once confirmed.
            </p>
          )}

          <h2>Volunteer Opportunities</h2>
          <ul>
            {SHOW_BACK_TO_SCHOOL && (
              <li>
                <strong>Back to School Day — Thursday, August 13:</strong>{" "}
                SLOTAB staffs the merch table all day.{" "}
                <Link href="/back-to-school">Grab a shift →</Link>
              </li>
            )}
            {SHOW_FOOTBALL_NIGHTS && (
            <li>
              <strong>Home football games:</strong> we need volunteers at every
              home game this fall — concessions, gate, and the apparel booth.
              <ul>
                {HOME_GAMES.map((g) => (
                  <li key={g}>{g}</li>
                ))}
              </ul>
            </li>
            )}
            {SHOW_BOOSTER_BASH && (
            <li>
              <strong>Booster Bash — Saturday, October 10:</strong> Our largest
              fundraiser of the year, at the Octagon Barn. The night is made up
              of many small jobs, so an hour of help goes a long way. Silent and
              live auction donations are welcome too — VRBO stays, professional
              sports tickets, and larger items especially. For either, email{" "}
              <a href="mailto:slotabboosterbash@gmail.com">
                slotabboosterbash@gmail.com
              </a>
              . <Link href="/booster-bash">Event details →</Link>
            </li>
            )}
            {SHOW_FOOTBALL_NIGHTS && (
            <>
            <li>
              <strong>Tiger Bites concessions:</strong> open at every home
              football game, now with a brand-new BBQ. This season SLOTAB
              partners with a team each game night, and that team earns{" "}
              <strong>25% of all non-BBQ concession sales</strong> from the
              evening for their program. Flag Football works the first home game
              on August 21 at Holt Stadium.
            </li>
            <li>
              <strong>Tiger Den merch trailer:</strong> we need help selling
              swag at home football games — an hour or two makes a difference.
              Email{" "}
              <a href="mailto:slotab.tigerapparel@gmail.com">
                slotab.tigerapparel@gmail.com
              </a>
              . <Link href="/merch">See the merch →</Link>
            </li>
            </>
            )}
            <li>
              <strong>Ongoing:</strong> We are in continued need of volunteers
              for concession stands, gate ticketing, and the apparel booth.
            </li>
          </ul>
          <p>
            Dates for each are posted on the{" "}
            <Link href="/upcoming">events calendar</Link> as they&apos;re
            confirmed.
          </p>

          <h2>Team Liaisons</h2>
          <p>
            Each sports team (Varsity &amp; JV) has 1–2 team liaisons. Duties
            include:
          </p>
          <ul>
            <li>
              Help assist with communication between the head coach, SLOTAB,
              and other parents on the team
            </li>
            <li>Assist the head coach with fundraising opportunities</li>
            <li>Coordinate the team Booster Bash auction basket in the Fall</li>
            <li>Encourage parents to become SLOTAB members</li>
            <li>
              Volunteer on behalf of SLOTAB at school events (Welcome Day,
              Back to School Night, etc.)
            </li>
          </ul>
        </div>
      </section>
    </>
  );
}
