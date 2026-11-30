"use client";
import { useEffect, useState } from "react";

// A template re-mounts on every navigation (a layout does not), which makes it the right place for a route transition.
// The very first load is skipped on purpose: the server and the first client render must match, and LCP should never wait on a fade.
let firstLoad = true;
export default function Template({ children }: { children: React.ReactNode }) {
  const [animate] = useState(() => !firstLoad);
  useEffect(() => { firstLoad = false; }, []);
  return <div className={animate ? "page-in" : undefined}>{children}</div>;
}
