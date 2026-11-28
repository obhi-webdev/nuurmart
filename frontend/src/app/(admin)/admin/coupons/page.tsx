"use client";

// NUURMART_ADMIN_COUPONS_V10B

import { useEffect, useState } from "react";
import {
  TicketPercent,
  Plus,
  Search,
  RefreshCw,
  Pencil,
  X,
  ChevronLeft,
  ChevronRight
} from "lucide-react";
import { AdminWorkspace } from "../AdminWorkspace";
import "./coupons.css";

type Coupon = {
  _id: string;
  code: string;
  type: "percentage" | "fixed";
  value: number;
  minimumSubtotal: number;
  maximumDiscount: number | null;
  usageLimit: number | null;
  usedCount: number;
  active: boolean;
  expiresAt: string;
};

type FormData = {
  code: string;
  type: "percentage" | "fixed";
  value: string;
  minimumSubtotal: string;
  maximumDiscount: string;
  usageLimit: string;
  expiresAt: string;
  active: boolean;
};

const emptyForm: FormData = {
  code: "",
  type: "percentage",
  value: "10",
  minimumSubtotal: "0",
  maximumDiscount: "",
  usageLimit: "",
  expiresAt: "",
  active: false
};

function formatDiscount(c: Coupon) {
  return c.type === "percentage"
    ? `${c.value}% OFF`
    : `৳${c.value.toLocaleString("en-BD")} OFF`;
}

function formatDate(date: string) {
  return new Date(date).toLocaleDateString("en-BD", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  });
}

function toLocalInput(iso: string) {
  const date = new Date(iso);
  const local = new Date(
    date.getTime() - date.getTimezoneOffset() * 60000
  );
  return local.toISOString().slice(0, 16);
}

