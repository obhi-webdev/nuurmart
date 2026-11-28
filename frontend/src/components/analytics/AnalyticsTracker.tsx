"use client";

// NUURMART_ANALYTICS_V2_FIXED

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

const API = (
  "/api"
).replace(/\/$/, "");

function canTrack(path: string) {
  const excluded = [
    "/admin",
    "/checkout",
    "/orders",
    "/api",
    "/_next"
  ];

  return !excluded.some(
    prefix =>
      path === prefix ||
      path.startsWith(prefix + "/")
  );
}

export function AnalyticsTracker() {
  const pathname = usePathname();

  const lastTracked = useRef<string | null>(null);

  useEffect(() => {
    if (!pathname || !canTrack(pathname)) return;

    if (lastTracked.current === pathname) return;

    // Deduplicate repeated effects for the same route.
    // Navigation to a different route records a new view.
    lastTracked.current = pathname;

    try {
      const key = "nuurmart_visitor_session_v2";

      let visitorId = sessionStorage.getItem(key);

      if (!visitorId) {
        visitorId = crypto.randomUUID();
        sessionStorage.setItem(key, visitorId);
      }

      const type =
        /^\/product\/[a-zA-Z0-9-]+$/.test(pathname)
          ? "product"
          : "page";

      void fetch(`${API}/analytics/event`, {
        method: "POST",
        mode: "cors",
        credentials: "omit",
        cache: "no-store",
        keepalive: true,
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          visitorId,
          path: pathname,
          type
        })
      }).catch(() => {
        // Analytics failure must not block shopping.
      });
    } catch {
      // Browser storage may be unavailable.
    }
  }, [pathname]);

  return null;
}
