"use client";

// NUURMART_EVERYTHING_DASHBOARD_V1

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  BarChart3,
  Boxes,
  Eye,
  Package,
  RefreshCw,
  ShoppingBag,
  Users
} from "lucide-react";
import { AdminWorkspace } from "../AdminWorkspace";

const API = (
  "/api"
).replace(/\/$/, "");

type Product = {
  _id: string;
  status: string;
  stockQuantity: number;
};

type Category = {
  _id: string;
};

type Order = {
  _id: string;
  status: string;
  total: number;
};

type Data = {
  products: Product[];
  categories: Category[];
  orders: Order[];
};

async function loadList<T>(endpoint: string): Promise<T[]> {
  const response = await fetch(
    `${API}${endpoint}`,
    {
      credentials: "include",
      cache: "no-store"
    }
  );

  if (response.status === 401) {
    throw new Error("Admin session expired. Please sign in again.");
  }

  if (!response.ok) {
    throw new Error(`Unable to load ${endpoint}`);
  }

  const result = await response.json();

  if (!result.success || !Array.isArray(result.data)) {
    throw new Error(`Invalid API response: ${endpoint}`);
  }

  return result.data as T[];
}


type DailyAnalytics = {
  date: string;
  pageViews: number;
  productViews: number;
};

type TrafficOverview = {
  days: number;
  pageViews: number;
  uniqueVisitors: number;
  productViews: number;
  daily: DailyAnalytics[];
};

