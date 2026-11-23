"use client";

import Image from "next/image";
import Link from "next/link";
import { Flame, ShoppingCart } from "lucide-react";
import { useCart } from "@/features/cart/use-cart";
import { formatPrice, type Product } from "@/features/products/catalog";
import { productUrl } from "@/features/products/routes";
import { useStoreCatalog } from "@/hooks/use-store-catalog";

function saveAmount(product: Product) {
  if (!product.compareAt || product.compareAt <= product.price) return 0;
  return product.compareAt - product.price;
}

export function TopSellingProducts() {
  const { products } = useStoreCatalog();
  const cart = useCart();

  const featuredProducts = products.filter((item) => item.featured);
  const items = (featuredProducts.length ? featuredProducts : products).slice(0, 4);

  function handleAddToCart(product: Product) {
    cart.add(product);
  }

  function handleBuyNow(product: Product) {
    cart.add(product);
    window.location.href = "/checkout";
  }

  if (!items.length) return null;

  return (
    <section className="nm-top-selling" aria-labelledby="nm-top-selling-title">
      <div className="nm-top-selling-head">
        <h2 id="nm-top-selling-title">Top Selling Products</h2>
      </div>

      <div className="nm-top-selling-grid">
        {items.map((product) => {
          const saved = saveAmount(product);

          return (
            <article className="nm-top-selling-card" key={product.id}>
              <span className="nm-top-selling-badge">
                <Flame size={14} />
                Best Selling
              </span>

              <Link
                href={productUrl(product.id)}
                className="nm-top-selling-media"
                aria-label={product.name}
              >
                <Image
                  src={product.image}
                  alt={product.name}
                  fill
                  sizes="(max-width: 900px) 100vw, 40vw"
                  className="nm-top-selling-image"
                />
              </Link>

              <div className="nm-top-selling-content">
                <h3>
                  <Link href={productUrl(product.id)}>
                    {product.name}
                  </Link>
                </h3>

                <div className="nm-top-selling-price">
                  <strong>{formatPrice(product.price)}</strong>
                  {product.compareAt ? (
                    <del>{formatPrice(product.compareAt)}</del>
                  ) : null}
                </div>

                {saved > 0 ? (
                  <div className="nm-top-selling-save">
                    Save {formatPrice(saved)}
                  </div>
                ) : null}

                <div className="nm-top-selling-actions">
                  <button
                    type="button"
                    className="nm-top-selling-btn nm-top-selling-btn-outline"
                    onClick={() => handleAddToCart(product)}
                  >
                    <ShoppingCart size={16} />
                    Add To Cart
                  </button>

                  <button
                    type="button"
                    className="nm-top-selling-btn nm-top-selling-btn-primary"
                    onClick={() => handleBuyNow(product)}
                  >
                    Buy now
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
