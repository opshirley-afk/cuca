"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";

const POLL_MS = 3000;
const MAX_POLLS = 20; // ~60s -- long enough for background classification to
// land, short enough that a stuck item (e.g. the background update itself
// failed) doesn't poll forever. The item stays editable by hand either way.

// Renders nothing. While `pending` is true (there's at least one item still
// in triage_state='captured'), periodically calls router.refresh() so the
// list picks up the background classification without the user having to
// refresh manually.
export function PendingPoller({ pending }: { pending: boolean }) {
  const router = useRouter();
  const attempts = useRef(0);

  useEffect(() => {
    if (!pending) {
      attempts.current = 0;
      return;
    }

    const id = setInterval(() => {
      attempts.current += 1;
      if (attempts.current > MAX_POLLS) {
        clearInterval(id);
        return;
      }
      router.refresh();
    }, POLL_MS);

    return () => clearInterval(id);
  }, [pending, router]);

  return null;
}
