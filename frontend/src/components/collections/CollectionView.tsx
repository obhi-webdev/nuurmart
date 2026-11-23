"use client";

// NUURMART_COLLECTION_V4

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import {
  Search,
  ShoppingCart,
  ShoppingBag,
  ChevronDown,
  SlidersHorizontal,
  Leaf,
  X,
  Check,
  Heart
} from "lucide-react";

import type {
  Category,
  Product
} from "@/features/products/catalog";

import {
  formatPrice
} from "@/features/products/catalog";

import {
  categoryUrl,
  productUrl
} from "@/features/products/routes";

import { CartDrawer } from "@/components/layout/CartDrawer";
import { useCart } from "@/features/cart/use-cart";
import { useStoreCatalog } from "@/hooks/use-store-catalog";

type SortMode =
  | "featured"
  | "low"
  | "high"
  | "name";

export function CollectionView({
  initialCategory
}: {
  initialCategory: Category;
}) {
  const { products, categories, loading, error } =
    useStoreCatalog();

  const cart = useCart();

  const [category, setCategory] =
    useState<Category>(initialCategory);

  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortMode>("featured");

  const [priceLimit, setPriceLimit] =
    useState<number | null>(null);

  const [featuredOnly, setFeaturedOnly] = useState(false);
  const [discountOnly, setDiscountOnly] = useState(false);

  const [cartOpen, setCartOpen] = useState(false);
  const [mobileFilters, setMobileFilters] = useState(false);

  const [favorites, setFavorites] = useState<string[]>([]);

  const maximumPrice = useMemo(() => {
    const highest = Math.max(
      0,
      ...products.map(product => product.price)
    );

    return Math.max(
      1000,
      Math.ceil(highest / 100) * 100
    );
  }, [products]);

  const selectedPrice = Math.min(
    priceLimit ?? maximumPrice,
    maximumPrice
  );

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();

    const result = products.filter(product => {
      const categoryMatch =
        category === "All" ||
        product.category === category;

      const searchMatch =
        !term ||
        `${product.name} ${product.category} ${product.sku ?? ""}`
          .toLowerCase()
          .includes(term);

      const priceMatch =
        product.price <= selectedPrice;

      const featuredMatch =
        !featuredOnly || !!product.featured;

      const discountMatch =
        !discountOnly ||
        (
          typeof product.compareAt === "number" &&
          product.compareAt > product.price
        );

      return (
        categoryMatch &&
        searchMatch &&
        priceMatch &&
        featuredMatch &&
        discountMatch
      );
    });

    switch (sort) {
      case "low":
        result.sort((a, b) => a.price - b.price);
        break;

      case "high":
        result.sort((a, b) => b.price - a.price);
        break;

      case "name":
        result.sort((a, b) =>
          a.name.localeCompare(b.name)
        );
        break;

      default:
        result.sort((a, b) =>
          Number(!!b.featured) -
          Number(!!a.featured)
        );
    }

    return result;
  }, [
    products,
    category,
    query,
    sort,
    selectedPrice,
    featuredOnly,
    discountOnly
  ]);

  function changeCategory(next: Category) {
    setCategory(next);
    setMobileFilters(false);

    const url = next === "All"
      ? "/collections"
      : categoryUrl(next);

    window.history.replaceState(null, "", url);
  }

  function resetFilters() {
    setCategory("All");
    setQuery("");
    setSort("featured");
    setPriceLimit(null);
    setFeaturedOnly(false);
    setDiscountOnly(false);
    setMobileFilters(false);

    window.history.replaceState(
      null,
      "",
      "/collections"
    );
  }

  function addToCart(product: Product) {
    const outOfStock =
      product.stockQuantity !== undefined &&
      product.stockQuantity <= 0;

    if (outOfStock) return;

    cart.add(product);
    setCartOpen(true);
  }

  function toggleFavorite(id: string) {
    setFavorites(current =>
      current.includes(id)
        ? current.filter(item => item !== id)
        : [...current, id]
    );
  }

  const filters = (
    <>
      <div className="nmof-filter-box">
        <div className="nmof-filter-title">
          <h3>PRICE RANGE</h3>
          <span>−</span>
        </div>

        <div className="nmof-price-labels">
          <span>৳0</span>
          <strong>{formatPrice(selectedPrice)}</strong>
        </div>

        <input
          className="nmof-range"
          type="range"
          min={0}
          max={maximumPrice}
          step={100}
          value={selectedPrice}
          onChange={event =>
            setPriceLimit(Number(event.target.value))
          }
          aria-label="Maximum product price"
        />
      </div>

      <div className="nmof-filter-box">
        <div className="nmof-filter-title">
          <h3>CATEGORIES</h3>
          <span>−</span>
        </div>

        <div className="nmof-category-list">
          {categories.map(item => {
            const count = item.name === "All"
              ? products.length
              : products.filter(
                  p => p.category === item.name
                ).length;

            return (
              <button
                type="button"
                key={item.name}
                onClick={() =>
                  changeCategory(item.name)
                }
                className={
                  category === item.name
                    ? "active"
                    : ""
                }
              >
                <span>
                  {item.name === "All"
                    ? "All Products"
                    : item.name}
                </span>
                <small>{count}</small>
              </button>
            );
          })}
        </div>
      </div>

      <div className="nmof-filter-box">
        <div className="nmof-filter-title">
          <h3>PRODUCT FLAG</h3>
          <span>−</span>
        </div>

        <label className="nmof-check">
          <input
            type="checkbox"
            checked={featuredOnly}
            onChange={event =>
              setFeaturedOnly(event.target.checked)
            }
          />
          <span>Best Selling / Featured</span>
        </label>

        <label className="nmof-check">
          <input
            type="checkbox"
            checked={discountOnly}
            onChange={event =>
              setDiscountOnly(event.target.checked)
            }
          />
          <span>Discount Offers</span>
        </label>
      </div>

      <button
        className="nmof-reset"
        type="button"
        onClick={resetFilters}
      >
        Reset All Filters
      </button>
    </>
  );

  return (
    <>
      <header className="nmof-header">
        <div className="nmof-header-inner">
          <Link href="/" className="nmof-logo">
            <span><Leaf size={24}/></span>
            <strong>NUUR<span>MART</span></strong>
          </Link>

          <label className="nmof-header-search">
            <input
              type="search"
              placeholder="Search your favourite products..."
              value={query}
              onChange={event =>
                setQuery(event.target.value)
              }
            />
            <Search size={21}/>
          </label>

          <div className="nmof-header-actions">
            <Link href="/orders/track">
              <ShoppingBag size={21}/>
              <span>Track Order</span>
            </Link>

            <button
              type="button"
              onClick={() => setCartOpen(true)}
            >
              <ShoppingCart size={22}/>
              <span>Cart ({cart.count})</span>
            </button>
          </div>
        </div>
      </header>

      <nav
        className="nmof-nav"
        aria-label="Product categories"
      >
        <div className="nmof-nav-inner">
          <Link
            href="/collections"
            className={
              category === "All" ? "active" : ""
            }
            onClick={() => setCategory("All")}
          >
            Shop All
          </Link>

          {categories
            .filter(item => item.name !== "All")
            .map(item => (
              <Link
                key={item.name}
                href={categoryUrl(item.name)}
                className={
                  category === item.name
                    ? "active"
                    : ""
                }
                onClick={() =>
                  setCategory(item.name)
                }
              >
                {item.name}
              </Link>
            ))}
        </div>
      </nav>

      <main className="nmof-page">
        <div className="nmof-container">
          <div className="nmof-page-heading">
            <div>
              <h1>
                {category === "All"
                  ? "Shop All Products"
                  : category}
              </h1>
            </div>

            <div className="nmof-breadcrumb">
              <Link href="/">Home</Link>
              <span>›</span>
              <span>
                {category === "All"
                  ? "Collections"
                  : category}
              </span>
            </div>
          </div>

          <div className="nmof-layout">

            <aside className="nmof-sidebar">
              {filters}
            </aside>

            <div className="nmof-main">

              <div className="nmof-toolbar">
                <div className="nmof-toolbar-left">
                  <button
                    type="button"
                    className="nmof-mobile-filter-button"
                    onClick={() =>
                      setMobileFilters(true)
                    }
                  >
                    <SlidersHorizontal size={17}/>
                    Filters
                  </button>

                  <span>Sort By:</span>

                  <select
                    value={sort}
                    onChange={event =>
                      setSort(
                        event.target.value as SortMode
                      )
                    }
                    aria-label="Sort products"
                  >
                    <option value="featured">
                      Default Sorting
                    </option>
                    <option value="low">
                      Price: Low to High
                    </option>
                    <option value="high">
                      Price: High to Low
                    </option>
                    <option value="name">
                      Name: A to Z
                    </option>
                  </select>
                </div>

                <span className="nmof-toolbar-count">
                  {filtered.length} Products
                </span>
              </div>

              {error ? (
                <div className="nmof-empty" role="alert">
                  <h2>Unable to load products</h2>
                  <p>{error}</p>
                </div>
              ) : loading ? (
                <div
                  className="nmof-empty"
                  role="status"
                >
                  <h2>Loading products...</h2>
                </div>
              ) : filtered.length === 0 ? (
                <div className="nmof-empty">
                  <h2>No products found</h2>
                  <p>
                    Try adjusting your search,
                    category or price range.
                  </p>
                  <button
                    type="button"
                    onClick={resetFilters}
                  >
                    Reset Filters
                  </button>
                </div>
              ) : (
                <div className="nmof-product-grid">
                  {filtered.map(product => {
                    const soldOut =
                      product.stockQuantity !== undefined &&
                      product.stockQuantity <= 0;

                    const discounted =
                      typeof product.compareAt === "number" &&
                      product.compareAt > product.price;

                    const discountPercent = discounted
                      ? Math.round(
                          (
                            (product.compareAt! - product.price) /
                            product.compareAt!
                          ) * 100
                        )
                      : 0;

                    const favorite =
                      favorites.includes(product.id);

                    return (
                      <article
                        className="nmof-card"
                        key={product.id}
                      >
                        <div className="nmof-card-media">

                          {product.featured && (
                            <span className="nmof-best-badge">
                              Best Selling
                            </span>
                          )}

                          {discountPercent > 0 && (
                            <span className="nmof-save-badge">
                              Save {discountPercent}%
                            </span>
                          )}

                          <button
                            type="button"
                            className={
                              favorite
                                ? "nmof-favorite active"
                                : "nmof-favorite"
                            }
                            onClick={() =>
                              toggleFavorite(product.id)
                            }
                            aria-label={
                              favorite
                                ? `Remove ${product.name} from favourites`
                                : `Save ${product.name} as favourite`
                            }
                            aria-pressed={favorite}
                          >
                            <Heart
                              size={17}
                              fill={
                                favorite
                                  ? "currentColor"
                                  : "none"
                              }
                            />
                          </button>

                          <Link
                            href={productUrl(product.id)}
                            className="nmof-product-image"
                          >
                            <Image
                              src={product.image}
                              alt={product.name}
                              fill
                              unoptimized
                              sizes="(max-width: 650px) 45vw, (max-width: 1100px) 30vw, 230px"
                            />
                          </Link>
                        </div>

                        <div className="nmof-card-content">
                          <Link
                            href={productUrl(product.id)}
                            className="nmof-card-name"
                          >
                            {product.name}
                          </Link>

                          <span className="nmof-card-unit">
                            {product.unit}
                          </span>

                          <div className="nmof-card-price">
                            <strong>
                              {formatPrice(product.price)}
                            </strong>

                            {discounted && (
                              <del>
                                {formatPrice(product.compareAt!)}
                              </del>
                            )}
                          </div>

                          <button
                            type="button"
                            className="nmof-add-cart"
                            disabled={soldOut}
                            onClick={() =>
                              addToCart(product)
                            }
                          >
                            <ShoppingCart size={16}/>
                            {soldOut
                              ? "Out of Stock"
                              : "Add To Cart"}
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      {mobileFilters && (
        <div className="nmof-mobile-overlay">
          <button
            type="button"
            className="nmof-overlay-backdrop"
            onClick={() =>
              setMobileFilters(false)
            }
            aria-label="Close filters"
          />

          <aside
            className="nmof-mobile-sidebar"
            aria-label="Product filters"
          >
            <div className="nmof-mobile-sidebar-head">
              <strong>Filter Products</strong>

              <button
                type="button"
                onClick={() =>
                  setMobileFilters(false)
                }
                aria-label="Close filters"
              >
                <X size={21}/>
              </button>
            </div>

            {filters}

            <button
              type="button"
              className="nmof-show-results"
              onClick={() =>
                setMobileFilters(false)
              }
            >
              <Check size={17}/>
              Show {filtered.length} Products
            </button>
          </aside>
        </div>
      )}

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
