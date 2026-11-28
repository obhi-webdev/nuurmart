"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  ArrowRight,
  Boxes,
  CheckCircle2,
  CircleAlert,
  Package,
  RefreshCw,
  ShoppingBag,
  Tag
} from "lucide-react";
import { AdminWorkspace } from "../AdminWorkspace";

const API = (
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:5001/api"
).replace(/\/$/, "");

type Product = {
  status: string;
  stockQuantity: number;
  trackInventory?: boolean;
};

type Category = {
  _id: string;
};

type Order = {
  _id: string;
  status: string;
  total: number;
};

type Summary = {
  products: number;
  active: number;
  drafts: number;
  outOfStock: number;
  categories: number;
  recentOrders: number;
};

const initial: Summary = {
  products: 0,
  active: 0,
  drafts: 0,
  outOfStock: 0,
  categories: 0,
  recentOrders: 0
};

async function getList<T>(path: string): Promise<T[]> {
  const response = await fetch(`${API}${path}`, {
    credentials: "include",
    cache: "no-store"
  });

  if (!response.ok) {
    throw new Error(`Cannot load ${path}`);
  }

  const result = await response.json();

  if (!result.success || !Array.isArray(result.data)) {
    throw new Error("Unexpected admin API response");
  }

  return result.data as T[];
}

export default function AdminDashboardPage() {
  const [summary, setSummary] = useState(initial);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [products, categories, orders] =
        await Promise.all([
          getList<Product>("/admin/products"),
          getList<Category>("/admin/categories"),
          getList<Order>("/admin/orders")
        ]);

      setSummary({
        products: products.length,
        active: products.filter(
          p => p.status === "active"
        ).length,
        drafts: products.filter(
          p => p.status === "draft"
        ).length,
        outOfStock: products.filter(
          p =>
            p.status === "active" &&
            p.trackInventory !== false &&
            p.stockQuantity <= 0
        ).length,
        categories: categories.length,
        recentOrders: orders.length
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load dashboard"
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const metrics = [
    {
      title: "Products",
      value: summary.products,
      icon: Package
    },
    {
      title: "Active Products",
      value: summary.active,
      icon: CheckCircle2
    },
    {
      title: "Draft Products",
      value: summary.drafts,
      icon: Boxes
    },
    {
      title: "Out of Stock",
      value: summary.outOfStock,
      icon: CircleAlert
    },
    {
      title: "Categories",
      value: summary.categories,
      icon: Tag
    },
    {
      title: "Recent Orders (up to 100)",
      value: summary.recentOrders,
      icon: ShoppingBag
    }
  ];

  return (
    <AdminWorkspace
      title="Admin Dashboard"
      subtitle="Manage products, orders and store operations."
    >
      <div className="nrv-page-title">
        <div>
          <h2>Store Overview</h2>
          <p>
            Your latest available catalog and order data.
          </p>
        </div>

        <button
          type="button"
          className="nrv-orange-button"
          onClick={() => void load()}
          disabled={loading}
        >
          <RefreshCw size={16}/>
          Refresh
        </button>
      </div>

      {error && (
        <p className="nrv-error" role="alert">{error}</p>
      )}

      <div className="nrv-stat-grid nrv-dashboard-stats">
        {metrics.map(metric => (
          <article className="nrv-stat" key={metric.title}>
            <span className="nrv-stat-icon">
              <metric.icon size={20}/>
            </span>
            <p>{metric.title}</p>
            <strong>
              {loading || error
                ? "—"
                : metric.value.toLocaleString("en-BD")}
            </strong>
          </article>
        ))}
      </div>

      <section className="nrv-panel nrv-management">
        <div className="nrv-panel-title">
          <h3>Management Center</h3>
          <p>Open the tools available in NuurMart.</p>
        </div>

        <div className="nrv-management-grid">
          {[
            {
              title: "Products & ImageKit",
              href: "/admin/products",
              icon: Package
            },
            {
              title: "Categories",
              href: "/admin/categories",
              icon: Tag
            },
            {
              title: "Orders",
              href: "/admin/orders",
              icon: ShoppingBag
            }
          ].map(item => (
            <Link
              href={item.href}
              key={item.href}
              className="nrv-manager"
            >
              <item.icon size={24}/>
              <strong>{item.title}</strong>
              <span>
                Open Manager <ArrowRight size={15}/>
              </span>
            </Link>
          ))}
        </div>

        <p className="nrv-data-note">
          Current admin APIs return up to 500 products
          and up to 100 recent orders.
          These metrics are based on returned records.
        </p>
      </section>
    </AdminWorkspace>
  );
}
