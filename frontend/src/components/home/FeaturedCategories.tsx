"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { categoryUrl } from "@/features/products/routes";
import type { Category } from "@/features/products/catalog";

type CategoryItem = {
  name: Category;
  description: string;
};

const categoryPhotos: Record<string, string> = {
  Honey: "/images/categories/honey.jpg",
  Dates: "/images/categories/dates.jpg",
  Spices: "/images/categories/spices.jpg",
  "Nuts & Seeds": "/images/categories/nuts.jpg",
  "Oil & Ghee": "/images/categories/oil.jpg",
  "Organic Foods": "/images/categories/rice.jpg"
};

export function FeaturedCategories({
  categories
}: {
  categories: CategoryItem[];
}) {
  const railRef = useRef<HTMLDivElement>(null);
  const pausedRef = useRef(false);
  const manualPauseRef = useRef(0);
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    const rail = railRef.current;
    if (!rail) return;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    );

    if (reducedMotion.matches) return;

    let frame = 0;
    let lastTime = 0;

    function animate(time: number) {
      if (!rail) return;

      const delta = lastTime
        ? Math.min(time - lastTime, 50)
        : 0;

      lastTime = time;

      if (
        !pausedRef.current &&
        time > manualPauseRef.current
      ) {
        // Speed: 95 pixels per second, right to left.
        rail.scrollLeft += (delta / 1000) * 45;

        const segment = rail.scrollWidth / 3;

        if (segment > 0 && rail.scrollLeft >= segment) {
          rail.scrollLeft -= segment;
        }
      }

      frame = requestAnimationFrame(animate);
    }

    frame = requestAnimationFrame(animate);

    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    pausedRef.current = hovered;
  }, [hovered]);

  function scroll(direction: number) {
    manualPauseRef.current = performance.now() + 1800;

    railRef.current?.scrollBy({
      left: direction * 380,
      behavior: "smooth"
    });
  }

  return (
    <section
      className="nmr-categories"
      id="categories"
      aria-labelledby="nmr-categories-heading"
    >
      <div className="nmr-container">
        <div className="nmr-categories-heading">
          <h2 id="nmr-categories-heading">
            Featured Categories
          </h2>
          <div className="nmr-categories-controls">
            <button
              type="button"
              onClick={() => scroll(-1)}
              aria-label="Previous categories"
            >
              <ArrowLeft size={18}/>
            </button>
            <button
              type="button"
              onClick={() => scroll(1)}
              aria-label="Next categories"
            >
              <ArrowRight size={18}/>
            </button>
          </div>
        </div>

        <div
          className="nmr-categories-rail"
          ref={railRef}
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
          onFocusCapture={() => setHovered(true)}
          onBlurCapture={event => {
            if (!event.currentTarget.contains(event.relatedTarget)) {
              setHovered(false);
            }
          }}
        >
          {[0, 1, 2].flatMap(copy =>
            categories
            .filter(item => item.name !== "All")
            .map(item => (
              <Link
                key={`${copy}-${item.name}`}
                aria-hidden={copy !== 0}
                tabIndex={copy === 0 ? 0 : -1}
                href={categoryUrl(item.name)}
                className="nmr-category"
              >
                <div className="nmr-category-image">
                  <Image
                    src={
                      categoryPhotos[item.name] ||
                      "/images/categories/rice.jpg"
                    }
                    alt={item.name}
                    fill
                    sizes="(max-width: 600px) 110px, 150px"
                  />
                </div>
                <strong>{item.name}</strong>
              </Link>
            ))
          )}
        </div>
      </div>
    </section>
  );
}
