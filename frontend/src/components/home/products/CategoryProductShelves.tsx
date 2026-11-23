"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ShoppingCart
} from "lucide-react";
import { useCart } from "@/features/cart/use-cart";
import { useStoreCatalog } from "@/hooks/use-store-catalog";
import {
  formatPrice,
  type Product
} from "@/features/products/catalog";
import {
  categoryUrl,
  productUrl
} from "@/features/products/routes";

type ShelfProps = {
  title: string;
  items: Product[];
  href: string;
};

function ProductShelf({ title, items, href }: ShelfProps) {
  const rail = useRef<HTMLDivElement>(null);
  const paused = useRef(false);
  const pauseUntil = useRef(0);
  const cart = useCart();

  const autoMove = items.length >= 2;
  const copies = autoMove
    ? Math.max(3, Math.ceil(15 / items.length))
    : 1;

  // NUURMART_STEP_CAROUSEL_V1
  // Advance exactly one product every 2000 milliseconds.
  useEffect(() => {
    const element = rail.current;

    if (!element || !autoMove) return;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    );

    const getMetrics = () => {
      const first = element.querySelector<HTMLElement>(
        '[data-copy="0"]'
      );

      const second = first?.nextElementSibling as HTMLElement | null;

      const nextCopy = element.querySelector<HTMLElement>(
        '[data-copy="1"]'
      );

      if (!first || !second || !nextCopy) return null;

      const step = second.offsetLeft - first.offsetLeft;
      const cycle = nextCopy.offsetLeft - first.offsetLeft;

      if (step <= 0 || cycle <= 0) return null;

      return { step, cycle };
    };

    // Begin from the middle copy so both arrows work.
    const initialize = () => {
      const metrics = getMetrics();

      if (!metrics) return;

      element.scrollLeft = metrics.cycle;
    };

    const frame = requestAnimationFrame(initialize);

    const timer = window.setInterval(() => {
      if (
        reducedMotion.matches ||
        paused.current ||
        document.visibilityState !== "visible" ||
        performance.now() < pauseUntil.current
      ) {
        return;
      }

      const metrics = getMetrics();

      if (!metrics) return;

      const { step, cycle } = metrics;

      // Recenter invisibly on the identical product copy.
      // This keeps the carousel looping indefinitely.
      const current = element.scrollLeft;

      const position = ((current % cycle) + cycle) % cycle;

      const centered = cycle + position;

      if (Math.abs(current - centered) > 1) {
        element.scrollLeft = centered;
      }

      // Move one full card including its gap.
      element.scrollTo({
        left: centered + step,
        behavior: "smooth"
      });
    }, 2000);

    return () => {
      cancelAnimationFrame(frame);
      window.clearInterval(timer);
    };
  }, [autoMove, items.length, copies]);

  if (items.length === 0) return null;

  function move(direction: number) {
    const element = rail.current;

    if (!element) return;

    pauseUntil.current = performance.now() + 2400;

    const first = element.querySelector<HTMLElement>(
      '[data-copy="0"]'
    );

    const second = first?.nextElementSibling as HTMLElement | null;

    const nextCopy = element.querySelector<HTMLElement>(
      '[data-copy="1"]'
    );

    if (!first || !second) return;

    const step = second.offsetLeft - first.offsetLeft;

    if (step <= 0) return;

    const cycle = nextCopy
      ? nextCopy.offsetLeft - first.offsetLeft
      : 0;

    let current = element.scrollLeft;

    if (cycle > 0) {
      const position = ((current % cycle) + cycle) % cycle;
      current = cycle + position;
      element.scrollLeft = current;
    }

    element.scrollTo({
      left: current + direction * step,
      behavior: "smooth"
    });
  }

  return (
    <section className="nmcs-section">
      <div className="nmcs-heading">
        <h2>{title}</h2>
        <Link href={href}>
          VIEW ALL ITEMS <ArrowRight size={16} />
        </Link>
      </div>

      <div className="nmcs-wrap">
        <button
          type="button"
          className="nmcs-arrow nmcs-prev"
          onClick={() => move(-1)}
          aria-label={`Previous ${title} products`}
        >
          <ArrowLeft size={18}/>
        </button>

        <div
          className="nmcs-rail"
          ref={rail}
          onMouseEnter={() => { paused.current = true; }}
          onMouseLeave={() => { paused.current = false; }}
          onFocusCapture={() => { paused.current = true; }}
          onBlurCapture={event => {
            if (!event.currentTarget.contains(event.relatedTarget)) {
              paused.current = false;
            }
          }}
          onTouchStart={() => { paused.current = true; }}
          onTouchEnd={() => {
            pauseUntil.current = performance.now() + 1800;
            paused.current = false;
          }}
        >
          {Array.from({ length: copies }, (_, copy) =>
            items.map(product => {
              const isDuplicate = copy !== 0;

              const soldOut =
                product.stockQuantity !== undefined &&
                product.stockQuantity <= 0;

              const discount =
                product.compareAt &&
                product.compareAt > product.price;

              return (
                <article
                  key={`${copy}-${product.id}`}
                  data-copy={copy}
                  className="nmcs-card"
                >
                  <Link
                    href={productUrl(product.id)}
                    className="nmcs-picture"
                    tabIndex={isDuplicate ? -1 : 0}
                  >
                    <Image
                      src={product.image}
                      alt={isDuplicate ? "" : product.name}
                      fill
                      unoptimized
                      sizes="(max-width: 600px) 45vw, 220px"
                    />
                  </Link>

                  <div className="nmcs-info">
                    <Link
                      href={productUrl(product.id)}
                      className="nmcs-name"
                      tabIndex={isDuplicate ? -1 : 0}
                    >
                      {product.name}
                    </Link>

                    <div className="nmcs-price">
                      <strong>
                        {formatPrice(product.price)}
                      </strong>

                      {discount && (
                        <del>
                          {formatPrice(product.compareAt!)}
                        </del>
                      )}
                    </div>

                    <button
                      type="button"
                      className="nmcs-cart"
                      disabled={soldOut}
                      tabIndex={isDuplicate ? -1 : 0}
                      onClick={() => cart.add(product)}
                    >
                      <ShoppingCart size={15}/>
                      {soldOut ? "Out of Stock" : "Add To Cart"}
                    </button>
                  </div>
                </article>
              );
            })
          )}
        </div>

        <button
          type="button"
          className="nmcs-arrow nmcs-next"
          onClick={() => move(1)}
          aria-label={`Next ${title} products`}
        >
          <ArrowRight size={18}/>
        </button>
      </div>
    </section>
  );
}

export function CategoryProductShelves() {
  const { products } = useStoreCatalog();

  const byCategory = (...names: string[]) => {
    const accepted = names.map(name => name.toLowerCase());

    return products.filter(product =>
      accepted.includes(String(product.category).toLowerCase())
    );
  };

  return (
    <div className="nmcs-container">
      <ProductShelf
        title="All Natural Honey"
        items={byCategory("Honey")}
        href={categoryUrl("Honey")}
      />

      <ProductShelf
        title="Premium Dates"
        items={byCategory("Dates")}
        href={categoryUrl("Dates")}
      />

      <Link href="/collections" className="nmcs-banner">
        <Image
          src="/images/campaigns/organic-market.jpg"
          alt="NuurMart organic grocery collection"
          fill
          sizes="(max-width: 700px) 100vw, 1200px"
        />
        <span>
          <small>DISCOVER NUURMART</small>
          <strong>Fresh Choices. Naturally Good.</strong>
          <em>Explore Collection →</em>
        </span>
      </Link>

      <ProductShelf
        title="Cooking Essentials"
        items={byCategory(
          "Oil & Ghee",
          "Spices",
          "Organic Foods"
        )}
        href="/collections"
      />
    </div>
  );
}
