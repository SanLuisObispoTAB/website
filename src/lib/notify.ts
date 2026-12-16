// The "notify me" list: confirmation tokens and the Resend calls behind them
// (#289).
//
// WHERE SUBSCRIBERS LIVE, AND WHY THERE
// In a Resend segment. Not in this repo: it is PUBLIC, and an address committed
// here is in git history for good, so "take me off" would become a history
// rewrite (the same argument #197 made for donor names). Not in a new database
// either: Resend is already the mailer (`email.ts`), its Broadcasts give every
// recipient a working one-click unsubscribe for free, and that unsubscribe is
// the part a home-made list most often gets wrong. One vendor, one key.
//
// DOUBLE OPT-IN
// The signup form does not add anyone. It emails a confirmation link, and only
// that link adds the address. Without it, anyone could put anyone's address on
// the list, and a list that mails people who never asked is how a sending
// domain gets flagged as spam — taking the donation receipts and board reports
// that share it down too.
//
// The link carries the address ENCRYPTED (AES-256-GCM), not merely signed, so
// it does not sit readable in request logs. Nothing is stored between the form
// and the click: the token is the pending state.

import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
} from "node:crypto";
import { notifyApiKey, notifySegmentId } from "./notify-config";

const RESEND = "https://api.resend.com";

/** How long a confirmation link works. Long enough for an email that sat
 *  unread over a weekend; short enough that an old forwarded mail goes dead. */
export const CONFIRM_TTL_MS = 7 * 24 * 60 * 60 * 1000;

/** Trimmed, lower-cased, and loosely checked. Deliberately loose: the
 *  confirmation email is the real test of an address, and a strict pattern
 *  only ever rejects real people with unusual addresses. */
export function normalizeEmail(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const e = raw.trim().toLowerCase();
  if (e.length < 6 || e.length > 254) return null;
  if (!/^[^\s@<>",;:()[\]\\]+@[^\s@<>",;:()[\]\\]+\.[a-z]{2,}$/.test(e)) {
    return null;
  }
  return e;
}

/** The token key. Derived from RESEND_API_KEY rather than a new variable: the
 *  feature cannot run without that key anyway, so this adds nothing to set up.
 *  Hashed with a purpose label so the key is never used raw for two things.
 *  Rotating the Resend key voids unclicked links, which costs a visitor one
 *  re-signup at worst. */
function tokenKey(): Buffer | null {
  const secret = process.env.RESEND_API_KEY;
  if (!secret) return null;
  return createHash("sha256").update(`slotab-notify-confirm\n${secret}`).digest();
}

export function makeConfirmToken(email: string, now = Date.now()): string | null {
  const key = tokenKey();
  if (!key) return null;
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const body = Buffer.concat([
    cipher.update(JSON.stringify({ e: email, x: now + CONFIRM_TTL_MS }), "utf8"),
    cipher.final(),
  ]);
  return Buffer.concat([iv, cipher.getAuthTag(), body]).toString("base64url");
}

export type TokenResult =
  | { ok: true; email: string }
  | { ok: false; reason: "invalid" | "expired" };

export function readConfirmToken(token: unknown, now = Date.now()): TokenResult {
  const key = tokenKey();
  if (!key || typeof token !== "string" || token.length > 1024) {
    return { ok: false, reason: "invalid" };
  }
  try {
    const raw = Buffer.from(token, "base64url");
    if (raw.length < 12 + 16 + 1) return { ok: false, reason: "invalid" };
    const decipher = createDecipheriv("aes-256-gcm", key, raw.subarray(0, 12));
    decipher.setAuthTag(raw.subarray(12, 28));
    const plain = Buffer.concat([
      decipher.update(raw.subarray(28)),
      decipher.final(),
    ]).toString("utf8");
    const { e, x } = JSON.parse(plain) as { e?: unknown; x?: unknown };
    const email = normalizeEmail(e);
    if (!email || typeof x !== "number") return { ok: false, reason: "invalid" };
    if (x < now) return { ok: false, reason: "expired" };
    return { ok: true, email };
  } catch {
    // A tampered token fails GCM authentication and throws here.
    return { ok: false, reason: "invalid" };
  }
}

