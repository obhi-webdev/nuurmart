"use client";

import { AllProductsGrid } from "@/components/home/products/AllProductsGrid";

import { CategoryProductShelves } from "@/components/home/products/CategoryProductShelves";

import { TopSellingProducts } from "@/components/home/products/TopSellingProducts";
import Image from "next/image";
import Link from "next/link";


import { useEffect, useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Check,
  Leaf,
  PackageCheck,
  ShieldCheck,
  Truck,
} from "lucide-react";
import { StoreHeader } from "@/components/layout/StoreHeader";
import { StoreBrandLogo } from "@/components/layout/StoreBrandLogo";
import { CartDrawer } from "@/components/layout/CartDrawer";
import { categoryUrl } from "@/features/products/routes";
import { ProductCard } from "@/components/home/ProductCard";
import { PremiumHero } from "@/components/home/hero/PremiumHero";
import { FeaturedCategories } from "@/components/home/FeaturedCategories";
import {
  type Category,
} from "@/features/products/catalog";
import { useCart } from "@/features/cart/use-cart";
import { useStoreCatalog } from "@/hooks/use-store-catalog";

const categoryPhotos: Record<string, string> = {
  Honey: "/images/categories/honey.jpg",
  Dates: "/images/categories/dates.jpg",
  "Oil & Ghee": "/images/categories/oil.jpg",
  Spices: "/images/categories/spices.jpg",
  "Nuts & Seeds": "/images/categories/nuts.jpg",
  "Organic Foods": "/images/categories/rice.jpg",
};

// NUURMART_LANDING_V17
type LandingSectionId =
  | "hero"
  | "categories"
  | "top"
  | "shelves"
  | "all";

type LandingSection = {
  id: LandingSectionId;
  enabled: boolean;
};

const defaultLanding: LandingSection[] = [
  { id: "hero", enabled: true },
  { id: "categories", enabled: true },
  { id: "top", enabled: true },
  { id: "shelves", enabled: true },
  { id: "all", enabled: true }
];

function validLanding(value: unknown): value is LandingSection[] {
  if (!Array.isArray(value) || value.length !== 5) return false;
  const ids = defaultLanding.map(section => section.id);
  return value.every(
    (section: unknown) => {
      if (!section || typeof section !== "object") return false;
      const item = section as Partial<LandingSection>;
      return ids.includes(item.id as LandingSectionId) &&
        typeof item.enabled === "boolean";
    }
  ) && new Set(value.map(item => item.id)).size === 5;
}

// NUURMART_SETTINGS_V18
type PublicSettings = {
  storeName: string;
  tagline: string;
  supportPhone: string;
  supportEmail: string;
  address: string;
  footerNotice: string;
};

const defaultSettings: PublicSettings = {
  storeName: "NUURMART",
  tagline: "NATURALLY GOOD",
  supportPhone: "",
  supportEmail: "",
  address: "Bangladesh",
  footerNotice: ""
};

