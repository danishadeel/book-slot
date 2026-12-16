"use client";

import { useEffect } from "react";

/** Registers the service worker (public/sw.js) in production builds only, so dev reloads stay fresh. */
export function RegisterSW() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {});
  }, []);
  return null;
}