type ResendResponse = { ok: boolean; status: number; json: unknown; text: string };

async function resend(
  path: string,
  init: { method?: string; body?: unknown } = {},
): Promise<ResendResponse> {
  const res = await fetch(`${RESEND}${path}`, {
    method: init.method ?? "GET",
    headers: {
      // The list's own Full access key, not RESEND_API_KEY: that one is
      // Sending access only, and Resend refuses it here (#291).
      Authorization: `Bearer ${notifyApiKey()}`,
      "Content-Type": "application/json",
    },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
    cache: "no-store",
  });
  const text = await res.text().catch(() => "");
  let json: unknown = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    // Non-JSON error page; `text` still carries it for the log.
  }
  return { ok: res.ok, status: res.status, json, text };
}

export type SubscribeResult =
  | { status: "added" | "already" | "resubscribed" }
  | { status: "failed"; reason: string };

/** Put a confirmed address on the list. Safe to call twice.
 *
 *  Looks the contact up first rather than creating and handling a duplicate
 *  error, because Resend does not document what creating an existing contact
 *  returns. Addresses are never logged — only the outcome. */
export async function addSubscriber(email: string): Promise<SubscribeResult> {
  const segment = notifySegmentId();
  if (!notifyApiKey() || !segment) {
    return { status: "failed", reason: "not configured" };
  }
  const who = encodeURIComponent(email);

  try {
    const found = await resend(`/contacts/${who}`);
    if (found.status === 404) {
      const created = await resend("/contacts", {
        method: "POST",
        body: { email, unsubscribed: false, segments: [{ id: segment }] },
      });
      if (created.ok) return { status: "added" };
      console.error(`[notify] create contact failed ${created.status}: ${created.text.slice(0, 300)}`);
      return { status: "failed", reason: `Resend returned ${created.status}` };
    }
    if (!found.ok) {
      console.error(`[notify] contact lookup failed ${found.status}: ${found.text.slice(0, 300)}`);
      return { status: "failed", reason: `Resend returned ${found.status}` };
    }

    // An existing contact. They may have unsubscribed before, or be on
    // Resend for another reason entirely (no other list today, but contacts
    // are account-wide). Clicking the link is a fresh, explicit yes, so
    // clear the unsubscribe and make sure they are in the segment.
    const wasUnsubscribed = (found.json as { unsubscribed?: boolean })?.unsubscribed === true;
    if (wasUnsubscribed) {
      const patched = await resend(`/contacts/${who}`, {
        method: "PATCH",
        body: { unsubscribed: false },
      });
      if (!patched.ok) {
        console.error(`[notify] resubscribe failed ${patched.status}: ${patched.text.slice(0, 300)}`);
        return { status: "failed", reason: `Resend returned ${patched.status}` };
      }
    }

    const added = await resend(`/contacts/${who}/segments/${encodeURIComponent(segment)}`, {
      method: "POST",
    });
    if (!added.ok) {
      // Seen live 2026-12-16 (#293): Resend answers 2xx for a contact that
      // is already in the segment, so this branch is not the normal repeat
      // path. Still tolerant: Resend doesn't document that answer, so an
      // other 4xx on a contact we just found counts as done, logged in full.
      // Auth, missing-segment and server errors are real failures.
      const real = added.status >= 500 || [401, 403, 404].includes(added.status);
      console.warn(`[notify] add-to-segment ${added.status} (${real ? "failed" : "treated as already a member"}): ${added.text.slice(0, 300)}`);
      if (real) return { status: "failed", reason: `Resend returned ${added.status}` };
    }
    return { status: wasUnsubscribed ? "resubscribed" : "already" };
  } catch (err) {
    console.error("[notify] subscribe threw:", err);
    return { status: "failed", reason: "network or provider error" };
  }
}