export default function CouponsPage() {
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [revision, setRevision] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [editing, setEditing] = useState<Coupon | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<FormData>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [busyId, setBusyId] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    const timer = window.setTimeout(async () => {
      setLoading(true);
      setError("");

      try {
        const params = new URLSearchParams({
          search,
          page: String(page)
        });

        const response = await fetch(
          `/api/admin/coupons?${params}`,
          {
            cache: "no-store",
            credentials: "include",
            signal: controller.signal
          }
        );

        const json = await response.json();

        if (!response.ok || !json.success) {
          throw new Error(
            json.message || "Unable to load coupons"
          );
        }

        if (!controller.signal.aborted) {
          setCoupons(json.data.coupons);
          setTotal(json.data.total);
          setTotalPages(json.data.totalPages);
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(
            err instanceof Error
              ? err.message
              : "Coupon request failed"
          );
          setCoupons([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }, search ? 250 : 0);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [search, page, revision]);

  function openCreate() {
    setEditing(null);
    setForm({
      ...emptyForm,
      expiresAt: toLocalInput(
        new Date(Date.now() + 7 * 86400000).toISOString()
      )
    });
    setFormError("");
    setModalOpen(true);
  }

  function openEdit(coupon: Coupon) {
    if (coupon.usedCount > 0) return;

    setEditing(coupon);
    setForm({
      code: coupon.code,
      type: coupon.type,
      value: String(coupon.value),
      minimumSubtotal: String(coupon.minimumSubtotal),
      maximumDiscount:
        coupon.maximumDiscount === null
          ? ""
          : String(coupon.maximumDiscount),
      usageLimit:
        coupon.usageLimit === null
          ? ""
          : String(coupon.usageLimit),
      expiresAt: toLocalInput(coupon.expiresAt),
      active: coupon.active
    });
    setFormError("");
    setModalOpen(true);
  }

  function update<K extends keyof FormData>(
    key: K,
    value: FormData[K]
  ) {
    setForm(previous => ({ ...previous, [key]: value }));
  }

  async function saveCoupon(event: React.FormEvent) {
    event.preventDefault();

    if (saving) return;

    setSaving(true);
    setFormError("");

    try {
      const payload = {
        code: form.code.trim().toUpperCase(),
        type: form.type,
        value: Number(form.value),
        minimumSubtotal: Number(form.minimumSubtotal),
        maximumDiscount: form.maximumDiscount.trim()
          ? Number(form.maximumDiscount)
          : null,
        usageLimit: form.usageLimit.trim()
          ? Number(form.usageLimit)
          : null,
        expiresAt: new Date(form.expiresAt).toISOString(),
        active: form.active
      };

      const response = await fetch(
        editing
          ? `/api/admin/coupons/${editing._id}`
          : "/api/admin/coupons",
        {
          method: editing ? "PUT" : "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Coupon could not be saved"
        );
      }

      setModalOpen(false);
      setRevision(value => value + 1);
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : "Failed to save coupon"
      );
    } finally {
      setSaving(false);
    }
  }

  async function toggleCoupon(coupon: Coupon) {
    if (busyId) return;

    setBusyId(coupon._id);
    setError("");

    try {
      const response = await fetch(
        `/api/admin/coupons/${coupon._id}/status`,
        {
          method: "PATCH",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ active: !coupon.active })
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Status update failed"
        );
      }

      setRevision(value => value + 1);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Status update failed"
      );
    } finally {
      setBusyId("");
    }
  }

  return (
    <AdminWorkspace
      title="Coupons"
      subtitle="Discount codes and promotions"
    >
      <div className="ncp-page">
        <header className="ncp-heading">
          <div>
            <span className="nex-eyebrow">
              NUURMART / PROMOTIONS
            </span>
            <h1>Coupon Management</h1>
            <p>Create and manage store discount codes.</p>
          </div>

          <button
            type="button"
            className="ncp-primary"
            onClick={openCreate}
          >
            <Plus size={17}/>
            Create Coupon
          </button>
        </header>

        <div className="ncp-intro">
          <div className="ncp-intro-icon">
            <TicketPercent size={25}/>
          </div>
          <div>
            <h2>Promotional Coupons</h2>
            <p>
              Percentage and fixed discounts, expiry dates,
              minimum spend and redemption limits.
            </p>
          </div>
          <button
            type="button"
            className="ncp-light-button"
            onClick={() => setRevision(value => value + 1)}
          >
            <RefreshCw size={16}/>
            Refresh
          </button>
        </div>

        {error && (
          <p className="ncp-error" role="alert">{error}</p>
        )}

        <section className="ncp-panel">
          <div className="ncp-panel-header">
            <div>
              <span className="nex-eyebrow">COUPON DIRECTORY</span>
              <h2>All Coupons</h2>
              <p>{total} matching coupons</p>
            </div>

            <label className="ncp-search">
              <Search size={16}/>
              <input
                type="search"
                placeholder="Search coupon code..."
                value={search}
                onChange={event => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
              />
            </label>
          </div>

          <div className="ncp-table-wrap">
            <table className="ncp-table">
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Discount</th>
                  <th>Min. Spend</th>
                  <th>Usage</th>
                  <th>Expires</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={7} className="ncp-empty">
                      Loading coupons...
                    </td>
                  </tr>
                ) : coupons.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="ncp-empty">
                      No coupons found. Create your first coupon.
                    </td>
                  </tr>
                ) : coupons.map(coupon => {
                  const expired =
                    new Date(coupon.expiresAt).getTime()
                      <= Date.now();

                  return (
                    <tr key={coupon._id}>
                      <td>
                        <span className="ncp-code">
                          {coupon.code}
                        </span>
                      </td>
                      <td>
                        <strong>{formatDiscount(coupon)}</strong>
                      </td>
                      <td>
                        ৳{coupon.minimumSubtotal.toLocaleString("en-BD")}
                      </td>
                      <td>
                        {coupon.usedCount}
                        {" / "}
                        {coupon.usageLimit ?? "Unlimited"}
                      </td>
                      <td>{formatDate(coupon.expiresAt)}</td>
                      <td>
                        <span
                          className={
                            !coupon.active
                              ? "ncp-status inactive"
                              : expired
                                ? "ncp-status expired"
                                : "ncp-status active"
                          }
                        >
                          {!coupon.active
                            ? "Inactive"
                            : expired
                              ? "Expired"
                              : "Active"}
                        </span>
                      </td>
                      <td>
                        <div className="ncp-actions">
                          <button
                            type="button"
                            disabled={coupon.usedCount > 0}
                            title={
                              coupon.usedCount > 0
                                ? "Redeemed coupons cannot be edited"
                                : "Edit coupon"
                            }
                            onClick={() => openEdit(coupon)}
                          >
                            <Pencil size={15}/>
                          </button>
                          <button
                            type="button"
                            disabled={busyId === coupon._id}
                            onClick={() => void toggleCoupon(coupon)}
                          >
                            {coupon.active ? "Disable" : "Enable"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="ncp-pagination">
            <span>Page {page} of {totalPages}</span>
            <div>
              <button
                type="button"
                disabled={page <= 1 || loading}
                onClick={() => setPage(p => p - 1)}
                aria-label="Previous"
              >
                <ChevronLeft size={17}/>
              </button>
              <button
                type="button"
                disabled={page >= totalPages || loading}
                onClick={() => setPage(p => p + 1)}
                aria-label="Next"
              >
                <ChevronRight size={17}/>
              </button>
            </div>
          </div>
        </section>

        <p className="ncp-note">
          Coupon redemption is handled by the order backend.
          The customer-facing coupon entry interface is a
          separate integration step.
        </p>
      </div>

      {modalOpen && (
        <div className="ncp-overlay">
          <section
            className="ncp-modal"
            role="dialog"
            aria-modal="true"
            aria-label={
              editing ? "Edit coupon" : "Create coupon"
            }
          >
            <div className="ncp-modal-header">
              <div>
                <span className="nex-eyebrow">
                  PROMOTION SETTINGS
                </span>
                <h2>
                  {editing ? "Edit Coupon" : "Create Coupon"}
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close"
              >
                <X size={20}/>
              </button>
            </div>

            <form onSubmit={event => void saveCoupon(event)}>
              <div className="ncp-form-grid">
                <label className="ncp-field">
                  Coupon Code
                  <input
                    required
                    minLength={3}
                    maxLength={32}
                    value={form.code}
                    placeholder="WELCOME10"
                    onChange={event =>
                      update("code", event.target.value.toUpperCase())
                    }
                  />
                </label>

                <label className="ncp-field">
                  Discount Type
                  <select
                    value={form.type}
                    onChange={event =>
                      update(
                        "type",
                        event.target.value as "percentage" | "fixed"
                      )
                    }
                  >
                    <option value="percentage">Percentage</option>
                    <option value="fixed">Fixed Amount</option>
                  </select>
                </label>

                <label className="ncp-field">
                  Discount Value
                  <input
                    required
                    type="number"
                    min="0.01"
                    max={form.type === "percentage" ? 100 : undefined}
                    step="0.01"
                    value={form.value}
                    onChange={event =>
                      update("value", event.target.value)
                    }
                  />
                </label>

                <label className="ncp-field">
                  Minimum Order (৳)
                  <input
                    required
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.minimumSubtotal}
                    onChange={event =>
                      update("minimumSubtotal", event.target.value)
                    }
                  />
                </label>

                <label className="ncp-field">
                  Maximum Discount (Optional)
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    placeholder="No maximum"
                    value={form.maximumDiscount}
                    onChange={event =>
                      update("maximumDiscount", event.target.value)
                    }
                  />
                </label>

                <label className="ncp-field">
                  Usage Limit (Optional)
                  <input
                    type="number"
                    min="1"
                    step="1"
                    placeholder="Unlimited"
                    value={form.usageLimit}
                    onChange={event =>
                      update("usageLimit", event.target.value)
                    }
                  />
                </label>

                <label className="ncp-field ncp-full">
                  Expiration Date & Time
                  <input
                    required
                    type="datetime-local"
                    value={form.expiresAt}
                    onChange={event =>
                      update("expiresAt", event.target.value)
                    }
                  />
                </label>
              </div>

              <label className="ncp-check">
                <input
                  type="checkbox"
                  checked={form.active}
                  onChange={event =>
                    update("active", event.target.checked)
                  }
                />
                Activate this coupon
              </label>

              {formError && (
                <p className="ncp-error" role="alert">
                  {formError}
                </p>
              )}

              <div className="ncp-modal-footer">
                <button
                  type="button"
                  className="ncp-light-button"
                  onClick={() => setModalOpen(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="ncp-primary"
                  disabled={saving}
                >
                  {saving ? "Saving..." : "Save Coupon"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </AdminWorkspace>
  );
}
