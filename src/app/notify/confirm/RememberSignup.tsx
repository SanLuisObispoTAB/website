"use client";

import { useEffect } from "react";
import { answerNotifyPrompt } from "../../components/consent";

/** Rendered on a successful confirm (#290). The link is often opened in a
 *  different browser from the one used to sign up (a phone's mail app), so
 *  this is where that browser learns not to show the pop-up. Remembered
 *  across visits only if this browser accepted cookies. */
export default function RememberSignup() {
  useEffect(() => answerNotifyPrompt("subscribed"), []);
  return null;
}
