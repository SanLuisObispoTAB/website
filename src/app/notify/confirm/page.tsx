import Link from "next/link";
import PageHeader from "../../components/PageHeader";
import { addSubscriber, emailHandle, readConfirmToken } from "../../../lib/notify";
import RememberSignup from "./RememberSignup";

// Where the confirmation email's button lands (#289). Opening this page with a
// valid token is what puts an address on the list.
//
// It acts on a plain GET, on purpose. Some mail systems open links to scan
// them before the person does; that can confirm an address early, but only an
// address whose own inbox received the link — which is all double opt-in has
// to prove. Asking for a second click on a page would lose real subscribers
// to save nothing.

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Confirm Email Updates — SLOTAB",
  robots: { index: false, follow: false },
};

type Outcome = {
  kicker: string;
  title: string;
  body: React.ReactNode;
  /** On the list now: tell this browser to stop showing the pop-up. */
  subscribed?: boolean;
};

async function confirm(token: string | undefined): Promise<Outcome> {
  const read = readConfirmToken(token);
  if (!read.ok) {
    return read.reason === "expired"
      ? {
          kicker: "Link expired",
          title: "That link has expired",
          body: (
            <>
              Confirmation links work for 7 days.{" "}
              <Link href="/notify">Sign up again</Link> and we&apos;ll send a
              fresh one.
            </>
          ),
        }
      : {
          kicker: "Link not recognised",
          title: "That link didn't work",
          body: (
            <>
              It may have been cut off when it was copied. Try the button in
              the email again, or <Link href="/notify">sign up again</Link>.
            </>
          ),
        };
  }

  const result = await addSubscriber(read.email);
  console.log(`[notify] confirm ${result.status} for ${emailHandle(read.email)}`);
  switch (result.status) {
    case "added":
    case "resubscribed":
      return {
        subscribed: true,
        kicker: "You're on the list",
        title: "You're signed up",
        body: (
          <>
            We&apos;ll email you when the site has news. While you&apos;re
            here, <Link href="/news">this week&apos;s Tiger News</Link> is up
            now.
          </>
        ),
      };
    case "already":
      return {
        subscribed: true,
        kicker: "Already on the list",
        title: "You were already signed up",
        body: (
          <>
            Nothing more to do. <Link href="/news">This week&apos;s Tiger
            News</Link> is up now.
          </>
        ),
      };
    default:
      return {
        kicker: "Something went wrong",
        title: "We couldn't finish signing you up",
        body: (
          <>
            That&apos;s on our end, not yours. Please try the link again in a
            few minutes. If it keeps happening, email{" "}
            <a href="mailto:slotabpres@gmail.com">slotabpres@gmail.com</a>.
          </>
        ),
      };
  }
}

export default async function ConfirmPage({
  searchParams,
}: {
  searchParams: Promise<{ t?: string }>;
}) {
  const { t } = await searchParams;
  const outcome = await confirm(t);
  return (
    <>
      {outcome.subscribed && <RememberSignup />}
      <PageHeader kicker={outcome.kicker} title={outcome.title} />
      <section className="slotab-section">
        <div
          className="slotab-container slotab-prose"
          style={{ textAlign: "center" }}
        >
          <p style={{ fontSize: "1.15rem" }}>{outcome.body}</p>
        </div>
      </section>
    </>
  );
}
