"use client";

// NUURMART_EMPTY_BANNER_FIX_V13_1

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";

type Slot = "hero-1" | "hero-2" | "hero-3" | "side";

type Banner = {
  slot: Slot;
  image: string;
  href: string;
};

const slots: Slot[] = [
  "hero-1",
  "hero-2",
  "hero-3",
  "side"
];

function validBanner(value: unknown): value is Banner {
  if (!value || typeof value !== "object") return false;

  const record = value as Partial<Banner>;

  return (
    slots.includes(record.slot as Slot) &&
    typeof record.image === "string" &&
    (
      record.image.startsWith("/") &&
      !record.image.startsWith("//") ||
      /^https:\/\/[^/]+\/.+/i.test(record.image)
    ) &&
    typeof record.href === "string" &&
    record.href.startsWith("/") &&
    !record.href.startsWith("//")
  );
}

export function PremiumHero() {
  const [banners, setBanners] = useState<Banner[]>([]);
  const [active, setActive] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      try {
        const response = await fetch("/api/banners", {
          cache: "no-store",
          signal: controller.signal
        });

        if (!response.ok) {
          throw new Error("Banner API unavailable");
        }

        const json: unknown = await response.json();

        if (
          json &&
          typeof json === "object" &&
          "success" in json &&
          "data" in json &&
          json.success === true &&
          Array.isArray(json.data) &&
          !controller.signal.aborted
        ) {
          setBanners(json.data.filter(validBanner));
        }
      } catch {
        // No default images on API failure.
        if (!controller.signal.aborted) {
          setBanners([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void load();

    return () => controller.abort();
  }, []);

  const slides = (["hero-1", "hero-2", "hero-3"] as const)
    .map(slot => banners.find(banner => banner.slot === slot))
    .filter((banner): banner is Banner => Boolean(banner));

  const side = banners.find(banner => banner.slot === "side");

  useEffect(() => {
    if (slides.length < 2) return;

    const timer = window.setInterval(() => {
      setActive(current => (current + 1) % slides.length);
    }, 5500);

    return () => window.clearInterval(timer);
  }, [slides.length]);

  const currentSlide = slides.length
    ? active % slides.length
    : 0;

  function move(delta: number) {
    if (slides.length < 2) return;

    setActive(
      current =>
        (current + delta + slides.length) % slides.length
    );
  }

  // Avoid empty color boxes before banner data loads.
  if (loading) return null;

  // No saved images means no banner section.
  if (slides.length === 0 && !side) {
    return null;
  }

  return (
    <section
      className="nmr-hero"
      aria-label="Featured promotions"
    >
      <div
        className="nmr-container nmr-hero-grid"
        style={
          !side || slides.length === 0
            ? { gridTemplateColumns: "minmax(0, 1fr)" }
            : undefined
        }
      >
        {slides.length > 0 && (
          <div className="nmr-main-banner">
            {slides.map((slide, index) => (
              <div
                key={slide.slot}
                className={`nmr-slide ${
                  index === currentSlide
                    ? "nmr-slide-active"
                    : ""
                }`}
                aria-hidden={index !== currentSlide}
              >
                <Image
                  src={slide.image}
                  alt={`NuurMart Banner ${index + 1}`}
                  fill
                  unoptimized
                  priority={index === 0}
                  sizes="(max-width: 800px) 100vw, 70vw"
                  className="nmr-slide-image"
                />
              </div>
            ))}

            {slides.length > 1 && (
              <>
                <button
                  type="button"
                  className="nmr-hero-arrow nmr-hero-prev"
                  onClick={() => move(-1)}
                  aria-label="Previous banner"
                >
                  <ArrowLeft size={19}/>
                </button>

                <button
                  type="button"
                  className="nmr-hero-arrow nmr-hero-next"
                  onClick={() => move(1)}
                  aria-label="Next banner"
                >
                  <ArrowRight size={19}/>
                </button>

                <div className="nmr-slider-dots">
                  {slides.map((slide, index) => (
                    <button
                      type="button"
                      key={slide.slot}
                      onClick={() => setActive(index)}
                      className={
                        index === currentSlide ? "active" : ""
                      }
                      aria-label={`Show banner ${index + 1}`}
                    />
                  ))}
                </div>
              </>
            )}
          </div>
        )}

        {side && (
          <Link
            href={side.href}
            className="nmr-side-banner"
          >
            <Image
              src={side.image}
              alt="NuurMart Side Banner"
              fill
              unoptimized
              sizes="(max-width: 800px) 100vw, 30vw"
            />
          </Link>
        )}
      </div>
    </section>
  );
}
