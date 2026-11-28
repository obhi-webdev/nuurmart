"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";

type Banner = {
  slot: string;
  image: string;
  href: string;
};

export function ShelfPromoBanner() {
  const [banner, setBanner] = useState<Banner | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    async function loadBanner() {
      try {
        const response = await fetch("/api/banners", {
          cache: "no-store",
          signal: controller.signal
        });

        if (!response.ok) return;

        const payload = await response.json();

        const items = Array.isArray(payload?.data)
          ? payload.data
          : Array.isArray(payload)
            ? payload
            : [];

        const item = items.find(
          (value: Banner) =>
            value.slot === "shelf" &&
            typeof value.image === "string" &&
            (
              value.image.startsWith("https://") ||
              (
                value.image.startsWith("/") &&
                !value.image.startsWith("//")
              )
            )
        );

        if (!controller.signal.aborted) {
          setBanner(item || null);
        }
      } catch {
        if (!controller.signal.aborted) setBanner(null);
      }
    }

    void loadBanner();

    return () => controller.abort();
  }, []);

  if (!banner) return null;

  const href =
    typeof banner.href === "string" &&
    banner.href.startsWith("/") &&
    !banner.href.startsWith("//")
      ? banner.href
      : "/collections";

  return (
    <Link
      href={href}
      className="nmcs-managed-promo"
      aria-label="NuurMart promotional collection"
    >
      <Image
        src={banner.image}
        alt="NuurMart Promotional Banner"
        fill
        unoptimized
        sizes="(max-width: 700px) 100vw, 1200px"
      />
    </Link>
  );
}
