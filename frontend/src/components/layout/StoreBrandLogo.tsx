"use client";

import { useEffect, useState } from "react";

type Brand = {
  logoUrl: string;
  storeName: string;
  tagline: string;
};

const fallback: Brand = {
  logoUrl: "",
  storeName: "NUURMART",
  tagline: "NATURALLY GOOD"
};

export function StoreBrandLogo({
  placement
}: {
  placement: "header" | "footer";
}) {
  const [brand, setBrand] = useState<Brand>(fallback);

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      try {
        const response = await fetch("/api/settings", {
          cache: "no-store",
          signal: controller.signal
        });

        if (!response.ok) return;

        const result = await response.json();
        const data = result?.data;

        if (controller.signal.aborted || !data) return;

        setBrand({
          logoUrl: typeof data.logoUrl === "string"
            ? data.logoUrl : "",
          storeName: typeof data.storeName === "string"
            ? data.storeName : fallback.storeName,
          tagline: typeof data.tagline === "string"
            ? data.tagline : fallback.tagline
        });
      } catch {
        // Retain text logo on failure.
      }
    }

    void load();
    return () => controller.abort();
  }, []);

  if (brand.logoUrl.startsWith("https://")) {
    return (
      <span style={{
        display: "inline-flex",
        alignItems: "center",
        maxWidth: placement === "header" ? 190 : 230
      }}>
        <img
          src={brand.logoUrl}
          alt={brand.storeName}
          style={{
            display: "block",
            width: "auto",
            height: "auto",
            maxWidth: "100%",
            maxHeight: placement === "header" ? 56 : 80,
            objectFit: "contain"
          }}
        />
      </span>
    );
  }

  if (placement === "footer") {
    return (
      <>
        <span className="nmft3-logo-symbol">✳</span>
        <span className="nmft3-logo-copy">
          <strong>{brand.storeName}</strong>
          <small>{brand.tagline}</small>
        </span>
      </>
    );
  }

  return (
    <>
      <span className="nmr-logo-mark">✳</span>
      <span className="nmr-logo-copy">
        <strong>{brand.storeName}</strong>
        <small>{brand.tagline}</small>
      </span>
    </>
  );
}
