// The "notify me" emails, as HTML and plain text (#289).
//
// PURE ON PURPOSE. No Node imports, no environment reads: the Board Hub
// composer runs these same functions in the browser to draw its live preview,
// and the send route runs them on the server to build the real email. One
// renderer means the preview cannot drift from what subscribers receive.
//
// WHY THE MARKUP LOOKS LIKE 2005
// Email clients are not browsers. Outlook renders with Word's engine, Gmail
// strips <style> blocks in some views, and nobody supports flexbox reliably.
// So: nested tables, inline styles, web-safe font stacks, and absolute image
// URLs. The site's own fonts (Source Serif 4, Manrope) are not available in
// an inbox; Georgia and Helvetica are the closest that everyone has.

export type Teaser = {
  /** Small caps line over the headline, e.g. "Tiger News · Week of Dec 13". */
  kicker: string;
  headline: string;
  /** The teaser paragraph. Blank lines start a new paragraph. */
  body: string;
  /** Site-relative path under /photos, e.g. "/photos/bwrestling-action.jpg". */
  photo: string;
  photoAlt: string;
  /** Optional second photo, after the text (#300). Empty or absent: none. */
  photo2?: string;
  photo2Alt?: string;
  /** Absolute URL on the site the button and photo link to. */
  link: string;
  /** Button label, without the arrow. */
  cta: string;
};

/** Resend swaps this for a per-recipient unsubscribe link, but only inside a
 *  Broadcast. A test send is an ordinary email, where Resend fills in nothing,
 *  so the test route passes `unsubscribeUrl: null` and the footer says it is a
 *  test copy (#295). It used to link to /notify, and a board member who
 *  clicked "Unsubscribe" in a test landed on the sign-up page, still
 *  subscribed, with no way to tell why. */
export const UNSUBSCRIBE_PLACEHOLDER = "{{{RESEND_UNSUBSCRIBE_URL}}}";

/** The club's postal address. CAN-SPAM requires one in every bulk email; it
 *  is the same PO Box the membership and sponsorship pages print. */
export const CLUB_ADDRESS = "SLOTAB · PO Box 16025 · San Luis Obispo, CA 93406";

const C = {
  black: "#0a0a0a",
  ink: "#161616",
  cream: "#fbf7ec",
  paper: "#f3ecda",
  gold: "#f5b800",
  // Darker than --tiger-gold-deep: small gold text on cream needs ~4.5:1 to be
  // readable, and #c89400 is about 2.4:1.
  goldText: "#7a5b00",
  graphite: "#454340",
  pewter: "#76736b",
};

const SERIF = "Georgia, 'Times New Roman', serif";
const SANS = "Helvetica, Arial, sans-serif";
const MONO = "'Courier New', Courier, monospace";

export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Blank-line-separated paragraphs. Single newlines become <br>. */
function paragraphs(text: string, style: string): string {
  return text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => `<p style="${style}">${escapeHtml(p).replace(/\n/g, "<br>")}</p>`)
    .join("\n");
}

/** Only photos from the site's own library, and only formats every inbox can
 *  show (Outlook does not render WebP). The board picks from a list, but the
 *  send route checks again: the value ends up inside an <img src>. */
export function isAllowedPhoto(path: string): boolean {
  return /^\/photos\/[A-Za-z0-9._-]+\.(jpe?g|png)$/i.test(path);
}

/** The button may only point at the site itself. A link elsewhere in a mail
 *  that says "SLOTAB" at the top is a phishing template, whoever sends it. */
export function isAllowedLink(url: string, siteUrl: string): boolean {
  try {
    const u = new URL(url);
    const site = new URL(siteUrl);
    return u.protocol === "https:" && u.host === site.host;
  } catch {
    return false;
  }
}

type Shell = {
  siteUrl: string;
  /** Hidden first line most inboxes show next to the subject. */
  preheader?: string;
  /** Rendered inside the cream card, below the SLOTAB bar. */
  inner: string;
  /** Footer lines (already HTML). */
  footer: string;
};

