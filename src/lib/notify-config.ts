import { isEmailConfigured } from "./email";

// Whether the "notify me" list is switched on (#289). Kept apart from
// `notify.ts` because the root layout reads it to decide whether to draw the
// footer signup, and `notify.ts` pulls in `node:crypto`.

/** The Resend segment that holds subscribers. Resend renamed Audiences to
 *  Segments; an old audience ID is the same kind of thing under its old name. */
export function notifySegmentId(): string | undefined {
  return process.env.RESEND_SEGMENT_ID?.trim() || undefined;
}

/** The mailer plus a segment to keep subscribers in. When this is false the
 *  signup form is not drawn at all, so the site never offers something it
 *  cannot deliver (the reason `isEmailConfigured` is exported). */
export function isNotifyConfigured(): boolean {
  return isEmailConfigured() && Boolean(notifySegmentId());
}

export type NotifyStatus = { summary: string; detail: string };

/** For the Board Hub. Names variables, never values. */
export function notifyConfigStatus(): NotifyStatus {
  const missing: string[] = [];
  if (!process.env.RESEND_API_KEY) missing.push("RESEND_API_KEY");
  if (!process.env.EMAIL_FROM) missing.push("EMAIL_FROM");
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
      `Missing in Vercel: ${missing.join(", ")}. For the segment: in Resend, ` +
      "create a segment called \"Site updates\" and paste its ID. Then " +
      "redeploy: the footer is built ahead of time, so it only " +
      "notices a new variable on the next deploy.",
  };
}
