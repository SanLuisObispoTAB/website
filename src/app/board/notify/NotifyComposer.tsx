"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  composeTeaserHtml,
  isAllowedPhoto,
  type Teaser,
} from "../../../lib/notify-email";
import type { PhotoOption } from "../../../lib/notify-defaults";

// The teaser form on /board/notify (#289). The preview on the right is drawn
// by the same `composeTeaserHtml` the send route uses, so what the board sees
// is what subscribers get. Images are the one difference: the preview loads
// them from the site it's open on, so check a brand-new photo is deployed
// before sending.

type Status =
  | { kind: "idle" }
  | { kind: "busy"; what: "test" | "send" }
  | { kind: "ok"; message: string; sent?: boolean }
  | { kind: "error"; message: string };

const CUSTOM = "__custom__";

/** Grow the preview frame to the email's own height, so the footer and the
 *  unsubscribe line show without a scrollbar inside a scrollbar. Measures
 *  again once each image arrives, since the photo sets most of the height. */
function fitFrame(frame: HTMLIFrameElement | null) {
  const doc = frame?.contentDocument;
  if (!frame || !doc) return;
  const fit = () => {
    const h = doc.documentElement.scrollHeight;
    if (h) frame.style.height = `${h}px`;
  };
  fit();
  doc.querySelectorAll("img").forEach((img) => {
    if (!img.complete) img.addEventListener("load", fit, { once: true });
  });
}

