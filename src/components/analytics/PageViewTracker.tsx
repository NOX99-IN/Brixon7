"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/**
 * First-party page view tracker. Records anonymous visitor IDs + path into the
 * `page_views` table so the admin analytics are 100% real data.
 */
export function PageViewTracker() {
  const pathname = usePathname();

  useEffect(() => {
    if (!pathname) return;
    if (
      pathname.startsWith("/admin") ||
      pathname.startsWith("/api") ||
      pathname.startsWith("/_next")
    ) {
      return;
    }

    let visitorId = "";
    try {
      visitorId = localStorage.getItem("nexora_visitor_id") || "";
      if (!visitorId) {
        visitorId =
          typeof crypto !== "undefined" && "randomUUID" in crypto
            ? crypto.randomUUID()
            : `v-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
        localStorage.setItem("nexora_visitor_id", visitorId);
      }
    } catch {
      visitorId = `anon-${Date.now()}`;
    }

    const handle = setTimeout(() => {
      fetch("/api/analytics/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          path: pathname,
          visitorId,
          referrer: typeof document !== "undefined" ? document.referrer || null : null,
        }),
        keepalive: true,
      }).catch(() => {
        // Analytics must never break page rendering
      });
    }, 350);

    return () => clearTimeout(handle);
  }, [pathname]);

  return null;
}
