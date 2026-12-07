import { notFound } from "next/navigation";
import FeaturedEventPage, {
  getFeaturedEvent,
} from "../components/FeaturedEventPage";

// Shows something that depends on today's date, so it regenerates hourly
// instead of waiting for a deploy (#284). See src/app/data/event-dates.ts.
export const revalidate = 3600;

const SLUG = "booster-bash";
const event = getFeaturedEvent(SLUG);

export const metadata = {
  title: `${event?.title ?? "Event"} — SLOTAB`,
};

export default function BoosterBashPage() {
  if (!event) notFound();
  return <FeaturedEventPage event={event} />;
}
