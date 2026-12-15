import Link from "next/link";
import PageHeader from "../components/PageHeader";
import NotifySignup from "../components/NotifySignup";
import { notifySignupVisible } from "../../lib/notify-config";

// The "notify me" page (#289). The footer carries the same form on every
// page; this one exists so there is a URL to share ("sign up at
// slotab.org/notify") and room to say what people are signing up for.

export const metadata = {
  title: "Email Updates — SLOTAB",
  description:
    "Get one short email when slotab.org has news: SLO High Tiger athletics recaps, a photo, and a link.",
};

export default function NotifyPage() {
  const enabled = notifySignupVisible();
  return (
    <>
      <PageHeader kicker="Stay in the loop" title="Email Updates" />
      <section className="slotab-section">
        <div className="slotab-container slotab-prose slotab-notify-intro">
          <p style={{ fontSize: "1.15rem" }}>
            We update this site every week with Tiger News from the SLOHS
            athletics department. Leave your email and we&apos;ll send you a
            short heads-up when there&apos;s something new: a photo, a few
            lines, and a link.
          </p>

          {enabled ? (
            <div className="slotab-notify-page">
              <NotifySignup variant="page" />
            </div>
          ) : (
            <p>
              <strong>Email updates aren&apos;t open yet.</strong> In the
              meantime, <Link href="/news">Tiger News</Link> is updated every
              week.
            </p>
          )}

          <h2>What to expect</h2>
          <ul>
            <li>
              <strong>About one email a week</strong>, when the site has news.
              Never more than that.
            </li>
            <li>
              <strong>We confirm first.</strong> After you sign up, we email a
              link. You&apos;re not on the list until you click it, so nobody
              can sign you up without your say-so.
            </li>
            <li>
              <strong>One-click unsubscribe</strong> at the bottom of every
              email.
            </li>
            <li>
              <strong>Your address is only used for these emails.</strong> We
              never sell or share it. Details on our{" "}
              <Link href="/privacy">privacy page</Link>.
            </li>
          </ul>
        </div>
      </section>
    </>
  );
}
