"use client"; // the part after # in the address never reaches the server

import { useEffect, useRef } from "react";

/**
 * Makes links such as /questions/15#answer-9 work. The answers arrive after the
 * browser has looked for #answer-9, so this looks again once they are there.
 */
export function ScrollToLinkedAnswer() {
  const done = useRef(false);

  useEffect(() => {
    // Once only: after Back, the reader keeps their own place on the page.
    if (done.current) return;
    done.current = true;
    const { hash } = window.location;
    if (!/^#answer-\d+$/.test(hash)) return;
    document.getElementById(hash.slice(1))?.scrollIntoView();
  }, []);

  return null;
}