export default function NotifyComposer({
  initialSubject,
  initialTeaser,
  photoOptions,
  siteUrl,
  canSend,
  subscriberLabel,
}: {
  initialSubject: string;
  initialTeaser: Teaser;
  photoOptions: PhotoOption[];
  siteUrl: string;
  canSend: boolean;
  /** e.g. "42 subscribers", or "the list" when the count is unavailable. */
  subscriberLabel: string;
}) {
  const [subject, setSubject] = useState(initialSubject);
  const [t, setT] = useState<Teaser>(initialTeaser);
  const [customPhoto, setCustomPhoto] = useState(
    photoOptions.some((p) => p.path === initialTeaser.photo) ? "" : initialTeaser.photo,
  );
  const [testTo, setTestTo] = useState("");
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [sentOnce, setSentOnce] = useState(false);
  const frameRef = useRef<HTMLIFrameElement>(null);

  // The server-rendered frame can finish loading before React attaches
  // onLoad, so measure once on mount as well.
  useEffect(() => fitFrame(frameRef.current), []);

  const usingCustom = !photoOptions.some((p) => p.path === t.photo);
  const photoOk = isAllowedPhoto(t.photo);

  // A srcdoc frame resolves relative URLs against this page, so turning the
  // absolute image URLs relative makes the preview load photos from the site
  // it is open on (a local build shows local photos). Links stay absolute;
  // the sandboxed frame doesn't follow them anyway.
  const preview = useMemo(
    () =>
      composeTeaserHtml(t, { siteUrl, unsubscribeUrl: "#" }).replaceAll(
        `src="${siteUrl}/`,
        'src="/',
      ),
    [t, siteUrl],
  );

  function set<K extends keyof Teaser>(key: K, value: Teaser[K]) {
    setT((prev) => ({ ...prev, [key]: value }));
    if (status.kind !== "busy") setStatus({ kind: "idle" });
  }

  async function post(action: "test" | "send") {
    setStatus({ kind: "busy", what: action });
    try {
      const res = await fetch("/api/board/notify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, subject, teaser: t, testTo }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        message?: string;
        error?: string;
      };
      if (res.ok && json.ok) {
        if (action === "send") setSentOnce(true);
        setStatus({ kind: "ok", message: json.message ?? "Done.", sent: action === "send" });
      } else {
        setStatus({ kind: "error", message: json.error ?? `Failed (${res.status}).` });
      }
    } catch {
      setStatus({ kind: "error", message: "Couldn't reach the site. Nothing was sent." });
    }
  }

  function sendToEveryone() {
    const ok = window.confirm(
      `Send "${subject}" to ${subscriberLabel}?\n\nThis can't be unsent. Sent yourself a test first?`,
    );
    if (ok) void post("send");
  }

  const busy = status.kind === "busy";

  return (
    <div className="slotab-notify-composer">
      <div className="slotab-notify-fields">
        <label>
          <span>Subject line</span>
          <input value={subject} maxLength={150} onChange={(e) => setSubject(e.target.value)} />
        </label>
        <label>
          <span>Small line over the headline</span>
          <input value={t.kicker} maxLength={80} onChange={(e) => set("kicker", e.target.value)} />
        </label>
        <label>
          <span>Headline</span>
          <input value={t.headline} maxLength={150} onChange={(e) => set("headline", e.target.value)} />
        </label>
        <label>
          <span>Teaser text — a few lines, not the whole story. A blank line starts a new paragraph.</span>
          <textarea rows={7} value={t.body} maxLength={1500} onChange={(e) => set("body", e.target.value)} />
        </label>
        <label>
          <span>Photo</span>
          <select
            value={usingCustom ? CUSTOM : t.photo}
            onChange={(e) => {
              if (e.target.value === CUSTOM) {
                set("photo", customPhoto || "/photos/");
                return;
              }
              set("photo", e.target.value);
              // Keep the description in step with the picture, so a swapped
              // photo doesn't go out described as the old one. Still editable.
              const label = photoOptions.find((p) => p.path === e.target.value)?.label;
              if (label) set("photoAlt", `SLO High ${label.replace(/ \(.*\)$/, "")}`);
            }}
          >
            {photoOptions.map((p) => (
              <option key={p.path} value={p.path}>
                {p.label}
              </option>
            ))}
            <option value={CUSTOM}>Another photo — type its path…</option>
          </select>
        </label>
        {usingCustom && (
          <label>
            <span>Photo path (a .jpg or .png in public/photos)</span>
            <input
              value={t.photo}
              placeholder="/photos/gsoccer-celebration.jpg"
              onChange={(e) => {
                setCustomPhoto(e.target.value);
                set("photo", e.target.value.trim());
              }}
            />
            {!photoOk && <em className="slotab-notify-warn">Must look like /photos/name.jpg</em>}
          </label>
        )}
        <label>
          <span>Photo description, for screen readers and blocked images</span>
          <input value={t.photoAlt} maxLength={150} onChange={(e) => set("photoAlt", e.target.value)} />
        </label>
        <label>
          <span>Second photo, after the text — another team from the week</span>
          <select
            value={t.photo2 ?? ""}
            onChange={(e) => {
              set("photo2", e.target.value);
              const label = photoOptions.find((p) => p.path === e.target.value)?.label;
              set("photo2Alt", label ? `SLO High ${label.replace(/ \(.*\)$/, "")}` : "");
            }}
          >
            <option value="">None</option>
            {photoOptions.map((p) => (
              <option key={p.path} value={p.path}>
                {p.label}
              </option>
            ))}
            {t.photo2 && !photoOptions.some((p) => p.path === t.photo2) && (
              <option value={t.photo2}>{t.photo2}</option>
            )}
          </select>
        </label>
        {t.photo2 && (
          <label>
            <span>Second photo description</span>
            <input
              value={t.photo2Alt ?? ""}
              maxLength={150}
              onChange={(e) => set("photo2Alt", e.target.value)}
            />
          </label>
        )}
        <label>
          <span>Link (a page on {new URL(siteUrl).host})</span>
          <input value={t.link} maxLength={500} onChange={(e) => set("link", e.target.value)} />
        </label>
        <label>
          <span>Button label</span>
          <input value={t.cta} maxLength={40} onChange={(e) => set("cta", e.target.value)} />
        </label>

        <fieldset className="slotab-notify-actions">
          <legend>1. Send yourself a test</legend>
          <div className="slotab-notify-row">
            <input
              type="email"
              placeholder="your@email.com"
              value={testTo}
              onChange={(e) => setTestTo(e.target.value)}
              aria-label="Test address"
            />
            <button
              type="button"
              className="tiger-btn tiger-btn-dark"
              disabled={busy || !testTo.trim()}
              onClick={() => void post("test")}
            >
              {status.kind === "busy" && status.what === "test" ? "Sending…" : "Send test"}
            </button>
          </div>
        </fieldset>

        <fieldset className="slotab-notify-actions">
          <legend>2. Send to everyone</legend>
          <button
            type="button"
            className="tiger-btn tiger-btn-primary"
            disabled={busy || !canSend || sentOnce}
            onClick={sendToEveryone}
          >
            {status.kind === "busy" && status.what === "send"
              ? "Sending…"
              : sentOnce
                ? "Sent ✓"
                : `Send to ${subscriberLabel}`}
          </button>
          {!canSend && (
            <p className="slotab-notify-warn">
              Switched off until the list is set up — see the status line above.
              A test still works if email is configured.
            </p>
          )}
        </fieldset>

        {status.kind === "ok" && (
          <p className="slotab-notify-ok" role="status">
            ✓ {status.message}
          </p>
        )}
        {status.kind === "error" && (
          <p className="slotab-notify-error" role="alert">
            {status.message}
          </p>
        )}
      </div>

      <div className="slotab-notify-preview">
        <div className="slotab-notify-preview-label">
          Preview · <strong>{subject || "(no subject)"}</strong>
        </div>
        {/* Sandboxed WITHOUT allow-scripts, so nothing in the email can
            run. allow-same-origin is there only so the photos load: from a
            fully opaque frame, image requests count as cross-site. */}
        <iframe
          title="Email preview"
          sandbox="allow-same-origin"
          srcDoc={preview}
          ref={frameRef}
          onLoad={(e) => fitFrame(e.currentTarget)}
        />
      </div>
    </div>
  );
}
