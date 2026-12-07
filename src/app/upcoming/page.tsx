import EventsList from "../components/EventsList";
import PageHeader from "../components/PageHeader";

// Shows something that depends on today's date, so it regenerates hourly
// instead of waiting for a deploy (#284). See src/app/data/event-dates.ts.
export const revalidate = 3600;

export const metadata = {
  title: "Upcoming Events — SLOTAB",
  description:
    "Booster Club meetings, fundraisers, and Tiger athletics events coming up at San Luis Obispo High School.",
};

export default function UpcomingPage() {
  return (
    <>
      <PageHeader
        kicker="Mark Your Calendar"
        title="Upcoming Events"
      />
      <section className="slotab-section">
        <div className="slotab-container">
          <div
            className="slotab-prose"
            style={{ textAlign: "center", marginBottom: "2.5rem" }}
          >
            <p style={{ margin: 0 }}>
              All SLOHS varsity games and SLOTAB events for the current month
              and beyond. Use the filters below to turn each sport and the
              booster events on or off. Game schedules come straight from the
              SLOHS athletic department&apos;s weekly schedule and refresh
              automatically; Home Campus remains the source of truth for
              last-minute changes.
            </p>
          </div>
          <EventsList />
        </div>
      </section>
    </>
  );
}