export default function AdminDashboardPage() {
  const [data, setData] = useState<Data>({
    products: [],
    categories: [],
    orders: []
  });

  const [loading, setLoading] = useState(true);

  // NUURMART_ANALYTICS_V2_FIXED
  const [trafficDays, setTrafficDays] = useState(7);
  const [trafficRefresh, setTrafficRefresh] = useState(0);

  const [traffic, setTraffic] =
    useState<TrafficOverview | null>(null);

  const [trafficLoading, setTrafficLoading] =
    useState(true);

  const [trafficError, setTrafficError] =
    useState("");

  useEffect(() => {
    let active = true;

    async function loadTraffic() {
      setTrafficLoading(true);
      setTrafficError("");

      try {
        const response = await fetch(
          `${API}/admin/analytics/overview?days=${trafficDays}`,
          {
            credentials: "include",
            cache: "no-store"
          }
        );

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(
            result.message || "Analytics unavailable"
          );
        }

        if (active) {
          setTraffic(result.data as TrafficOverview);
        }
      } catch (error) {
        if (active) {
          setTraffic(null);
          setTrafficError(
            error instanceof Error
              ? error.message
              : "Unable to load analytics"
          );
        }
      } finally {
        if (active) setTrafficLoading(false);
      }
    }

    void loadTraffic();

    return () => {
      active = false;
    };
  }, [trafficDays, trafficRefresh]);

  const maxViews = Math.max(
    1,
    ...(traffic?.daily.map(day => day.pageViews) ?? [])
  );


  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [products, categories, orders] =
        await Promise.all([
          loadList<Product>("/admin/products"),
          loadList<Category>("/admin/categories"),
          loadList<Order>("/admin/orders")
        ]);

      setData({ products, categories, orders });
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
    void refresh();
  }, [refresh]);

  const activeProducts = data.products.filter(
    p => p.status === "active"
  ).length;

  const outOfStock = data.products.filter(
    p => p.status === "active" &&
      p.stockQuantity <= 0
  ).length;

  const pendingOrders = data.orders.filter(
    o => o.status === "pending"
  ).length;

  const cards = [
    {
      name: "Products Loaded",
      count: data.products.length,
      icon: Package
    },
    {
      name: "Active Products",
      count: activeProducts,
      icon: Boxes
    },
    {
      name: "Recent Orders Loaded",
      count: data.orders.length,
      icon: ShoppingBag
    }
  ];

  return (
    <AdminWorkspace
      title="Dashboard Overview"
      subtitle="Manage your NuurMart store."
    >
      <div className="nex-overview">
        <div className="nex-page-heading">
          <span className="nex-eyebrow">
            NUURMART / OVERVIEW
          </span>
          <div className="nex-heading-row">
            <div>
              <h1>Dashboard Overview</h1>
              <p>
                Manage your NuurMart online store.
              </p>
            </div>
            <button
              type="button"
              className="nex-refresh"
              disabled={loading}
              onClick={() => {
                void refresh();
                setTrafficRefresh(value => value + 1);
              }}
            >
              <RefreshCw size={16}/>
              Refresh
            </button>
          </div>
        </div>

        {error && (
          <p className="nex-error" role="alert">{error}</p>
        )}

        <section className="nex-section">
          <div className="nex-section-heading">
            <div>
              <span className="nex-eyebrow">
                REAL WEBSITE TRAFFIC
              </span>
              <h2>Website Visitors</h2>
              <p>
                NuurMart website analytics from MongoDB.
              </p>
            </div>

            <div className="nex-traffic-filter">
              <button
                type="button"
                className={trafficDays === 7 ? "active" : ""}
                onClick={() => setTrafficDays(7)}
              >
                7 Days
              </button>

              <button
                type="button"
                className={trafficDays === 30 ? "active" : ""}
                onClick={() => setTrafficDays(30)}
              >
                30 Days
              </button>
            </div>
          </div>

          {trafficError && (
            <p className="nex-error" role="alert">
              {trafficError}
            </p>
          )}

          <div className="nex-metric-grid">
            {[
              {
                label: "Page Views",
                icon: Eye,
                value: traffic?.pageViews
              },
              {
                label: "Unique Sessions",
                icon: Users,
                value: traffic?.uniqueVisitors
              },
              {
                label: "Product Views",
                icon: Package,
                value: traffic?.productViews
              }
            ].map(item => (
              <article
                key={item.label}
                className="nex-metric-card"
              >
                <span className="nex-metric-icon">
                  <item.icon size={20}/>
                </span>
                <strong>
                  {trafficLoading || !traffic
                    ? "—"
                    : item.value?.toLocaleString("en-BD")}
                </strong>
                <small>{item.label}</small>
              </article>
            ))}
          </div>

          <div className="nex-chart-card">
            <div className="nex-chart-title">
              <h3>Daily Page Views</h3>
              <span>Last {trafficDays} Days · UTC</span>
            </div>

            {trafficLoading ? (
              <div className="nex-traffic-loading">
                Loading analytics...
              </div>
            ) : !traffic ? (
              <div className="nex-traffic-loading">
                Analytics unavailable.
              </div>
            ) : (
              <div className="nex-traffic-chart">
                {traffic.daily.map(day => (
                  <div
                    key={day.date}
                    className="nex-traffic-column"
                    title={`${day.date}: ${day.pageViews} views`}
                  >
                    <div className="nex-traffic-bar-area">
                      <span>
                        {day.pageViews > 0
                          ? day.pageViews
                          : ""}
                      </span>

                      <div
                        className="nex-traffic-bar"
                        style={{
                          height: `${
                            day.pageViews === 0
                              ? 2
                              : Math.max(
                                  5,
                                  day.pageViews / maxViews * 100
                                )
                          }%`
                        }}
                      />
                    </div>

                    <small>
                      {trafficDays === 7
                        ? day.date.slice(5)
                        : day.date.slice(8)}
                    </small>
                  </div>
                ))}
              </div>
            )}
          </div>

          <p className="nex-caption">
            Analytics are collected from installation onward.
            Unique Sessions are anonymous browser-session
            estimates, not verified individual people.
            Product views are included in Page Views.
            Data expires after approximately 90 days.
          </p>
        </section>

        <section className="nex-section nex-business-section">
          <div className="nex-section-heading">
            <div>
              <span className="nex-eyebrow">
                NUURMART INSIGHTS
              </span>
              <h2>Store Analytics</h2>
              <p>
                Live information from existing admin APIs.
              </p>
            </div>
            <Activity size={23}/>
          </div>

          <div className="nex-metric-grid">
            {cards.map(card => (
              <article
                key={card.name}
                className="nex-metric-card"
              >
                <span className="nex-metric-icon">
                  <card.icon size={20}/>
                </span>
                <strong>
                  {loading || error
                    ? "—"
                    : card.count.toLocaleString("en-BD")}
                </strong>
                <small>{card.name}</small>
              </article>
            ))}
          </div>

          <div className="nex-detail-grid">
            <article className="nex-detail-card">
              <span>Active Products Out of Stock</span>
              <strong>
                {loading || error ? "—" : outOfStock}
              </strong>
              <Link href="/admin/products">
                Manage Inventory <ArrowRight size={15}/>
              </Link>
            </article>

            <article className="nex-detail-card">
              <span>Pending Orders (Loaded)</span>
              <strong>
                {loading || error ? "—" : pendingOrders}
              </strong>
              <Link href="/admin/orders">
                Manage Orders <ArrowRight size={15}/>
              </Link>
            </article>

            <article className="nex-detail-card">
              <span>Categories Loaded</span>
              <strong>
                {loading || error
                  ? "—"
                  : data.categories.length}
              </strong>
              <Link href="/admin/categories">
                Manage Categories <ArrowRight size={15}/>
              </Link>
            </article>
          </div>

          <p className="nex-caption">
            Product API currently returns up to 500 records,
            and Orders API returns up to 100 recent records.
            These figures are not all-time store totals.
          </p>
        </section>
      </div>
    </AdminWorkspace>
  );
}