export function Storefront() {
  const [category, setCategory] = useState<Category>("All");
  const [query, setQuery] = useState("");
  const [cartOpen, setCartOpen] = useState(false);

  const [siteSettings, setSiteSettings] =
    useState<PublicSettings>(defaultSettings);

  useEffect(() => {
    const controller = new AbortController();

    async function loadSettings() {
      try {
        const response = await fetch("/api/settings", {
          cache: "no-store",
          signal: controller.signal
        });

        if (!response.ok) return;

        const result: unknown = await response.json();

        if (
          !result ||
          typeof result !== "object" ||
          !("data" in result)
        ) return;

        const data = result.data;

        if (!data || typeof data !== "object") return;

        const candidate = data as Partial<PublicSettings>;

        const keys: (keyof PublicSettings)[] = [
          "storeName",
          "tagline",
          "supportPhone",
          "supportEmail",
          "address",
          "footerNotice"
        ];

        if (!keys.every(
          key => typeof candidate[key] === "string"
        )) return;

        if (!controller.signal.aborted) {
          setSiteSettings(candidate as PublicSettings);
        }
      } catch {
        // Default footer remains visible if API fails.
      }
    }

    void loadSettings();

    return () => controller.abort();
  }, []);
  const [landingSections, setLandingSections] =
    useState<LandingSection[]>(defaultLanding);

  useEffect(() => {
    const controller = new AbortController();

    async function loadLanding() {
      try {
        const response = await fetch("/api/landing", {
          cache: "no-store",
          signal: controller.signal
        });

        if (!response.ok) return;

        const result = await response.json();

        if (
          !controller.signal.aborted &&
          validLanding(result?.data?.sections)
        ) {
          setLandingSections(result.data.sections);
        }
      } catch {
        // Keep the default layout if the API is unavailable.
      }
    }

    void loadLanding();

    return () => controller.abort();
  }, []);
  const cart = useCart();
  const { products, categories, loading, error } = useStoreCatalog();
  // nm3-wishlist-state: session-only wishlist until account APIs exist.
  const [favorites, setFavorites] = useState<string[]>([]);

  function toggleFavorite(id: string) {
    setFavorites((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id]
    );
  }


  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return products.filter((product) => {
      const categoryMatch =
        category === "All" || product.category === category;
      const queryMatch =
        !term ||
        `${product.name} ${product.category} ${product.unit}`
          .toLowerCase()
          .includes(term);
      return categoryMatch && queryMatch;
    });
  }, [category, query]);

  function shopCategory(value: Category) {
    setCategory(value);
    document.getElementById("shop")?.scrollIntoView({
      behavior: "smooth",
    });
  }

  function addToCart(product: (typeof products)[number]) {
    cart.add(product);
    setCartOpen(true);
  }

  return (
    <>
      <StoreHeader
        count={cart.count}
        query={query}
        onQuery={setQuery}
        onCart={() => setCartOpen(true)}
        onCategory={setCategory}
      />

      <main>
        {/* NUURMART_REFERENCE_HOME_V3 */}
        {landingSections
          .filter(section => section.enabled)
          .map(section => {
            switch (section.id) {
              case "hero":
                return <PremiumHero key={section.id} />;
              case "categories":
                return (
                  <FeaturedCategories
                    key={section.id}
                    categories={categories}
                  />
                );
              case "top":
                return <TopSellingProducts key={section.id} />;
              case "shelves":
                return <CategoryProductShelves key={section.id} />;
              case "all":
                return <AllProductsGrid key={section.id} />;
              default:
                return null;
            }
          })}
        </main>

            {/* NUURMART_PREMIUM_FOOTER_FINAL_V3 */}
      <footer className="nmft3-footer">
        <div className="nmft3-container">

          <div className="nmft3-grid">

            {/* BRAND */}
            <div className="nmft3-brand">

              <Link
                href="/"
                className="nmft3-logo"
              >
              <StoreBrandLogo placement="footer" />
            </Link>

              <p className="nmft3-description">
                NuurMart brings together natural
                grocery essentials, premium honey,
                dates and everyday food products
                in one convenient shopping
                destination.
              </p>

              <div className="nmft3-location">
                <Leaf size={18} />
                <span>{siteSettings.address || "Bangladesh"}</span>
              </div>

              <div className="nmft3-contact-note">
                {siteSettings.supportPhone && (
                  <p>Phone: {siteSettings.supportPhone}</p>
                )}
                {siteSettings.supportEmail && (
                  <p>Email: {siteSettings.supportEmail}</p>
                )}
                {siteSettings.footerNotice && (
                  <p>{siteSettings.footerNotice}</p>
                )}
                {!siteSettings.supportPhone &&
                 !siteSettings.supportEmail &&
                 !siteSettings.footerNotice && (
                  <p>Contact information coming soon.</p>
                )}
              </div>

            </div>

            {/* INFORMATION */}
            <div className="nmft3-column">

              <h3>Information</h3>

              <Link href="/">
                Home
              </Link>

              <Link href="/collections">
                Our Collections
              </Link>

              <Link href="/checkout">
                Shopping Bag
              </Link>

              <span>
                About Us — Coming Soon
              </span>

              <span>
                Contact Us — Coming Soon
              </span>

              <span>
                Privacy &amp; Terms — Coming Soon
              </span>

            </div>

            {/* SHOP BY */}
            <div className="nmft3-column">

              <h3>Shop By</h3>

              <Link href={categoryUrl("Honey")}>
                Honey
              </Link>

              <Link href={categoryUrl("Dates")}>
                Premium Dates
              </Link>

              <Link href={categoryUrl("Oil & Ghee")}>
                Oil &amp; Ghee
              </Link>

              <Link href={categoryUrl("Spices")}>
                Spices
              </Link>

              <Link href={categoryUrl("Nuts & Seeds")}>
                Nuts &amp; Seeds
              </Link>

              <Link href={categoryUrl("Organic Foods")}>
                Organic Foods
              </Link>

            </div>

            {/* SUPPORT */}
            <div className="nmft3-column">

              <h3>Support</h3>

              <Link href="/orders/track">
                Track Your Order
              </Link>

              <Link href="/checkout">
                Shopping Bag
              </Link>

              <Link href="/collections">
                Browse Products
              </Link>

              <span>
                Help Center — Coming Soon
              </span>

              <span>
                FAQ — Coming Soon
              </span>

            </div>

            {/* CONSUMER POLICY */}
            <div className="nmft3-column">

              <h3>Consumer Policy</h3>

              <span>
                Return Policy — Coming Soon
              </span>

              <span>
                Refund Policy — Coming Soon
              </span>

              <span>
                Exchange Policy — Coming Soon
              </span>

              <span>
                Cancellation Policy — Coming Soon
              </span>

            </div>

          </div>

          {/* SERVICE FEATURES */}
          <div className="nmft3-features">

            <div>
              <Truck size={21} />
              <span>Convenient Delivery</span>
            </div>

            <div>
              <ShieldCheck size={21} />
              <span>Thoughtful Product Selection</span>
            </div>

            <div>
              <PackageCheck size={21} />
              <span>Carefully Packed</span>
            </div>

            <div>
              <Leaf size={21} />
              <span>Naturally Inspired</span>
            </div>

          </div>

          {/* BOTTOM FOOTER */}
          <div className="nmft3-bottom">

            <p>
              © {new Date().getFullYear()}
              {" "}NuurMart. All rights reserved.
            </p>

            <div className="nmft3-payment">

              <span>PAYMENT METHOD</span>

              <strong>
                Cash on Delivery (COD)
              </strong>

            </div>

            <a
              href="#top"
              className="nmft3-back-top"
              aria-label="Back to top"
              onClick={event => {
                event.preventDefault();
                window.scrollTo({
                  top: 0,
                  behavior: "smooth"
                });
              }}
            >
              ↑
            </a>

          </div>

        </div>
      </footer>

      <CartDrawer
        open={cartOpen}
        items={cart.items}
        subtotal={cart.subtotal}
        onClose={() => setCartOpen(false)}
        onRemove={cart.remove}
        onQuantity={cart.changeQuantity}
      />
    </>
  );
}
