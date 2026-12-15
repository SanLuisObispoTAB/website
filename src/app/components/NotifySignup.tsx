"use client";

import { useState } from "react";
import { answerNotifyPrompt } from "./consent";

// The "notify me" form (#289). Posts to /api/notify/subscribe, which emails a
// confirmation link; nobody is on the list until they click it.
//
// On the live site, only rendered when the list is switched on, so it never
// offers something the site can't deliver. Previews always show it, for
// review (`notifySignupVisible`, #290); there the server answers that update
// emails aren't switched on yet.
//
// `footer` sits on the black footer; `page` on the cream /notify page;
// `popup` inside the pop-up (#290).

type State =
  | { kind: "idle" }
  | { kind: "sending" }
  | { kind: "done"; message: string }
  | { kind: "error"; message: string };

export default function NotifySignup({
  variant,
}: {
  variant: "footer" | "page" | "popup";
}) {
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState("");
  const [state, setState] = useState<State>({ kind: "idle" });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) {
      setState({ kind: "error", message: "Enter your email address first." });
      return;
    }
    setState({ kind: "sending" });
    try {
      const res = await fetch("/api/notify/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, website }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        message?: string;
        error?: string;
      };
      if (res.ok && json.ok) {
        setState({ kind: "done", message: json.message ?? "Check your inbox." });
        // A sign-up anywhere answers the pop-up, so it won't ask again.
        answerNotifyPrompt("subscribed");
      } else {
        setState({
          kind: "error",
          message: json.error ?? "Something went wrong. Please try again.",
        });
      }
    } catch {
      setState({
        kind: "error",
        message: "Couldn't reach the site. Check your connection and try again.",
      });
    }
  }

  if (state.kind === "done") {
    return (
      <p className={`slotab-notify-done slotab-notify-${variant}`} role="status">
        ✓ {state.message}
      </p>
    );
  }

  const id = `notify-email-${variant}`;
  return (
    <form
      className={`slotab-notify-form slotab-notify-${variant}`}
      onSubmit={submit}
      noValidate
    >
      <label htmlFor={id} className="slotab-notify-label">
        Email address
      </label>
      <div className="slotab-notify-row">
        <input
          id={id}
          type="email"
          inputMode="email"
          autoComplete="email"
          required
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          disabled={state.kind === "sending"}
        />
        <button
          type="submit"
          className="tiger-btn tiger-btn-primary"
          // Not disabled while empty: a greyed-out gold button on the black
          // footer reads as broken. An empty submit gets a plain message.
          disabled={state.kind === "sending"}
        >
          {state.kind === "sending" ? "Sending…" : "Notify me"}
        </button>
      </div>
      {/* Honeypot. Off-screen rather than display:none, which some bots skip. */}
      <div className="slotab-notify-hp" aria-hidden="true">
        <label>
          Website
          <input
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
          />
        </label>
      </div>
      {state.kind === "error" && (
        <p className="slotab-notify-error" role="alert">
          {state.message}
        </p>
      )}
    </form>
  );
}
