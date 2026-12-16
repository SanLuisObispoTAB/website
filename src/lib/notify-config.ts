import { isEmailConfigured } from "./email";

// Whether the "notify me" list is switched on (#289). Kept apart from
// `notify.ts` because the root layout reads it to decide whether to draw the
// footer signup, and `notify.ts` pulls in `node:crypto`.

/** The Resend segment that holds subscribers. Resend renamed Audiences to
 *  Segments; an old audience ID is the same kind of thing under its old name. */
export function notifySegmentId(): string | undefined {
  return process.env.RESEND_SEGMENT_ID?.trim() || undefined;
}

/** The Resend key for the list itself: contacts, the segment, broadcasts (#291).
 *
 *  Not RESEND_API_KEY. That key sends the donation emails and the Monday
 *  report, and it was created with "Sending access", which is all those need.
 *  Resend refuses it for anything else ("This API key is restricted to only
 *  send emails"), and that is how the first live sign-up failed. Rather than
 *  widen the key the donation mail depends on, the list gets its own key
 *  with "Full access", so switching the list on can't break donation mail.
 *  Both keys come from the same Resend account: the one that holds slotab.org. */
export function notifyApiKey(): string | undefined {
  return process.env.RESEND_FULL_ACCESS_KEY?.trim() || undefined;
}

/** The mailer, a Full access key for the list, and a segment to keep
 *  subscribers in. When this is false the signup form is not drawn on the
 *  live site, so it never offers something it cannot deliver (the reason
 *  `isEmailConfigured` is exported). */
export function isNotifyConfigured(): boolean {
  return isEmailConfigured() && Boolean(notifyApiKey()) && Boolean(notifySegmentId());
}

/** Whether to draw the sign-up (footer form, /notify, and the pop-up).
 *
 *  On the PRODUCTION deployment: only when the list is switched on, so the
 *  live site never offers what it can't deliver.
 *
 *  Everywhere else (Vercel previews, a local build): always. #289 hid it on
 *  previews too, and the result was a preview where Erik couldn't find the
 *  sign-up anywhere (#290). On a preview without the variables, a sign-up
 *  answers "Update emails aren't switched on yet" — honest, and nothing is
 *  sent. VERCEL_ENV is "production" only on the production deployment. */
export function notifySignupVisible(): boolean {
  return isNotifyConfigured() || process.env.VERCEL_ENV !== "production";
}

export type NotifyStatus = { summary: string; detail: string };

/** For the Board Hub. Names variables, never values. */
export function notifyConfigStatus(): NotifyStatus {
  const missing: string[] = [];
  if (!process.env.RESEND_API_KEY) missing.push("RESEND_API_KEY");
  if (!process.env.EMAIL_FROM) missing.push("EMAIL_FROM");
  if (!notifyApiKey()) missing.push("RESEND_FULL_ACCESS_KEY");
  if (!notifySegmentId()) missing.push("RESEND_SEGMENT_ID");

  if (missing.length === 0) {
    return {
      summary: "✅ on — visitors can sign up in the footer and at /notify",
      detail:
        "Send this week's teaser from the Update email page. Subscribers are " +
        "kept in Resend, never in this repo.",
    };
  }
  return {
    summary: "🔴 off — the signup form is hidden, so nobody can sign up yet",
    detail:
      `Missing in Vercel: ${missing.join(", ")}. All of these come from the ` +
      "Resend account that holds slotab.org (the president's Gmail). " +
      "RESEND_FULL_ACCESS_KEY: API Keys → Create API Key, permission " +
      "\"Full access\" (the existing key is sending-only, which is right for " +
      "donation mail but can't manage a list). RESEND_SEGMENT_ID: Audience → " +
      "Segments → Create Segment, then copy its ID. Then redeploy: the " +
      "footer is built ahead of time, so it only notices a new variable on " +
      "the next deploy.",
  };
}
