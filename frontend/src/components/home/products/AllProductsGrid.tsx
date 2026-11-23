"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import {
  Search,
  ShoppingCart,
  ArrowRight,
  SlidersHorizontal
} from "lucide-react";
import { useCart } from "@/features/cart/use-cart";
import { useStoreCatalog } from "@/hooks/use-store-catalog";
import {
  formatPrice,
  type Product
} from "@/features/products/catalog";
import { productUrl } from "@/features/products/routes";

type SortMode = "default" | "low" | "high" | "name";

export function AllProductsGrid() {
  const { products } = useStoreCatalog();
  const cart = useCart();

  const [category, setCategory] = useState("All");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortMode>("default");

  const categories = useMemo(() => {
    return [
      "All",
      ...Array.from(
        new Set(products.map(p => String(p.category)))
      ).filter(Boolean)
    ];
  }, [products]);

  const filtered = useMemo(() => {
    const text = query.trim().toLowerCase();

    const result = products.filter(product => {
      const matchesCategory =
        category === "All" ||
        String(product.category) === category;

      const matchesSearch =
        !text ||
        product.name.toLowerCase().includes(text) ||
        String(product.category).toLowerCase().includes(text);

      return matchesCategory && matchesSearch;
    });

    if (sort === "low") {
      result.sort((a, b) => a.price - b.price);
    }

    if (sort === "high") {
      result.sort((a, b) => b.price - a.price);
    }

    if (sort === "name") {
      result.sort((a, b) => a.name.localeCompare(b.name));
    }

    return result;
  }, [products, category, query, sort]);

  return (
    <section className="nmap-section" id="all-products">
      <div className="nmap-container">

        <div className="nmap-heading">
          <div>
            <span className="nmap-eyebrow">
              EXPLORE NUURMART
            </span>
            <h2>All Products</h2>
            <p>
              Discover everything in our grocery collection.
            </p>
          </div>

          <span className="nmap-count">
            {filtered.length} Products
          </span>
        </div>

        <div className="nmap-toolbar">
          <div className="nmap-search">
            <Search size={18}/>
            <input
              type="search"
              placeholder="Search all products..."
              value={query}
              onChange={e => setQuery(e.target.value)}
              aria-label="Search all products"
            />
          </div>

          <div className="nmap-sort">
            <SlidersHorizontal size={17}/>
            <select
              value={sort}
              onChange={e =>
                setSort(e.target.value as SortMode)
              }
              aria-label="Sort products"
            >
              <option value="default">Default Sorting</option>
              <option value="low">Price: Low to High</option>
              <option value="high">Price: High to Low</option>
              <option value="name">Name: A to Z</option>
            </select>
          </div>
        </div>

        <div className="nmap-filters">
          {categories.map(name => (
            <button
              key={name}
              type="button"
              className={
                category === name ? "active" : ""
              }
              onClick={() => setCategory(name)}
              aria-pressed={category === name}
            >
              {name}
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <div className="nmap-empty">
            <p>No products found.</p>
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setCategory("All");
              }}
            >
              Clear Filters
            </button>
          </div>
        ) : (
          <div className="nmap-grid">
            {filtered.map((product: Product) => {
              const outOfStock =
                product.stockQuantity !== undefined &&
                product.stockQuantity <= 0;

              const discount =
                typeof product.compareAt === "number" &&
                product.compareAt > product.price;

              return (
                <article
                  className="nmap-card"
                  key={product.id}
                >
                  {discount && (
                    <span className="nmap-sale">SALE</span>
                  )}

                  <Link
                    href={productUrl(product.id)}
                    className="nmap-image"
                  >
                    <Image
                      src={
                        product.image ||
                        "/images/products/honey.jpg"
                      }
                      alt={product.name}
                      fill
                      unoptimized
                      sizes="(max-width: 640px) 46vw, (max-width: 1000px) 30vw, 220px"
                    />
                  </Link>

                  <div className="nmap-info">
                    <span className="nmap-category">
                      {product.category}
                    </span>

                    <Link
                      href={productUrl(product.id)}
                      className="nmap-name"
                    >
                      {product.name}
                    </Link>

                    <div className="nmap-price">
                      <strong>
                        {formatPrice(product.price)}
                      </strong>

                      {discount && (
                        <del>
                          {formatPrice(product.compareAt!)}
                        </del>
                      )}
                    </div>

                    <div className="nmap-stock">
                      {outOfStock
                        ? "Out of Stock"
                        : "Available"}
                    </div>

                    <button
                      type="button"
                      className="nmap-cart"
                      disabled={outOfStock}
                      onClick={() => cart.add(product)}
                    >
                      <ShoppingCart size={16}/>
                      {outOfStock
                        ? "Out of Stock"
                        : "Add To Cart"}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        <div className="nmap-footer">
          <Link href="/collections">
            Explore Collections
            <ArrowRight size={17}/>
          </Link>
        </div>
      </div>
    </section>
  );
}