/** The frame every SLOTAB email shares: the black SLOTAB bar at the top,
 *  linking to the site, a gold rule, the card, and a small footer. */
function shell({ siteUrl, preheader, inner, footer }: Shell): string {
  const site = escapeHtml(siteUrl);
  const host = escapeHtml(new URL(siteUrl).host);
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
<title>SLOTAB</title>
</head>
<body style="margin:0;padding:0;background:${C.paper};">
${preheader ? `<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">${escapeHtml(preheader)}</div>` : ""}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${C.paper};">
<tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;background:${C.cream};">
<tr><td style="background:${C.black};padding:14px 24px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
<td style="vertical-align:middle;">
<a href="${site}" style="text-decoration:none;color:${C.cream};">
<img src="${site}/logos/slotab-roundel.png" width="44" height="44" alt="SLOTAB" style="display:inline-block;vertical-align:middle;border:0;border-radius:22px;">
<span style="display:inline-block;vertical-align:middle;padding-left:10px;font-family:${SERIF};font-size:22px;font-weight:bold;color:${C.cream};">SLOTAB</span>
</a>
</td>
<td align="right" style="vertical-align:middle;">
<a href="${site}" style="font-family:${SANS};font-size:13px;font-weight:bold;color:${C.gold};text-decoration:none;">${host}&nbsp;&rarr;</a>
</td>
</tr></table>
</td></tr>
<tr><td style="background:${C.gold};height:4px;line-height:4px;font-size:0;">&nbsp;</td></tr>
${inner}
<tr><td style="padding:24px 32px 28px;border-top:1px solid #e9e0c8;font-family:${SANS};font-size:12px;line-height:1.6;color:${C.pewter};">
${footer}
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;
}

function button(href: string, label: string): string {
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
<td style="background:${C.black};border-radius:2px;">
<a href="${escapeHtml(href)}" style="display:inline-block;padding:14px 24px;font-family:${SANS};font-size:15px;font-weight:bold;color:${C.gold};text-decoration:none;">${escapeHtml(label)}&nbsp;&rarr;</a>
</td>
</tr></table>`;
}

/** `unsubscribeUrl`: the link behind "Unsubscribe". `null` means a test
 *  copy: no link at all, and a line saying the real email has one. A link
 *  that goes anywhere else would look like it worked when it hadn't. */
export type TeaserOpts = { siteUrl: string; unsubscribeUrl: string | null };

const TEST_UNSUBSCRIBE_NOTE =
  "Test copy: in the real email this is a one-click unsubscribe link. Here it does nothing.";

export function composeTeaserHtml(t: Teaser, opts: TeaserOpts): string {
  const photoUrl = `${opts.siteUrl}${t.photo}`;
  const inner = `<tr><td style="padding:0;">
<a href="${escapeHtml(t.link)}"><img src="${escapeHtml(photoUrl)}" width="600" alt="${escapeHtml(t.photoAlt)}" style="display:block;width:100%;max-width:600px;height:auto;border:0;"></a>
</td></tr>
<tr><td style="padding:28px 32px 32px;">
${t.kicker ? `<div style="font-family:${MONO};font-size:12px;letter-spacing:2px;text-transform:uppercase;color:${C.goldText};">${escapeHtml(t.kicker)}</div>` : ""}
<h1 style="margin:10px 0 14px;font-family:${SERIF};font-size:28px;line-height:1.2;font-weight:bold;color:${C.ink};">${escapeHtml(t.headline)}</h1>
${paragraphs(t.body, `margin:0 0 16px;font-family:${SANS};font-size:16px;line-height:1.6;color:${C.graphite};`)}
${secondPhoto(t, opts.siteUrl)}
<div style="height:8px;line-height:8px;font-size:0;">&nbsp;</div>
${button(t.link, t.cta)}
</td></tr>`;
  const footer = `You&rsquo;re getting this because you asked <a href="${escapeHtml(opts.siteUrl)}" style="color:${C.pewter};">${escapeHtml(new URL(opts.siteUrl).host)}</a> to email you when the site has news.
${
    opts.unsubscribeUrl === null
      ? `<span style="text-decoration:underline;">Unsubscribe</span> any time &mdash; one click, no questions.<br><strong>${escapeHtml(TEST_UNSUBSCRIBE_NOTE)}</strong><br><br>`
      : `<a href="${escapeHtml(opts.unsubscribeUrl)}" style="color:${C.pewter};">Unsubscribe</a> any time &mdash; one click, no questions.<br><br>`
  }
San Luis Obispo Tiger Athletic Booster Club, a 501(c)(3) non-profit.<br>
${escapeHtml(CLUB_ADDRESS)}`;
  return shell({
    siteUrl: opts.siteUrl,
    preheader: firstSentence(t.body),
    inner,
    footer,
  });
}

/** The second photo sits inside the text column, after the teaser and before
 *  the button (#300): a second team from the week, so the email isn't one
 *  photo and a wall of text. 536 = the 600px card less 32px padding a side. */
function secondPhoto(t: Teaser, siteUrl: string): string {
  if (!t.photo2 || !isAllowedPhoto(t.photo2)) return "";
  return `<a href="${escapeHtml(t.link)}"><img src="${escapeHtml(`${siteUrl}${t.photo2}`)}" width="536" alt="${escapeHtml(t.photo2Alt ?? "")}" style="display:block;width:100%;max-width:536px;height:auto;border:0;margin:4px 0 20px;"></a>`;
}

export function composeTeaserText(t: Teaser, opts: TeaserOpts): string {
  return [
    `SLOTAB — ${opts.siteUrl}`,
    "",
    t.kicker ? t.kicker.toUpperCase() : "",
    t.headline,
    "",
    t.body.trim(),
    "",
    `${t.cta}: ${t.link}`,
    "",
    "—",
    `You're getting this because you asked ${new URL(opts.siteUrl).host} to email you when the site has news.`,
    opts.unsubscribeUrl === null
      ? `Unsubscribe: ${TEST_UNSUBSCRIBE_NOTE}`
      : `Unsubscribe: ${opts.unsubscribeUrl}`,
    CLUB_ADDRESS,
  ]
    .filter((line, i, all) => !(line === "" && all[i - 1] === ""))
    .join("\n");
}