export type CountResult =
  | { ok: true; count: number; capped: boolean }
  | { ok: false; reason: string };

/** Active subscribers in the segment. Resend has no count endpoint, so this
 *  pages through, 100 at a time, up to 2,000 — far beyond what a booster club
 *  list will reach, and enough to say "2,000+" if it ever does. */
export async function countSubscribers(): Promise<CountResult> {
  const segment = notifySegmentId();
  if (!notifyApiKey() || !segment) return { ok: false, reason: "not configured" };
  let after: string | undefined;
  let count = 0;
  try {
    for (let page = 0; page < 20; page++) {
      const q = new URLSearchParams({ segment_id: segment, limit: "100" });
      if (after) q.set("after", after);
      const r = await resend(`/contacts?${q}`);
      if (!r.ok) {
        console.error(`[notify] list contacts failed ${r.status}: ${r.text.slice(0, 300)}`);
        return { ok: false, reason: `Resend returned ${r.status}` };
      }
      const body = r.json as { data?: { id: string; unsubscribed?: boolean }[]; has_more?: boolean };
      const rows = body?.data ?? [];
      count += rows.filter((c) => !c.unsubscribed).length;
      if (!body?.has_more || rows.length === 0) return { ok: true, count, capped: false };
      after = rows[rows.length - 1].id;
    }
    return { ok: true, count, capped: true };
  } catch (err) {
    console.error("[notify] count threw:", err);
    return { ok: false, reason: "network or provider error" };
  }
}

/** A broadcast with this name that has already gone out (anything past
 *  draft), from the 50 most recent. The guard against a double send: two board
 *  members on the page at once, or a second click after a slow response. The
 *  name includes the subject, so a genuinely new update is never blocked. */
export async function findSentBroadcast(
  name: string,
): Promise<{ sentAt: string } | null> {
  try {
    const r = await resend("/broadcasts?limit=50");
    if (!r.ok) return null;
    const rows =
      (r.json as {
        data?: { name?: string; status?: string; sent_at?: string | null; created_at?: string }[];
      })?.data ?? [];
    const hit = rows.find((b) => b.name === name && b.status !== "draft");
    return hit ? { sentAt: (hit.sent_at || hit.created_at || "").slice(0, 16) } : null;
  } catch {
    // Best effort. A failed lookup must not block a send; the page also
    // disables its button after one success.
    return null;
  }
}

export type BroadcastResult = { ok: true; id: string } | { ok: false; reason: string };

/** Send to everyone in the segment, now. Resend fills in each recipient's
 *  unsubscribe link and skips anyone who has unsubscribed. */
export async function sendBroadcast(msg: {
  name: string;
  subject: string;
  html: string;
  text: string;
}): Promise<BroadcastResult> {
  const segment = notifySegmentId();
  const from = process.env.EMAIL_FROM;
  if (!notifyApiKey() || !segment || !from) {
    return { ok: false, reason: "not configured" };
  }
  try {
    const r = await resend("/broadcasts", {
      method: "POST",
      body: {
        segment_id: segment,
        from,
        subject: msg.subject,
        html: msg.html,
        text: msg.text,
        name: msg.name,
        send: true,
      },
    });
    if (!r.ok) {
      console.error(`[notify] broadcast failed ${r.status}: ${r.text.slice(0, 500)}`);
      return { ok: false, reason: `Resend returned ${r.status}` };
    }
    return { ok: true, id: (r.json as { id?: string })?.id ?? "" };
  } catch (err) {
    console.error("[notify] broadcast threw:", err);
    return { ok: false, reason: "network or provider error" };
  }
}

/** A short, stable handle for an address, for idempotency keys and log
 *  correlation. Never the address itself. */
export function emailHandle(email: string): string {
  return createHash("sha256").update(email).digest("hex").slice(0, 16);
}
