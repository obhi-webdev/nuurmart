export type Category =
  | "All"
  | "Honey"
  | "Dates"
  | "Oil & Ghee"
  | "Spices"
  | "Nuts & Seeds"
  | "Organic Foods";

export type Product = {
  id: string;
  name: string;
  category: Exclude<Category, "All">;
  price: number;
  compareAt?: number;
  unit: string;
  image: string;
  images?: string[];
  accent: string;
  badge?: string;
  featured?: boolean;
  shortDescription?: string;
  description?: string;
  stockQuantity?: number;
  trackInventory?: boolean;
  sku?: string;
};

export const categories: {
  name: Category;
  icon: string;
  description: string;
}[] = [
  { name: "All", icon: "✦", description: "Everything" },
  { name: "Honey", icon: "🍯", description: "Pure & natural" },
  { name: "Dates", icon: "🌴", description: "Premium selection" },
  { name: "Oil & Ghee", icon: "🫒", description: "Everyday purity" },
  { name: "Spices", icon: "🌶️", description: "Freshly selected" },
  { name: "Nuts & Seeds", icon: "🥜", description: "Wholesome nutrition" },
  { name: "Organic Foods", icon: "🌾", description: "Better living" },
];

// NUURMART_NO_STATIC_DEMO_PRODUCTS_V14
// Products must be loaded from the backend catalog.
// No hardcoded demonstration products.
export const products: Product[] = [];

export function formatPrice(value: number) {
  return `৳${value.toLocaleString("en-BD")}`;
}
