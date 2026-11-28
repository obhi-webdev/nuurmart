"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { StoreHeader } from "./StoreHeader";
import { CartDrawer } from "./CartDrawer";
import { useCart } from "@/features/cart/use-cart";
import type { Category } from "@/features/products/catalog";
import { categoryUrl } from "@/features/products/routes";

export function GlobalStoreHeader() {
  const router = useRouter();
  const cart = useCart();

  const [query, setQuery] = useState("");
  const [cartOpen, setCartOpen] = useState(false);

  function navigateCategory(category: Category) {
    if (category === "All") {
      router.push("/collections");
      return;
    }

    router.push(categoryUrl(category));
  }

  function navigateSearch(value: string) {
    const term = value.trim();

    router.push(
      term
        ? "/collections?search=" + encodeURIComponent(term)
        : "/collections"
    );
  }

  return (
    <>
      <StoreHeader
        count={cart.count}
        query={query}
        onQuery={setQuery}
        onCart={() => setCartOpen(true)}
        onCategory={navigateCategory}
        onSearch={navigateSearch}
      />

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
