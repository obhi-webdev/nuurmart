"use client";

// NUURMART_META_PIXEL_V233

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

type Fbq = ((...args: unknown[]) => void) & {
  callMethod?: (...args: unknown[]) => void;
  queue?: unknown[][];
  loaded?: boolean;
  version?: string;
};

type PixelWindow = Window & {
  fbq?: Fbq;
};

const initialized = new Set<string>();

function allowed(path: string) {
  return ![
    "/admin",
    "/api",
    "/_next"
  ].some(prefix =>
    path === prefix ||
    path.startsWith(prefix + "/")
  );
}

function loadPixel(id: string) {
  const win = window as PixelWindow;

  if (!win.fbq) {
    const stub = ((...args: unknown[]) => {
      if (stub.callMethod) {
        stub.callMethod(...args);
      } else {
        stub.queue?.push(args);
      }
    }) as Fbq;

    stub.queue = [];
    stub.loaded = true;
    stub.version = "2.0";

    win.fbq = stub;
  }

  if (!document.querySelector(
    'script[data-nuurmart-pixel="true"]'
  )) {
    const script = document.createElement("script");
    script.async = true;
    script.src =
      "https://connect.facebook.net/en_US/fbevents.js";
    script.dataset.nuurmartPixel = "true";
    document.head.appendChild(script);
  }

  if (!initialized.has(id)) {
    win.fbq?.("init", id);
    initialized.add(id);
  }
}

export function MetaPixel() {
  const pathname = usePathname();
  const lastTracked = useRef("");

  useEffect(() => {
    if (!pathname || !allowed(pathname)) return;

    const controller = new AbortController();

    async function trackPage() {
      try {
        const response = await fetch("/api/settings", {
          cache: "no-store",
          signal: controller.signal
        });

        if (!response.ok) return;

        const result = await response.json();

        if (controller.signal.aborted) return;

        const id = result?.data?.metaPixelId;
        const enabled = result?.data?.metaPixelEnabled;

        if (
          enabled !== true ||
          typeof id !== "string" ||
          !/^[0-9]{5,25}$/.test(id)
        ) return;

        const key = id + ":" + pathname;

        if (lastTracked.current === key) return;

        loadPixel(id);

        (window as PixelWindow).fbq?.(
          "trackSingle",
          id,
          "PageView"
        );

        lastTracked.current = key;
      } catch {
        // Pixel errors must not interrupt shopping.
      }
    }

    void trackPage();

    return () => controller.abort();
  }, [pathname]);

  return null;
}
