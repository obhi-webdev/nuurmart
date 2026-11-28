"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Eye,
  PackageCheck,
  RefreshCw,
  Search,
  ShoppingBag,
  Truck,
  Wallet
} from "lucide-react";
import { AdminWorkspace } from "../AdminWorkspace";
import { formatPrice } from "@/features/products/catalog";

const API = (
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:5001/api"
).replace(/\/$/, "");

type Status =
  | "pending"
  | "confirmed"
  | "packed"
  | "shipped"
  | "delivered"
  | "cancelled";

type Order = {
  _id: string;
  orderNumber: string;
  createdAt: string;
  customer: {
    name: string;
    phone: string;
    district: string;
    address: string;
    note: string;
  };
  items: {
    name: string;
    quantity: number;
    unitPrice: number;
  }[];
  status: Status;
  subtotal: number;
  deliveryFee: number;
  total: number;
  paymentMethod: string;
  paymentStatus: string;
};

const transitions: Record<Status, Status[]> = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["packed", "cancelled"],
  packed: ["shipped", "cancelled"],
  shipped: ["delivered"],
  delivered: [],
  cancelled: []
};

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [payment, setPayment] = useState("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [pageSize, setPageSize] = useState(20);
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Order | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        `${API}/admin/orders`,
        {
          credentials: "include",
          cache: "no-store"
        }
      );

      if (!response.ok) {
        throw new Error("Unable to load orders");
      }

      const result = await response.json();

      if (!result.success || !Array.isArray(result.data)) {
        throw new Error("Invalid orders response");
      }

      setOrders(result.data as Order[]);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Order loading failed"
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();

    return orders.filter(order => {
      const text = [
        order.orderNumber,
        order.customer.name,
        order.customer.phone
      ].join(" ").toLowerCase();

      const date = order.createdAt.slice(0, 10);

      return (
        (!term || text.includes(term)) &&
        (status === "all" || order.status === status) &&
        (
          payment === "all" ||
          order.paymentStatus.toLowerCase() === payment
        ) &&
        (!from || date >= from) &&
        (!to || date <= to)
      );
    });
  }, [orders, query, status, payment, from, to]);

  const total = filtered.reduce(
    (sum, order) => sum + order.total,
    0
  );

  const unpaid = filtered
    .filter(order =>
      order.paymentStatus.toLowerCase() !== "paid" &&
      order.status !== "cancelled"
    )
    .reduce((sum, order) => sum + order.total, 0);

  const pages = Math.max(
    1,
    Math.ceil(filtered.length / pageSize)
  );

  const visible = filtered.slice(
    (Math.min(page, pages) - 1) * pageSize,
    Math.min(page, pages) * pageSize
  );

  function reset() {
    setQuery("");
    setStatus("all");
    setPayment("all");
    setFrom("");
    setTo("");
    setPage(1);
  }

  async function changeStatus(
    order: Order,
    next: Status
  ) {
    if (updating) return;

    if (
      next === "cancelled" &&
      !window.confirm(
        `Cancel ${order.orderNumber} and release reserved stock?`
      )
    ) return;

    setUpdating(order._id);
    setError("");
    setMessage("");

    try {
      const response = await fetch(
        `${API}/admin/orders/${order._id}/status`,
        {
          method: "PATCH",
          credentials: "include",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({ status: next })
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Status update failed"
        );
      }

      setMessage(
        `${order.orderNumber} updated to ${next}`
      );
      setSelected(null);
      await load();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Status update failed"
      );
    } finally {
      setUpdating(null);
    }
  }

  return (
    <AdminWorkspace
      title="Admin Dashboard"
      subtitle="Manage products, orders and store operations."
      search={query}
      onSearch={value => {
        setQuery(value);
        setPage(1);
      }}
    >
      <div className="nrv-page-title">
        <div>
          <h2>Orders</h2>
          <p>
            Manage order statuses, customer details
            and Cash on Delivery orders.
          </p>
        </div>
        <button
          type="button"
          className="nrv-orange-button"
          onClick={() => void load()}
          disabled={loading}
        >
          <RefreshCw size={16}/>
          Refresh Orders
        </button>
      </div>

      {error && (
        <p className="nrv-error" role="alert">{error}</p>
      )}

      {message && (
        <p className="nrv-success" role="status">{message}</p>
      )}

      <div className="nrv-stat-grid">
        {[
          {
            name: "Filtered Orders",
            value: String(filtered.length),
            icon: ShoppingBag
          },
          {
            name: "Filtered Order Value",
            value: formatPrice(total),
            icon: PackageCheck
          },
          {
            name: "Unpaid Order Value",
            value: formatPrice(unpaid),
            icon: Wallet
          },
          {
            name: "Delivered Orders",
            value: String(
              filtered.filter(
                o => o.status === "delivered"
              ).length
            ),
            icon: Truck
          }
        ].map(item => (
          <article className="nrv-stat" key={item.name}>
            <span className="nrv-stat-icon">
              <item.icon size={20}/>
            </span>
            <p>{item.name}</p>
            <strong>
              {loading || error ? "—" : item.value}
            </strong>
          </article>
        ))}
      </div>

      <section className="nrv-panel nrv-filter-panel">
        <label className="nrv-order-search">
          <Search size={18}/>
          <input
            value={query}
            onChange={event => {
              setQuery(event.target.value);
              setPage(1);
            }}
            placeholder="Search order number, customer name or phone..."
            type="search"
          />
        </label>

        <div className="nrv-filter-row">
          <select
            value={status}
            onChange={event => {
              setStatus(event.target.value);
              setPage(1);
            }}
            aria-label="Order status"
          >
            <option value="all">All Order Status</option>
            {Object.keys(transitions).map(value => (
              <option key={value} value={value}>
                {value.charAt(0).toUpperCase() + value.slice(1)}
              </option>
            ))}
          </select>

          <select
            value={payment}
            onChange={event => {
              setPayment(event.target.value);
              setPage(1);
            }}
            aria-label="Payment status"
          >
            <option value="all">All Payment Status</option>
            <option value="unpaid">Unpaid</option>
            <option value="paid">Paid</option>
            <option value="pending">Pending</option>
          </select>

          <input
            type="date"
            value={from}
            onChange={event => {
              setFrom(event.target.value);
              setPage(1);
            }}
            aria-label="From date"
          />

          <input
            type="date"
            value={to}
            onChange={event => {
              setTo(event.target.value);
              setPage(1);
            }}
            aria-label="To date"
          />

          <select
            value={pageSize}
            onChange={event => {
              setPageSize(Number(event.target.value));
              setPage(1);
            }}
            aria-label="Orders per page"
          >
            <option value={10}>Show 10</option>
            <option value={20}>Show 20</option>
            <option value={50}>Show 50</option>
          </select>

          <button
            type="button"
            className="nrv-dark-button"
            onClick={() => setPage(1)}
          >
            Apply
          </button>

          <button
            type="button"
            className="nrv-reset-button"
            onClick={reset}
          >
            Reset
          </button>
        </div>
      </section>

      <section className="nrv-panel nrv-order-panel">
        <div className="nrv-panel-title">
          <h3>Order List</h3>
          <p>
            {filtered.length} matching orders from
            the latest {orders.length} loaded records
          </p>
        </div>

        <div className="nrv-table-scroll">
          <table className="nrv-order-table">
            <thead>
              <tr>
                <th>Order</th>
                <th>Action</th>
                <th>Customer</th>
                <th>Status</th>
                <th>Date</th>
                <th>Payment</th>
                <th>Total</th>
              </tr>
            </thead>

            <tbody>
              {visible.map(order => (
                <tr key={order._id}>
                  <td>
                    <strong>{order.orderNumber}</strong>
                    <small>WEBSITE</small>
                  </td>
                  <td>
                    <button
                      type="button"
                      className="nrv-view-button"
                      onClick={() => setSelected(order)}
                      aria-label={`View ${order.orderNumber}`}
                    >
                      <Eye size={17}/>
                    </button>
                  </td>
                  <td>
                    <strong>{order.customer.name}</strong>
                    <a href={`tel:${order.customer.phone}`}>
                      {order.customer.phone}
                    </a>
                    <span>{order.customer.district}</span>
                  </td>
                  <td>
                    <span className={
                      `nrv-status nrv-status-${order.status}`
                    }>
                      {order.status}
                    </span>
                  </td>
                  <td>
                    {new Date(order.createdAt)
                      .toLocaleString("en-BD")}
                  </td>
                  <td>
                    <span className={
                      order.paymentStatus.toLowerCase() === "paid"
                        ? "nrv-paid"
                        : "nrv-unpaid"
                    }>
                      {order.paymentStatus}
                    </span>
                    <small>{order.paymentMethod}</small>
                  </td>
                  <td>
                    <strong>{formatPrice(order.total)}</strong>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {!loading && visible.length === 0 && (
          <p className="nrv-empty">
            No matching orders found.
          </p>
        )}

        <div className="nrv-pagination">
          <span>
            Page {Math.min(page, pages)} of {pages}
          </span>

          <div>
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage(p => p - 1)}
            >
              Previous
            </button>
            <button
              type="button"
              disabled={page >= pages}
              onClick={() => setPage(p => p + 1)}
            >
              Next
            </button>
          </div>
        </div>
      </section>

      <p className="nrv-data-note">
        The current API returns a maximum of 100 recent
        orders. Summary amounts reflect loaded and
        filtered records, not all-time sales.
      </p>

      {selected && (
        <div
          className="nrv-modal-backdrop"
          onClick={() => setSelected(null)}
        >
          <section
            className="nrv-order-modal"
            role="dialog"
            aria-modal="true"
            aria-label={`Order ${selected.orderNumber}`}
            onClick={event => event.stopPropagation()}
          >
            <div className="nrv-modal-head">
              <div>
                <h3>{selected.orderNumber}</h3>
                <p>Order Details</p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
              >
                Close
              </button>
            </div>

            <div className="nrv-modal-content">
              <h4>Customer & Delivery</h4>
              <p>{selected.customer.name}</p>
              <p>{selected.customer.phone}</p>
              <p>{selected.customer.district}</p>
              <p>{selected.customer.address}</p>
              {selected.customer.note && (
                <p>Note: {selected.customer.note}</p>
              )}

              <h4>Items</h4>
              {selected.items.map((item, i) => (
                <p key={i}>
                  {item.name} × {item.quantity} —{" "}
                  {formatPrice(item.quantity * item.unitPrice)}
                </p>
              ))}

              <h4>Payment</h4>
              <p>Subtotal: {formatPrice(selected.subtotal)}</p>
              <p>Delivery: {formatPrice(selected.deliveryFee)}</p>
              <p>Total: {formatPrice(selected.total)}</p>
              <p>Status: {selected.paymentStatus}</p>

              <h4>Update Status</h4>
              <div className="nrv-modal-actions">
                {transitions[selected.status].map(next => (
                  <button
                    type="button"
                    key={next}
                    disabled={updating !== null}
                    className={
                      next === "cancelled"
                        ? "nrv-cancel-button"
                        : "nrv-dark-button"
                    }
                    onClick={() =>
                      void changeStatus(selected, next)
                    }
                  >
                    Mark {next}
                  </button>
                ))}
                {transitions[selected.status].length === 0 && (
                  <p>No further status transitions available.</p>
                )}
              </div>
            </div>
          </section>
        </div>
      )}
    </AdminWorkspace>
  );
}
