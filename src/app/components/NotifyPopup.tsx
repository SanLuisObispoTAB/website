"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import NotifySignup from "./NotifySignup";
import {
  answerNotifyPrompt,
  consentServerSnapshot,
  consentSnapshot,
  notifyPromptServerSnapshot,
  notifyPromptSnapshot,
  subscribe,
} from "./consent";

// The email-updates pop-up (#290). Erik, reviewing #289's preview: the footer
// form was too easy to miss, so it "needs to be a pop up unless the visitor
// has authorized cookies and they've already signed up".
//
// WHEN IT SHOWS
//   · Only after the cookie banner has been answered, so the two never stack.
//   · A few seconds in, not on arrival: let people see the page first.
//   · Never on pages where it would get in the way: mid-donation, the board's
//     own pages, the sign-up page itself, and /privacy, where someone is
//     deciding what to share.
//   · Once answered (signed up, "No thanks", closed), not again this visit.
//     Across visits, see the rules in consent.ts.

const DELAY_MS = 6000;

/** Path prefixes where the pop-up never appears. */
const QUIET_PATHS = [
  "/notify",
  "/board",
  "/admin-portal",
  "/donate",
  "/hall-of-fame/donate",
  "/thank-you",
  "/privacy",
];

function isQuietPath(pathname: string): boolean {
  return QUIET_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

export default function NotifyPopup() {
  const pathname = usePathname() || "";
  const consent = useSyncExternalStore(subscribe, consentSnapshot, consentServerSnapshot);
  const prompt = useSyncExternalStore(
    subscribe,
    notifyPromptSnapshot,
    notifyPromptServerSnapshot,
  );
  const [open, setOpen] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);

  const quietHere = isQuietPath(pathname);
  const eligible = consent !== null && prompt === "open" && !quietHere;

  // Start the clock once everything allows it; leaving for a quiet page (or
  // the visitor signing up in the footer meanwhile) cancels it.
  useEffect(() => {
    if (!eligible) return;
    const t = window.setTimeout(() => setOpen(true), DELAY_MS);
    return () => window.clearTimeout(t);
  }, [eligible]);

  const show = open && !quietHere;

  // Focus the dialog, not the email field: focusing an input on a phone
  // throws the keyboard up before the visitor has read anything.
  useEffect(() => {
    if (show) dialogRef.current?.focus();
  }, [show]);

  function dismiss() {
    setOpen(false);
    // Closing after signing up is not a "no thanks"; the sign-up already
    // recorded itself.
    if (notifyPromptSnapshot() !== "subscribed") answerNotifyPrompt("dismissed");
  }

  useEffect(() => {
    if (!show) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") dismiss();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (!show) return null;

  return (
    <div
      className="slotab-notify-modal-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) dismiss();
      }}
    >
      <div
        ref={dialogRef}
        className="slotab-notify-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="notify-popup-title"
        tabIndex={-1}
      >
        <button
          type="button"
          className="slotab-notify-modal-close"
          aria-label="Close"
          onClick={dismiss}
        >
          ×
        </button>
        <div className="slotab-notify-modal-bar">
          <Image
            unoptimized
            src="/logos/slotab-roundel.webp"
            alt=""
            width={40}
            height={40}
          />
          <span>SLOTAB</span>
        </div>
        <div className="slotab-notify-modal-body">
          <div className="slotab-notify-modal-kicker">Tiger News, in your inbox</div>
          <h2 id="notify-popup-title">Get the weekly update</h2>
          <p>
            One short email when the site has news: a photo, a few lines, and a
            link. Unsubscribe any time.
          </p>
          <NotifySignup variant="popup" />
          <div className="slotab-notify-modal-foot">
            <button type="button" className="slotab-notify-modal-no" onClick={dismiss}>
              No thanks
            </button>
            <Link href="/privacy">How we use your email</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
