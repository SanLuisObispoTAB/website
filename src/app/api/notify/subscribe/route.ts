import { isSameOriginRequest } from "../../../../lib/board-auth";
import { sendEmail } from "../../../../lib/email";
import { isNotifyConfigured } from "../../../../lib/notify-config";
import { composeConfirmEmail } from "../../../../lib/notify-email";
import {
  emailHandle,
  makeConfirmToken,
  normalizeEmail,
} from "../../../../lib/notify";
import { clientKey, rateLimit } from "../../../../lib/rate-limit";

// The "notify me" form posts here (#289). It does NOT add anyone to the list:
// it emails a confirmation link, and `/notify/confirm` adds the address when
// that link is clicked. See the header of `lib/notify.ts` for why.
//
// The answer is the same whether the address is new, already subscribed, or
// was throttled: "check your inbox". A form that said "you're already on the
// list" would tell anyone typing addresses in who is.

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const OK = { ok: true, message: "Check your inbox — we sent a link to confirm." };

export async function POST(req: Request) {
  // A cross-site page could otherwise use this form to make the club's
  // mailer send confirmation emails to arbitrary addresses.
  if (!isSameOriginRequest(req)) {
    return Response.json({ ok: false, error: "Bad origin." }, { status: 403 });
  }

  const limit = rateLimit(clientKey(req), 5, 15 * 60 * 1000, { namespace: "notify" });
  if (!limit.ok) {
    return Response.json(
      { ok: false, error: "Too many tries. Please wait a few minutes." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfter) } },
    );
  }

  let body: { email?: unknown; website?: unknown };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return Response.json({ ok: false, error: "Bad request." }, { status: 400 });
  }

  // Honeypot: a field people never see. A bot that fills it gets the normal
  // answer and nothing is sent.
  if (typeof body.website === "string" && body.website.trim() !== "") {
    return Response.json(OK);
  }

  const email = normalizeEmail(body.email);
  if (!email) {
    return Response.json(
      { ok: false, error: "That doesn't look like an email address." },
      { status: 400 },
    );
  }

  if (!isNotifyConfigured()) {
    // The form is hidden when this is false, so reaching here means a stale
    // page or a direct POST. Say so honestly rather than pretending.
    return Response.json(
      { ok: false, error: "Update emails aren't switched on yet." },
      { status: 503 },
    );
  }

  // At most three confirmation emails to one address a day, whoever asks.
  // Stops the form being used to pester a single inbox.
  const perAddress = rateLimit(`e:${emailHandle(email)}`, 3, 24 * 60 * 60 * 1000, {
    namespace: "notify-address",
  });
  if (!perAddress.ok) return Response.json(OK);

  const siteUrl = process.env.SITE_URL ?? "https://slotab.org";
  const token = makeConfirmToken(email);
  if (!token) {
    return Response.json(
      { ok: false, error: "Update emails aren't switched on yet." },
      { status: 503 },
    );
  }
  const confirmUrl = `${siteUrl}/notify/confirm?t=${token}`;
  const mail = composeConfirmEmail(confirmUrl, siteUrl);

  const result = await sendEmail({
    to: email,
    subject: mail.subject,
    text: mail.text,
    html: mail.html,
    // A double-click on the form sends one email, not two.
    idempotencyKey: `notify-confirm-${emailHandle(email)}-${Math.floor(Date.now() / 600_000)}`,
  });

  // The handle, never the address: Vercel logs outlive the request and are
  // readable by anyone with project access.
  console.log(
    `[notify] confirmation ${result.status} for ${emailHandle(email)}` +
      (result.status === "sent" && result.id ? ` resend_id=${result.id}` : "") +
      (result.status !== "sent" ? ` (${result.reason})` : ""),
  );

  if (result.status !== "sent") {
    return Response.json(
      { ok: false, error: "We couldn't send the confirmation email. Please try again later." },
      { status: 502 },
    );
  }
  return Response.json(OK);
}
