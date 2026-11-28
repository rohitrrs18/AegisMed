"use client";

import { useEffect } from "react";

/**
 * Registers the service worker for offline support.
 * Renders nothing — pure side effect.
 */
export default function ServiceWorkerRegistrar() {
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!("serviceWorker" in navigator)) return;

    // Only register in production-ish builds; avoids dev HMR weirdness
    if (process.env.NODE_ENV === "development") {
      console.info("[SW] Skipping registration in development.");
      return;
    }

    const register = async () => {
      try {
        const reg = await navigator.serviceWorker.register("/sw.js", {
          scope: "/",
        });
        console.info("[SW] Registered:", reg.scope);
      } catch (err) {
        console.warn("[SW] Registration failed:", err);
      }
    };

    window.addEventListener("load", register);
    return () => window.removeEventListener("load", register);
  }, []);

  return null;
}