import Link from "next/link";
import PageHeader from "../../components/PageHeader";
import NotifyComposer from "./NotifyComposer";
import { isEmailConfigured } from "../../../lib/email";
import { isNotifyConfigured, notifyConfigStatus } from "../../../lib/notify-config";
import { countSubscribers } from "../../../lib/notify";
import { defaultTeaserDraft } from "../../../lib/notify-defaults";

// Write and send the weekly "notify me" teaser (#289).
//
// A page, not an automatic send. The Monday Tiger News import (a cloud task
// since #288) could mail the list itself, but an email to every subscriber is
// the one thing on this site that can't be taken back, and the import has
// produced nothing on some Mondays and needed hand-fixing on others (#280,
// #287). So the draft is automatic and the send is a person: open this, read
// the preview, send a test to yourself, then send.

export const metadata = {
  title: "Update email — SLOTAB Board",
  robots: { index: false, follow: false },
};

// Live subscriber count and live environment; a prerendered page would freeze
// both at build time.
export const dynamic = "force-dynamic";

export default async function BoardNotifyPage() {
  const siteUrl = process.env.SITE_URL ?? "https://slotab.org";
  const status = notifyConfigStatus();
  const enabled = isNotifyConfigured();
  const count = enabled ? await countSubscribers() : null;
  const draft = defaultTeaserDraft(siteUrl);

  let subscriberLabel = "the list";
  let countLine: React.ReactNode = null;
  if (count?.ok) {
    const n = `${count.count}${count.capped ? "+" : ""}`;
    subscriberLabel = `${n} subscriber${count.count === 1 && !count.capped ? "" : "s"}`;
    countLine = (
      <>
        <strong>{subscriberLabel}</strong> confirmed and not unsubscribed.
      </>
    );
  } else if (count && !count.ok) {
    countLine = (
      <span style={{ color: "#9b2818" }}>
        Couldn&apos;t read the list from Resend ({count.reason}). If this
        persists, check that RESEND_SEGMENT_ID is a segment that exists.
      </span>
    );
  }

  return (
    <>
      <PageHeader kicker="Board Only · Operations" title="Update email" />
      <section className="slotab-section">
        <div className="slotab-container">
          <p style={{ marginTop: 0 }}>
            <Link href="/board">← Board Hub</Link>
          </p>

          <ul style={{ lineHeight: 1.7, marginBottom: "1.5rem" }}>
            <li>
              <strong>Status:</strong> {status.summary}
              <div style={{ color: "#666", fontSize: "0.9rem" }}>{status.detail}</div>
            </li>
            {countLine && <li>{countLine}</li>}
            {!isEmailConfigured() && (
              <li style={{ color: "#9b2818" }}>
                Email isn&apos;t configured on this deployment, so test sends
                won&apos;t go out either.
              </li>
            )}
          </ul>

          <div
            style={{
              background: "#fff8d1",
              border: "2px dashed var(--slotab-gold)",
              padding: "1rem 1.25rem",
              marginBottom: "1.5rem",
              fontSize: "0.95rem",
            }}
          >
            <strong>Once a week, after Tiger News is up.</strong> The draft
            below is built from the newest Tiger News week. Edit the words,
            pick the photo, send yourself a test, then send. Keep it a teaser:
            a few lines and a link, so people come to the site for the rest.
            <br />
            <span style={{ color: "#666" }}>{draft.source}</span>
          </div>

          <NotifyComposer
            initialSubject={draft.subject}
            initialTeaser={draft.teaser}
            photoOptions={draft.photoOptions}
            siteUrl={siteUrl}
            canSend={enabled}
            subscriberLabel={subscriberLabel}
          />
        </div>
      </section>
    </>
  );
}
