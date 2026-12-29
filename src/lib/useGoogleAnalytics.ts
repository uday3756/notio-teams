import { useEffect } from "react";

/** Loads Google Analytics for a published site, once per measurement ID. */
export function useGoogleAnalytics(measurementId: string | undefined) {
  useEffect(() => {
    if (!measurementId) return;
    const src = `https://www.googletagmanager.com/gtag/js?id=${measurementId}`;
    if (document.querySelector(`script[src="${src}"]`)) return;
    const w = window as typeof window & { dataLayer?: unknown[] };
    w.dataLayer = w.dataLayer || [];
    function gtag(..._args: unknown[]) {
      // gtag.js expects the arguments object itself, not an array.
      w.dataLayer!.push(arguments);
    }
    gtag("js", new Date());
    gtag("config", measurementId);
    const script = document.createElement("script");
    script.async = true;
    script.src = src;
    document.head.appendChild(script);
  }, [measurementId]);
}
