import {
  isSameOriginRequest,
  requestHasBoardSession,
} from "../../../../lib/board-auth";
import { sendEmail } from "../../../../lib/email";
import { isNotifyConfigured } from "../../../../lib/notify-config";
import {
  UNSUBSCRIBE_PLACEHOLDER,
  composeTeaserHtml,
  composeTeaserText,
  isAllowedLink,
  isAllowedPhoto,
  type Teaser,
} from "../../../../lib/notify-email";
import {
  findSentBroadcast,
  normalizeEmail,
  sendBroadcast,
} from "../../../../lib/notify";

// Sends the update teaser from /board/notify (#289): a test to one address, or
// the real thing to every subscriber.
//
// Checks the board session ITSELF: the proxy gates paths starting with
// `/board`, and this one starts with `/api` (the trap the CSV and donor-wall
// routes document).
//
// The email is rendered HERE from the fields, not accepted as HTML from the
// page. The board is trusted, but a session cookie is a cookie: whoever holds
// one should be able to send a SLOTAB teaser, not arbitrary markup under the
// club's name. Photo and link are checked against the site for the same reason.

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Body = {
  action?: unknown;
  subject?: unknown;
  teaser?: Partial<Record<keyof Teaser, unknown>>;
  testTo?: unknown;
};

function str(v: unknown, max: number): string | null {
  if (typeof v !== "string") return null;
  const s = v.trim();
  return s.length <= max ? s : null;
}

function fail(error: string, status = 400) {
  return Response.json({ ok: false, error }, { status });
}

export async function POST(req: Request) {
  if (!isSameOriginRequest(req)) return fail("Bad origin.", 403);
  if (!(await requestHasBoardSession(req))) return fail("Not signed in to the Board Hub.", 401);

  let body: Body;
  try {
    body = (await req.json()) as Body;
  } catch {
    return fail("Bad request.");
  }

  const siteUrl = process.env.SITE_URL ?? "https://slotab.org";
  const t = body.teaser ?? {};
  const subject = str(body.subject, 150);
  const teaser: Teaser = {
    kicker: str(t.kicker, 80) ?? "",
    headline: str(t.headline, 150) ?? "",
    body: str(t.body, 1500) ?? "",
    photo: str(t.photo, 200) ?? "",
    photoAlt: str(t.photoAlt, 150) ?? "",
    photo2: str(t.photo2, 200) ?? "",
    photo2Alt: str(t.photo2Alt, 150) ?? "",
    link: str(t.link, 500) ?? "",
    cta: str(t.cta, 40) ?? "",
  };

  if (!subject) return fail("The subject is missing or longer than 150 characters.");
  if (!teaser.headline) return fail("The headline is missing or too long.");
  if (!teaser.body) return fail("The teaser text is missing or longer than 1,500 characters.");
  if (!teaser.cta) return fail("The button label is missing or longer than 40 characters.");
  if (!isAllowedPhoto(teaser.photo)) {
    return fail("The photo must be a .jpg or .png under /photos/.");
  }
  if (teaser.photo2 && !isAllowedPhoto(teaser.photo2)) {
    return fail("The second photo must be a .jpg or .png under /photos/, or none.");
  }
  if (!isAllowedLink(teaser.link, siteUrl)) {
    return fail(`The link must be a page on ${new URL(siteUrl).host}.`);
  }

  if (body.action === "test") {
    const to = normalizeEmail(body.testTo);
    if (!to) return fail("Enter the address to send the test to.");
    // A test is an ordinary email, where Resend does not fill in the
    // unsubscribe placeholder. null makes the footer say so, rather than
    // link somewhere that looks like an unsubscribe and isn't (#295).
    const opts = { siteUrl, unsubscribeUrl: null };
    const result = await sendEmail({
      to,
      subject: `[TEST] ${subject}`,
      text: composeTeaserText(teaser, opts),
      html: composeTeaserHtml(teaser, opts),
    });
    console.log(`[notify] test teaser ${result.status}` + (result.status === "sent" && result.id ? ` resend_id=${result.id}` : ""));
    if (result.status === "sent") return Response.json({ ok: true, message: `Test sent to ${to}.` });
    return fail(
      result.status === "skipped"
        ? "Email isn't configured on this deployment (RESEND_API_KEY / EMAIL_FROM)."
        : `The test didn't send: ${result.reason}.`,
      502,
    );
  }

  if (body.action === "send") {
    if (!isNotifyConfigured()) {
      return fail("Update emails aren't switched on: see the status line on this page.", 503);
    }
    const name = `SLOTAB update · ${subject}`;
    const already = await findSentBroadcast(name);
    if (already) {
      return fail(
        `An email with this subject already went out (${already.sentAt} UTC). ` +
          "If this really is a new update, change the subject.",
        409,
      );
    }
    const opts = { siteUrl, unsubscribeUrl: UNSUBSCRIBE_PLACEHOLDER };
    const result = await sendBroadcast({
      name,
      subject,
      html: composeTeaserHtml(teaser, opts),
      text: composeTeaserText(teaser, opts),
    });
    console.log(`[notify] broadcast ${result.ok ? `sent id=${result.id}` : `failed (${result.reason})`}`);
    if (result.ok) {
      return Response.json({
        ok: true,
        message: "Sent. Resend is delivering it now; it can take a few minutes to reach everyone.",
      });
    }
    return fail(
      `Resend reported a problem (${result.reason}). Check the Broadcasts list ` +
        "in Resend before trying again, so nobody gets it twice.",
      502,
    );
  }

  return fail("Unknown action.");
}