export function composeConfirmEmail(confirmUrl: string, siteUrl: string) {
  const subject = "Confirm your SLOTAB update emails";
  const intro =
    `Someone — hopefully you — asked ${new URL(siteUrl).host} to email this address when the ` +
    "site has news. That's usually one short email a week: a photo, a few lines, and a link.";
  const ignore =
    "If it wasn't you, ignore this email. Nothing happens unless the button is clicked, " +
    "and the link stops working after 7 days.";
  const text = [
    `SLOTAB — ${siteUrl}`,
    "",
    intro,
    "",
    `Confirm: ${confirmUrl}`,
    "",
    ignore,
  ].join("\n");
  const inner = `<tr><td style="padding:28px 32px 32px;">
<h1 style="margin:0 0 14px;font-family:${SERIF};font-size:26px;line-height:1.2;font-weight:bold;color:${C.ink};">One click to confirm</h1>
${paragraphs(intro, `margin:0 0 20px;font-family:${SANS};font-size:16px;line-height:1.6;color:${C.graphite};`)}
${button(confirmUrl, "Yes, send me updates")}
<div style="height:12px;line-height:12px;font-size:0;">&nbsp;</div>
${paragraphs(ignore, `margin:0;font-family:${SANS};font-size:13px;line-height:1.6;color:${C.pewter};`)}
</td></tr>`;
  const html = shell({
    siteUrl,
    preheader: "Confirm your address to get SLOTAB update emails.",
    inner,
    footer: `San Luis Obispo Tiger Athletic Booster Club, a 501(c)(3) non-profit.<br>${escapeHtml(CLUB_ADDRESS)}`,
  });
  return { subject, text, html };
}

function firstSentence(text: string): string {
  const flat = text.replace(/\s+/g, " ").trim();
  const m = flat.match(/^.{20,180}?[.!?](\s|$)/);
  return (m ? m[0] : flat.slice(0, 140)).trim();
}
