"use client";

// NUURMART_CUSTOMERS_V9_FIXED

import { useEffect, useState } from "react";
import {
  Users,
  ShoppingBag,
  Repeat2,
  Search,
  RefreshCw,
  X,
  ChevronLeft,
  ChevronRight
} from "lucide-react";
import { AdminWorkspace } from "../AdminWorkspace";
import "./customers.css";

type Customer = {
  name: string;
  phone: string;
  district: string;
  latestOrderId: string;
  lastOrderAt: string;
  orderCount: number;
  cancelledCount: number;
  nonCancelledValue: number;
  paidValue: number;
};

type Order = {
  _id: string;
  orderNumber: string;
  createdAt: string;
  status: string;
  paymentStatus: string;
  total: number;
  items: {
    name: string;
    quantity: number;
    lineTotal: number;
  }[];
};

type CustomerData = {
  customers: Customer[];
  summary: {
    totalCustomers: number;
    totalOrders: number;
    repeatCustomers: number;
    nonCancelledValue: number;
  };
  page: number;
  totalPages: number;
};

const money = (value: number) =>
  "৳" + value.toLocaleString("en-BD");

const date = (value: string) =>
  new Date(value).toLocaleDateString("en-BD", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  });

export default function CustomersPage() {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const [data, setData] = useState<CustomerData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [selected, setSelected] = useState<Customer | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ordersError, setOrdersError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    const timer = window.setTimeout(async () => {
      setLoading(true);
      setError("");

      try {
        const query = new URLSearchParams({
          page: String(page),
          limit: "20",
          search
        });

        const response = await fetch(
          `/api/admin/customers?${query}`,
          {
            credentials: "include",
            cache: "no-store",
            signal: controller.signal
          }
        );

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(
            result.message || "Unable to load customers"
          );
        }

        if (!controller.signal.aborted) {
          setData(result.data as CustomerData);
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(
            err instanceof Error
              ? err.message
              : "Customer request failed"
          );
          setData(null);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }, search ? 300 : 0);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [search, page, revision]);

  useEffect(() => {
    if (!selected) return;

    const controller = new AbortController();

    setOrders([]);
    setOrdersError("");
    setOrdersLoading(true);

    void (async () => {
      try {
        const response = await fetch(
          `/api/admin/customers/${selected.latestOrderId}/orders`,
          {
            credentials: "include",
            cache: "no-store",
            signal: controller.signal
          }
        );

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(
            result.message || "Unable to load order history"
          );
        }

        if (!controller.signal.aborted) {
          setOrders(result.data as Order[]);
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setOrdersError(
            err instanceof Error
              ? err.message
              : "Unable to load history"
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setOrdersLoading(false);
        }
      }
    })();

    return () => controller.abort();
  }, [selected]);

  const metrics = [
    {
      label: "Total Customers",
      value: data?.summary.totalCustomers,
      icon: Users
    },
    {
      label: "Total Orders",
      value: data?.summary.totalOrders,
      icon: ShoppingBag
    },
    {
      label: "Repeat Customers",
      value: data?.summary.repeatCustomers,
      icon: Repeat2
    }
  ];

  return (
    <AdminWorkspace
      title="Customers"
      subtitle="Customer directory and order history"
    >
      <div className="ncu-page">
        <div className="ncu-heading">
          <div>
            <span className="nex-eyebrow">
              NUURMART / CUSTOMERS
            </span>
            <h1>Customer Management</h1>
            <p>Customer records derived from real orders.</p>
          </div>

          <button
            type="button"
            className="ncu-button"
            onClick={() => setRevision(x => x + 1)}
          >
            <RefreshCw size={16}/>
            Refresh
          </button>
        </div>

        {error && (
          <p className="ncu-error" role="alert">{error}</p>
        )}

        <div className="ncu-stats">
          {metrics.map(item => (
            <article key={item.label} className="ncu-stat">
              <span className="ncu-stat-icon">
                <item.icon size={20}/>
              </span>
              <strong>
                {loading || !data
                  ? "—"
                  : item.value?.toLocaleString("en-BD")}
              </strong>
              <small>{item.label}</small>
            </article>
          ))}
        </div>

        <section className="ncu-panel">
          <div className="ncu-panel-header">
            <div>
              <span className="nex-eyebrow">
                CUSTOMER DIRECTORY
              </span>
              <h2>All Customers</h2>
            </div>

            <label className="ncu-search">
              <Search size={16}/>
              <input
                type="search"
                placeholder="Search name, phone, district"
                value={search}
                onChange={event => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
              />
            </label>
          </div>

          <div className="ncu-table-wrap">
            <table className="ncu-table">
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Phone</th>
                  <th>District</th>
                  <th>Orders</th>
                  <th>Order Value</th>
                  <th>Last Order</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {loading || !data?.customers.length ? (
                  <tr>
                    <td colSpan={7} className="ncu-empty">
                      {loading
                        ? "Loading customers..."
                        : "No customers found."}
                    </td>
                  </tr>
                ) : (
                  data.customers.map(customer => (
                    <tr key={customer.latestOrderId}>
                      <td>
                        <strong>{customer.name}</strong>
                        <small className="ncu-muted">
                          {customer.orderCount > 1
                            ? "Repeat customer"
                            : "Customer"}
                        </small>
                      </td>
                      <td>{customer.phone}</td>
                      <td>{customer.district}</td>
                      <td>{customer.orderCount}</td>
                      <td>
                        {money(customer.nonCancelledValue)}
                      </td>
                      <td>{date(customer.lastOrderAt)}</td>
                      <td>
                        <button
                          type="button"
                          className="ncu-button"
                          onClick={() => setSelected(customer)}
                        >
                          View Orders
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="ncu-pagination">
            <span>
              {data?.summary.totalCustomers ?? 0} customers
            </span>
            <div>
              <button
                type="button"
                disabled={loading || page <= 1}
                onClick={() => setPage(p => p - 1)}
                aria-label="Previous page"
              >
                <ChevronLeft size={17}/>
              </button>
              <span>
                Page {page} / {data?.totalPages ?? 1}
              </span>
              <button
                type="button"
                disabled={
                  loading ||
                  page >= (data?.totalPages ?? 1)
                }
                onClick={() => setPage(p => p + 1)}
                aria-label="Next page"
              >
                <ChevronRight size={17}/>
              </button>
            </div>
          </div>
        </section>

        <p className="ncu-note">
          Customer identity is estimated from phone numbers.
          Order Value excludes cancelled orders but does not
          represent confirmed received revenue.
        </p>
      </div>

      {selected && (
        <div
          className="ncu-backdrop"
          onClick={() => setSelected(null)}
        >
          <aside
            className="ncu-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Customer order history"
            onClick={event => event.stopPropagation()}
          >
            <div className="ncu-drawer-header">
              <div>
                <span className="nex-eyebrow">ORDER HISTORY</span>
                <h2>{selected.name}</h2>
                <p>{selected.phone}</p>
              </div>

              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Close"
              >
                <X size={20}/>
              </button>
            </div>

            {ordersLoading ? (
              <p>Loading orders...</p>
            ) : ordersError ? (
              <p className="ncu-error">{ordersError}</p>
            ) : (
              <>
                {orders.map(order => (
                  <article className="ncu-order" key={order._id}>
                    <div className="ncu-order-top">
                      <strong>#{order.orderNumber}</strong>
                      <span>{order.status}</span>
                    </div>
                    <small>{date(order.createdAt)}</small>

                    <div className="ncu-items">
                      {order.items.map((item, index) => (
                        <p key={index}>
                          {item.name} × {item.quantity}
                        </p>
                      ))}
                    </div>

                    <div className="ncu-order-top">
                      <small>{order.paymentStatus}</small>
                      <strong>{money(order.total)}</strong>
                    </div>
                  </article>
                ))}

                {!orders.length && (
                  <p>No orders found.</p>
                )}

                {orders.length === 100 && (
                  <p className="ncu-note">
                    Showing the latest 100 orders.
                  </p>
                )}
              </>
            )}
          </aside>
        </div>
      )}
    </AdminWorkspace>
  );
}
