"use client";
import { StoreBrandLogo } from "./StoreBrandLogo";

import Link from "next/link";
import { useState } from "react";
import {
  Heart,
  MapPin,
  Menu,
  Search,
  ShoppingCart,
  UserRound,
  X
} from "lucide-react";
import type { Category } from "@/features/products/catalog";

type Props = {
  count: number;
  query: string;
  onQuery: (value: string) => void;
  onCart: () => void;
  onCategory: (value: Category) => void;
  onSearch?: (query: string) => void;
};

const navigation: Category[] = [
  "All",
  "Honey",
  "Dates",
  "Oil & Ghee",
  "Spices",
  "Nuts & Seeds",
  "Organic Foods"
];

export function StoreHeader({
  count,
  query,
  onQuery,
  onCart,
  onCategory,
  onSearch
}: Props) {
  const [mobileOpen, setMobileOpen] = useState(false);

  function selectCategory(category: Category) {
    onCategory(category);
    setMobileOpen(false);

    document.getElementById("shop")?.scrollIntoView({
      behavior: "smooth"
    });
  }

  function searchProducts() {
    const shop = document.getElementById("shop");

    if (shop) {
      shop.scrollIntoView({ behavior: "smooth" });
      return;
    }

    onSearch?.(query.trim());
  }

  return (
    <>
      <header className="nmr-header">
        <div className="nmr-container nmr-header-inner">
          <Link href="/" className="nmr-logo">
              <StoreBrandLogo placement="header" />
            </Link>

          <form
            className="nmr-search"
            role="search"
            onSubmit={event => {
              event.preventDefault();
              searchProducts();
            }}
          >
            <input
              type="search"
              value={query}
              onChange={event => onQuery(event.target.value)}
              placeholder="Search in NuurMart..."
              aria-label="Search products"
            />
            <button type="submit" aria-label="Search">
              <Search size={22}/>
            </button>
          </form>

          <div className="nmr-header-actions">
            <Link href="/orders/track" className="nmr-action">
              <MapPin size={23} strokeWidth={1.8}/>
              <span>Track Order</span>
            </Link>

            <span
              className="nmr-action nmr-unavailable"
              title="Customer accounts coming soon"
              aria-label="Customer sign in coming soon"
            >
              <UserRound size={23} strokeWidth={1.8}/>
              <span>Sign In</span>
            </span>

            <span
              className="nmr-action nmr-unavailable"
              title="Wishlist page coming soon"
              aria-label="Wishlist page coming soon"
            >
              <Heart size={23} strokeWidth={1.8}/>
              <span>Wishlist</span>
            </span>

            <button
              type="button"
              className="nmr-action nmr-cart-action"
              onClick={onCart}
              aria-label={`Open cart, ${count} items`}
            >
              <span className="nmr-cart-icon">
                <ShoppingCart size={23} strokeWidth={1.8}/>
                {count > 0 && (
                  <i>{count}</i>
                )}
              </span>
              <span>Cart</span>
            </button>

            <button
              type="button"
              className="nmr-action nmr-menu-trigger"
              onClick={() => setMobileOpen(value => !value)}
              aria-label="Toggle categories"
              aria-expanded={mobileOpen}
            >
              {mobileOpen
                ? <X size={24}/>
                : <Menu size={24}/>}
              <span>More</span>
            </button>
          </div>
        </div>
      </header>

      <nav
        className={`nmr-navigation ${
          mobileOpen ? "nmr-navigation-open" : ""
        }`}
        aria-label="Product categories"
      >
        <div className="nmr-container nmr-navigation-inner">
          {navigation.map(category => (
            <button
              key={category}
              type="button"
              onClick={() => selectCategory(category)}
            >
              {category === "All" ? "Offer Zone" : category}
            </button>
          ))}

          <Link href="/collections">
            All Collections
          </Link>
        </div>
      </nav>
    </>
  );
}
