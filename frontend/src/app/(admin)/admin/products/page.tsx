"use client";

// NUURMART_PRODUCTS_ADMIN_V4
import { AdminWorkspace } from "../AdminWorkspace";
import "./admin-products-v4.css";
import "./admin-products-v5.css";
import "./admin-inventory-v6.css";
import "./admin-lifecycle-v7.css";


import Link from "next/link";
import Image from "next/image";
import { useCallback, useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Plus, Save, RefreshCw } from "lucide-react";
import { adminMe } from "@/services/admin-api";

const API = (
  "/api"
).replace(/\/$/, "");

type Product = {
  _id: string;
  name: string;
  slug: string;
  sku: string;
  categorySlug: string;
  price: number;
  compareAtPrice?: number;
  stockQuantity: number;
  unit: string;
  shortDescription: string;
  description: string;
  images: string[];
  featured: boolean;
  status: "draft" | "active" | "archived";
};

type Category = {
  _id: string;
  name: string;
  slug: string;
};

type FormData = {
  name: string;
  slug: string;
  sku: string;
  categorySlug: string;
  price: string;
  compareAtPrice: string;
  stockQuantity: string;
  unit: string;
  shortDescription: string;
  description: string;
  image: string;
  images: string[];
  featured: boolean;
  status: Product["status"];
};

const empty: FormData = {
  name: "",
  slug: "",
  sku: "",
  categorySlug: "",
  price: "",
  compareAtPrice: "",
  stockQuantity: "0",
  unit: "1 kg",
  shortDescription: "",
  description: "",
  image: "",
  images: [],
  featured: false,
  status: "draft"
};

function toForm(p: Product): FormData {
  return {
    name: p.name,
    slug: p.slug,
    sku: p.sku,
    categorySlug: p.categorySlug,
    price: String(p.price),
    compareAtPrice: p.compareAtPrice === undefined
      ? "" : String(p.compareAtPrice),
    stockQuantity: String(p.stockQuantity),
    unit: p.unit,
    shortDescription: p.shortDescription || "",
    description: p.description || "",
    image: p.images?.[0] || "",
    images: [...(p.images || [])],
    featured: p.featured,
    status: p.status
  };
}

async function apiRequest(path: string, options?: RequestInit) {
  const response = await fetch(`${API}${path}`, {
    ...options,
    credentials: "include",
    cache: "no-store",
    headers: {
      "Content-Type": "application/json",
      ...options?.headers
    }
  });

  const result = await response.json();

  if (!response.ok || !result.success) {
    throw new Error(result.message || `HTTP ${response.status}`);
  }

  return result;
}

export default function AdminProductsPage() {
  const router = useRouter();

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [form, setForm] = useState<FormData>(empty);
  const [editing, setEditing] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  // NUURMART_PRODUCT_FORM_V5
  const [editorOpen, setEditorOpen] = useState(false);

  // NUURMART_INVENTORY_V6_FIXED
  const [productSearch, setProductSearch] = useState("");
  const [productCategory, setProductCategory] = useState("all");
  const [productStatus, setProductStatus] = useState("all");
  const [productStock, setProductStock] = useState("all");
  const [productSort, setProductSort] = useState("newest");
  const [productPage, setProductPage] = useState(1);
  const [productPageSize, setProductPageSize] = useState(10);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      await adminMe();

      const [p, c] = await Promise.all([
        apiRequest("/admin/products"),
        apiRequest("/admin/categories")
      ]);

      setProducts(p.data);
      setCategories(c.data);
    } catch (err) {
      if (err instanceof Error && err.message === "Unauthorized") {
        router.replace("/admin/login");
      } else {
        setError(err instanceof Error ? err.message : "Loading failed");
      }
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    void load();
  }, [load]);

  function change<K extends keyof FormData>(
    key: K,
    value: FormData[K]
  ) {
    setForm((previous) => ({
      ...previous,
      [key]: value
    }));
  }

  // NUURMART_IMAGEKIT_SAFE_CANCEL_V2
  async function finishEditor(
    mode: "new" | "close"
  ) {
    if (saving || uploading || deletingImage) return;

    const pendingUploads = Array.from(
      newImageUploads.current
    );

    if (pendingUploads.length > 0) {
      setDeletingImage(true);
      setError("");
      setMessage("");

      const failed: string[] = [];

      try {
        for (const url of pendingUploads) {
          try {
            const response = await fetch(
              `${API}/admin/uploads/product-image`,
              {
                method: "DELETE",
                credentials: "include",
                headers: {
                  "Content-Type": "application/json"
                },
                body: JSON.stringify({ url })
              }
            );

            const result = await response.json();

            if (!response.ok || !result.success) {
              throw new Error(
                result.message ||
                "ImageKit cleanup request failed"
              );
            }

            newImageUploads.current.delete(url);

            setForm(current => {
              const images = current.images.filter(
                image => image !== url
              );

              return {
                ...current,
                images,
                image: images[0] || ""
              };
            });
          } catch {
            failed.push(url);
          }
        }

        if (failed.length > 0) {
          setError(
            `ImageKit cleanup failed for ${
              failed.length
            } image(s). The product editor remains open. ` +
            "Please retry Cancel or Close."
          );
          return;
        }
      } finally {
        setDeletingImage(false);
      }
    }

    reset();
    setError("");
    setEditorOpen(mode === "new");

    if (mode === "new") {
      window.scrollTo({
        top: 0,
        behavior: "smooth"
      });
    }
  }

  function startEdit(product: Product) {
    setEditing(product._id);
    setForm(toForm(product));
    setError("");
    setMessage("");
    setEditorOpen(true);

    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });
  }

  function reset() {
    setEditing(null);
    setForm(empty);
    setMessage("");
  }

  // NUURMART_IMAGEKIT_DASHBOARD_DELETE_V1
  const newImageUploads = useRef<Set<string>>(new Set());
  const [deletingImage, setDeletingImage] = useState(false);

  async function uploadSelectedImage(image: File) {
    if (uploading) return;

    if (form.images.length >= 12) {
      setError("Maximum 12 images allowed per product.");
      return;
    }

    if (image.size > 5 * 1024 * 1024) {
      setError("Maximum image size is 5 MB.");

      return;
    }

    setUploading(true);
    setError("");
    setMessage("");

    try {
      const body = new FormData();
      body.append("image", image);

      const response = await fetch(`${API}/admin/uploads/product-image`, {
        method: "POST",
        credentials: "include",
        body
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Image upload failed");
      }

      // NUURMART_MULTI_IMAGE_V1
      setForm((current) => {
        if (current.images.includes(result.data.url)) {
          return current;
        }

        const images = [...current.images, result.data.url].slice(0, 12);

        return {
          ...current,
          images,
          image: images[0] || ""
        };
      });

      if (typeof result.data?.url === "string") {
        newImageUploads.current.add(result.data.url);
      }

      setMessage("Image added to product gallery.");
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Image upload failed"
      );
    } finally {
      setUploading(false);

    }
  }


  async function uploadImage(
    event: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = event.target.files?.[0];

    if (file) {
      await uploadSelectedImage(file);
    }

    event.target.value = "";
  }

  // NUURMART_IMAGE_PASTE_V1
  // Listen only for actual image data in the clipboard.
  useEffect(() => {
    function handleImagePaste(event: ClipboardEvent) {
      const target = event.target;

      // Allow ordinary text pasting in product form fields.
      if (
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement ||
        (target instanceof HTMLElement && target.isContentEditable)
      ) {
        return;
      }

      const clipboard = event.clipboardData;

      if (!clipboard) return;

      const item = Array.from(clipboard.items).find(
        (entry) => entry.kind === "file" &&
          entry.type.startsWith("image/")
      );

      const file = item?.getAsFile() ??
        Array.from(clipboard.files).find(
          (entry) => entry.type.startsWith("image/")
        );

      if (!file) return;

      event.preventDefault();

      if (uploading) return;

      void uploadSelectedImage(file);
    }

    window.addEventListener("paste", handleImagePaste);

    return () => {
      window.removeEventListener("paste", handleImagePaste);
    };
  });

  async function removeGalleryImage(index: number) {
    if (uploading || saving || deletingImage) return;

    const url = form.images[index];

    if (!url) return;

    setError("");
    setMessage("");

    // Existing saved images are removed from MongoDB
    // first. The backend then safely cleans ImageKit.
    if (!newImageUploads.current.has(url)) {
      setForm(current => {
        const images = current.images.filter(
          image => image !== url
        );

        return {
          ...current,
          images,
          image: images[0] || ""
        };
      });

      setMessage(
        "Image removed from gallery. Save the product " +
        "to update ImageKit storage."
      );
      return;
    }

    // Newly uploaded, unsaved image: delete the cloud
    // asset immediately through the authenticated API.
    setDeletingImage(true);

    try {
      const response = await fetch(
        `${API}/admin/uploads/product-image`,
        {
          method: "DELETE",
          credentials: "include",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({ url })
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        if (response.status === 409) {
          // It may already be referenced by a saved
          // product. Retain cloud file until product save.
          newImageUploads.current.delete(url);

          setForm(current => {
            const images = current.images.filter(
              image => image !== url
            );

            return {
              ...current,
              images,
              image: images[0] || ""
            };
          });

          setMessage(
            "Image removed from gallery. Save the " +
            "product to complete cloud cleanup."
          );
          return;
        }

        throw new Error(
          result.message || "ImageKit deletion failed"
        );
      }

      newImageUploads.current.delete(url);

      setForm(current => {
        const images = current.images.filter(
          image => image !== url
        );

        return {
          ...current,
          images,
          image: images[0] || ""
        };
      });

      setMessage(
        "Image removed from gallery and ImageKit."
      );
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Unable to delete cloud image"
      );
    } finally {
      setDeletingImage(false);
    }
  }

  function moveGalleryImage(index: number, direction: -1 | 1) {
    setForm((current) => {
      const next = index + direction;

      if (next < 0 || next >= current.images.length) {
        return current;
      }

      const images = [...current.images];
      [images[index], images[next]] = [images[next], images[index]];

      return {
        ...current,
        images,
        image: images[0] || ""
      };
    });
  }

  function makeCoverImage(index: number) {
    setForm((current) => {
      const images = [...current.images];

      if (!images[index]) return current;

      const [selected] = images.splice(index, 1);
      images.unshift(selected);

      return {
        ...current,
        images,
        image: images[0] || ""
      };
    });
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (deletingImage) {
      setError("Wait until image deletion finishes.");
      return;
    }

    setSaving(true);
    setError("");
    setMessage("");

    try {
      const payload = {
        name: form.name.trim(),
        slug: form.slug.trim().toLowerCase(),
        sku: form.sku.trim().toUpperCase(),
        categorySlug: form.categorySlug,
        price: Number(form.price),
        compareAtPrice: form.compareAtPrice.trim() === ""
          ? null : Number(form.compareAtPrice),
        stockQuantity: Number(form.stockQuantity),
        unit: form.unit.trim(),
        shortDescription: form.shortDescription,
        description: form.description,
        images: form.images,
        featured: form.featured,
        status: form.status
      };

      await apiRequest(
        editing ? `/admin/products/${editing}` : "/admin/products",
        {
          method: editing ? "PATCH" : "POST",
          body: JSON.stringify(payload)
        }
      );

      newImageUploads.current.clear();

      setMessage(editing ? "Product updated successfully." : "Product created successfully.");
      setEditing(null);
      setForm(empty);
      await load();
      setEditorOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }



  // NUURMART_PRODUCT_LIFECYCLE_V7_FIXED
  const [lifecycleBusy, setLifecycleBusy] =
    useState<string | null>(null);

  async function archiveInventoryProduct(product: Product) {
    if (lifecycleBusy || saving || uploading) return;

    if (!window.confirm(
      `Archive "${product.name}"?\n\n` +
      "The product will be removed from the active catalog."
    )) {
      return;
    }

    setLifecycleBusy(product._id);
    setError("");
    setMessage("");

    try {
      await apiRequest(
        `/admin/products/${product._id}/archive`,
        {
          method: "PATCH"
        }
      );

      await load();

      setMessage(
        `${product.name} archived successfully.`
      );
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Unable to archive product"
      );
    } finally {
      setLifecycleBusy(null);
    }
  }

  async function deleteInventoryProduct(product: Product) {
    if (lifecycleBusy || saving || uploading) return;

    if (product.status !== "archived") {
      setError(
        "Archive this product before deleting it."
      );
      return;
    }

    const confirmation = window.prompt(
      `PERMANENT PRODUCT DELETE\n\n` +
      `Product: ${product.name}\n` +
      `SKU: ${product.sku}\n\n` +
      "This action cannot be undone.\n" +
      "Enter the exact SKU to confirm:"
    );

    if (confirmation === null) return;

    if (confirmation.trim() !== product.sku) {
      setError("SKU confirmation did not match.");
      return;
    }

    if (!window.confirm(
      `FINAL CONFIRMATION\n\n` +
      `Permanently delete "${product.name}"?\n\n` +
      "This cannot be undone."
    )) {
      return;
    }

    setLifecycleBusy(product._id);
    setError("");
    setMessage("");

    try {
      const result = await apiRequest(
        `/admin/products/${product._id}`,
        {
          method: "DELETE",
          body: JSON.stringify({
            confirmSku: confirmation.trim()
          })
        }
      ) as {
        mediaCleanupWarning?: boolean;
      };

      await load();

      setMessage(
        result.mediaCleanupWarning
          ? "Product deleted, but some ImageKit cleanup failed."
          : `${product.name} permanently deleted.`
      );
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Unable to delete product"
      );
    } finally {
      setLifecycleBusy(null);
    }
  }

  const inventoryFiltered = products
    .filter(product => {
      const term = productSearch.trim().toLowerCase();

      const searchable = [
        product.name,
        product.sku,
        product.slug,
        product.categorySlug
      ].join(" ").toLowerCase();

      return (
        (!term || searchable.includes(term)) &&
        (
          productCategory === "all" ||
          product.categorySlug === productCategory
        ) &&
        (
          productStatus === "all" ||
          product.status === productStatus
        ) &&
        (
          productStock === "all" ||
          (
            productStock === "available" &&
            product.stockQuantity > 0
          ) ||
          (
            productStock === "empty" &&
            product.stockQuantity <= 0
          )
        )
      );
    })
    .sort((a, b) => {
      if (productSort === "name") {
        return a.name.localeCompare(b.name);
      }

      if (productSort === "price-low") {
        return a.price - b.price;
      }

      if (productSort === "price-high") {
        return b.price - a.price;
      }

      return 0;
    });

  const inventoryPages = Math.max(
    1,
    Math.ceil(inventoryFiltered.length / productPageSize)
  );

  const safeProductPage = Math.min(
    productPage,
    inventoryPages
  );

  const inventoryVisible = inventoryFiltered.slice(
    (safeProductPage - 1) * productPageSize,
    safeProductPage * productPageSize
  );

  function clearProductFilters() {
    setProductSearch("");
    setProductCategory("all");
    setProductStatus("all");
    setProductStock("all");
    setProductSort("newest");
    setProductPage(1);
  }

  return (
    <AdminWorkspace
      title="Admin Dashboard"
      subtitle="Manage products, orders and store operations."
    >
      <div className="nrv-product-page">
        <main className="nma-manage">
      <div className="nma-manage-container">
        <div className="nma-manage-top">
          <Link href="/admin/dashboard">
            <ArrowLeft size={17} /> Dashboard
          </Link>
          <span>NUURMART ADMIN CONSOLE</span>
        </div>

        <div className="nma-manage-heading">
          <div>
            <span className="nma-overline">CATALOG MANAGEMENT</span>
            <h1>Manage Products</h1>
            <p>Control products, pricing, stock and publication status.</p>
          </div>
          <button
            type="button"
            onClick={() => void finishEditor("new")}
          >
            <Plus size={17} /> New Product
          </button>
        </div>

        {error && <p className="nma-manage-error" role="alert">{error}</p>}
        {message && <p className="nma-manage-success" role="status">{message}</p>}

        <div className={`nma-manage-layout ${
          editorOpen
            ? "nrv-editor-open"
            : "nrv-inventory-open"
        }`}>
          <section
            className="nma-manage-panel nrv-product-editor"
            id="product-form"
          >
            <div className="nrv-editor-heading">
              <div>
                <h2>
                  {editing ? "Edit Product" : "Add New Product"}
                </h2>
                <p>
                  Manage product details, pricing, inventory
                  and ImageKit product images.
                </p>
              </div>

              <button
                type="button"
                className="nrv-editor-close"
                aria-label="Close product editor"
                disabled={saving || uploading || deletingImage}
                onClick={() => void finishEditor("close")}
              >
                ×
              </button>
            </div>

            <form onSubmit={submit} className="nma-manage-form">
              <label>Product Name
                <input required minLength={2} maxLength={180}
                  value={form.name}
                  onChange={(e) => change("name", e.target.value)}/>
              </label>

              <label>Product Slug
                <input required placeholder="premium-raw-honey"
                  pattern="[a-z0-9]+(-[a-z0-9]+)*"
                  value={form.slug}
                  onChange={(e) => change("slug", e.target.value)}/>
              </label>

              <label>SKU
                <input required placeholder="NUUR-HON-001"
                  value={form.sku}
                  onChange={(e) => change("sku", e.target.value)}/>
              </label>

              <label>Category
                <select required value={form.categorySlug}
                  onChange={(e) => change("categorySlug", e.target.value)}>
                  <option value="">Select Category</option>
                  {categories.map((c) => (
                    <option value={c.slug} key={c._id}>{c.name}</option>
                  ))}
                </select>
              </label>

              <div className="nma-form-columns">
                <label>Price (৳)
                  <input type="number" min="0" step="0.01" required
                    value={form.price}
                    onChange={(e) => change("price", e.target.value)}/>
                </label>
                <label>Compare Price (৳)
                  <input type="number" min="0" step="0.01"
                    value={form.compareAtPrice}
                    onChange={(e) => change("compareAtPrice", e.target.value)}/>
                </label>
              </div>

              <div className="nma-form-columns">
                <label>Stock Quantity
                  <input type="number" min="0" step="1" required
                    value={form.stockQuantity}
                    onChange={(e) => change("stockQuantity", e.target.value)}/>
                </label>
                <label>Unit
                  <input required value={form.unit}
                    onChange={(e) => change("unit", e.target.value)}/>
                </label>
              </div>

              <div
                className="nma-image-upload"
                tabIndex={0}
                aria-label="Product image upload and paste area"
              >
                <label htmlFor="nma-product-upload">
                  Product Image
                </label>

                <div className="nma-paste-zone">
                  <strong>Copy & Paste Product Image</strong>
                  <span>
                    Copy an image, click here, then press
                    {" "}Command (⌘) + V on Mac
                  </span>
                  <kbd>⌘ + V</kbd>
                </div>

                {form.image ? (
                  <div className="nma-image-preview">
                    <Image
                      src={form.image}
                      alt="Selected product preview"
                      width={160}
                      height={160}
                      unoptimized
                    />
                    <span>{form.image}</span>
                  </div>
                ) : (
                  <div className="nma-image-placeholder">
                    No product image selected
                  </div>
                )}

                {/* NUURMART MULTI IMAGE GALLERY */}
                {form.images.length > 0 && (
                  <div className="nma-gallery-grid">
                    {form.images.map((src, index) => (
                      <div className="nma-gallery-item" key={src}>
                        <div className="nma-gallery-image">
                          <Image
                            src={src}
                            alt={`Product image ${index + 1}`}
                            width={160}
                            height={160}
                            unoptimized
                          />
                          {index === 0 && (
                            <span className="nma-cover-badge">COVER</span>
                          )}
                        </div>

                        <div className="nma-gallery-actions">
                          {index !== 0 && (
                            <button
                              type="button"
                              onClick={() => makeCoverImage(index)}
                            >
                              Cover
                            </button>
                          )}

                          <button
                            type="button"
                            aria-label={`Move image ${index + 1} left`}
                            disabled={index === 0}
                            onClick={() => moveGalleryImage(index, -1)}
                          >
                            ←
                          </button>

                          <button
                            type="button"
                            aria-label={`Move image ${index + 1} right`}
                            disabled={index === form.images.length - 1}
                            onClick={() => moveGalleryImage(index, 1)}
                          >
                            →
                          </button>

                          <button
                            type="button"
                            className="nma-gallery-remove"
                            onClick={() => removeGalleryImage(index)}
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <small>
                  {form.images.length}/12 images · First image is the cover
                </small>

                <input
                  id="nma-product-upload"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={uploadImage}
                  disabled={uploading || saving}
                />

                <small>
                  {uploading
                    ? "Uploading and optimizing image..."
                    : "JPEG, PNG or WebP, maximum 5 MB"}
                </small>
              </div>

              <label>Short Description
                <textarea rows={2} maxLength={500}
                  value={form.shortDescription}
                  onChange={(e) => change("shortDescription", e.target.value)}/>
              </label>

              <label>Full Description
                <textarea rows={4} maxLength={10000}
                  value={form.description}
                  onChange={(e) => change("description", e.target.value)}/>
              </label>

              <label>Publication Status
                <select value={form.status}
                  onChange={(e) =>
                    change("status", e.target.value as Product["status"])
                  }>
                  <option value="draft">Draft</option>
                  <option value="active">Active</option>
                  <option value="archived">Archived</option>
                </select>
              </label>

              <label className="nma-check-label">
                <input type="checkbox" checked={form.featured}
                  onChange={(e) => change("featured", e.target.checked)}/>
                Featured Product
              </label>

              <button className="nma-save" type="submit" disabled={saving || uploading || deletingImage}>
                <Save size={17}/>
                {saving ? "Saving..." : editing ? "Update Product" : "Create Product"}
              </button>

              {editing && (
                <button
                  type="button"
                  className="nrv-editor-cancel"
                  disabled={saving || uploading || deletingImage}
                  onClick={() => void finishEditor("close")}
                >
                  Cancel Editing
                </button>
              )}
            </form>
          </section>

          <section
            className="nma-manage-panel nrv-product-inventory"
          >
            <div className="nvi-head">
              <div>
                <span className="nvi-kicker">
                  CATALOG MANAGEMENT
                </span>
                <h2>Product Inventory</h2>
                <p>
                  Manage your products, pricing,
                  stock and publication status.
                </p>
              </div>

              <button
                type="button"
                className="nvi-refresh"
                onClick={() => void load()}
                aria-label="Refresh products"
              >
                <RefreshCw size={17}/>
                Refresh
              </button>
            </div>

            <div className="nvi-stats">
              <div className="nvi-stat">
                <span>Total Products</span>
                <strong>{products.length}</strong>
              </div>

              <div className="nvi-stat">
                <span>Active Products</span>
                <strong>
                  {products.filter(
                    p => p.status === "active"
                  ).length}
                </strong>
              </div>

              <div className="nvi-stat">
                <span>Out of Stock</span>
                <strong>
                  {products.filter(
                    p => p.stockQuantity <= 0
                  ).length}
                </strong>
              </div>

              <div className="nvi-stat">
                <span>Draft Products</span>
                <strong>
                  {products.filter(
                    p => p.status === "draft"
                  ).length}
                </strong>
              </div>
            </div>

            <div className="nvi-filters">
              <input
                type="search"
                aria-label="Search products"
                placeholder="Search products by name, SKU or category..."
                value={productSearch}
                onChange={event => {
                  setProductSearch(event.target.value);
                  setProductPage(1);
                }}
              />

              <div className="nvi-filter-controls">
                <select
                  aria-label="Category"
                  value={productCategory}
                  onChange={event => {
                    setProductCategory(event.target.value);
                    setProductPage(1);
                  }}
                >
                  <option value="all">All Categories</option>
                  {categories.map(category => (
                    <option
                      key={category._id}
                      value={category.slug}
                    >
                      {category.name}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Publication status"
                  value={productStatus}
                  onChange={event => {
                    setProductStatus(event.target.value);
                    setProductPage(1);
                  }}
                >
                  <option value="all">All Status</option>
                  <option value="active">Active</option>
                  <option value="draft">Draft</option>
                  <option value="archived">Archived</option>
                </select>

                <select
                  aria-label="Stock status"
                  value={productStock}
                  onChange={event => {
                    setProductStock(event.target.value);
                    setProductPage(1);
                  }}
                >
                  <option value="all">All Stock</option>
                  <option value="available">In Stock</option>
                  <option value="empty">Out of Stock</option>
                </select>

                <select
                  aria-label="Sort products"
                  value={productSort}
                  onChange={event => {
                    setProductSort(event.target.value);
                    setProductPage(1);
                  }}
                >
                  <option value="newest">Default Order</option>
                  <option value="name">Name A-Z</option>
                  <option value="price-low">Price Low-High</option>
                  <option value="price-high">Price High-Low</option>
                </select>

                <button
                  type="button"
                  className="nvi-reset"
                  onClick={clearProductFilters}
                >
                  Reset
                </button>
              </div>
            </div>

            <div className="nvi-table-wrapper">
              <table className="nvi-table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>SKU</th>
                    <th>Category</th>
                    <th>Price</th>
                    <th>Stock</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>

                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={7} className="nvi-empty">
                        Loading products...
                      </td>
                    </tr>
                  ) : inventoryVisible.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="nvi-empty">
                        No matching products found.
                      </td>
                    </tr>
                  ) : (
                    inventoryVisible.map(product => (
                      <tr key={product._id}>
                        <td>
                          <div className="nvi-product">
                            <div className="nvi-image">
                              {product.images?.[0] ? (
                                <Image
                                  src={product.images[0]}
                                  alt={product.name}
                                  width={56}
                                  height={56}
                                  unoptimized
                                />
                              ) : (
                                <span>📦</span>
                              )}
                            </div>

                            <div className="nvi-product-details">
                              <strong>{product.name}</strong>
                              <small>{product.slug}</small>
                            </div>
                          </div>
                        </td>

                        <td>
                          <span className="nvi-sku">
                            {product.sku}
                          </span>
                        </td>

                        <td>
                          <span className="nvi-category">
                            {categories.find(
                              c => c.slug === product.categorySlug
                            )?.name || product.categorySlug}
                          </span>
                        </td>

                        <td>
                          <strong className="nvi-price">
                            ৳{product.price.toLocaleString("en-BD")}
                          </strong>
                        </td>

                        <td>
                          <span className={
                            product.stockQuantity > 0
                              ? "nvi-stock available"
                              : "nvi-stock empty"
                          }>
                            {product.stockQuantity > 0
                              ? `${product.stockQuantity} Available`
                              : "Out of Stock"}
                          </span>
                        </td>

                        <td>
                          <span className={
                            `nvi-status ${product.status}`
                          }>
                            {product.status}
                          </span>
                        </td>

                        <td>
                          <div className="nvl-actions">
                            <button
                              type="button"
                              className="nvi-edit"
                              disabled={lifecycleBusy !== null}
                              onClick={() => startEdit(product)}
                            >
                              Edit
                            </button>

                            {product.status !== "archived" ? (
                              <button
                                type="button"
                                className="nvl-archive"
                                disabled={lifecycleBusy !== null}
                                onClick={() =>
                                  void archiveInventoryProduct(product)
                                }
                              >
                                Archive
                              </button>
                            ) : (
                              <button
                                type="button"
                                className="nvl-delete"
                                disabled={lifecycleBusy !== null}
                                onClick={() =>
                                  void deleteInventoryProduct(product)
                                }
                              >
                                Delete
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="nvi-footer">
              <span>
                Showing {inventoryVisible.length} of{" "}
                {inventoryFiltered.length} matching products
              </span>

              <div className="nvi-pages">
                <select
                  aria-label="Products per page"
                  value={productPageSize}
                  onChange={event => {
                    setProductPageSize(
                      Number(event.target.value)
                    );
                    setProductPage(1);
                  }}
                >
                  <option value={10}>10 per page</option>
                  <option value={20}>20 per page</option>
                  <option value={50}>50 per page</option>
                </select>

                <button
                  type="button"
                  disabled={safeProductPage <= 1}
                  onClick={() =>
                    setProductPage(safeProductPage - 1)
                  }
                >
                  Previous
                </button>

                <span>
                  {safeProductPage} / {inventoryPages}
                </span>

                <button
                  type="button"
                  disabled={
                    safeProductPage >= inventoryPages
                  }
                  onClick={() =>
                    setProductPage(safeProductPage + 1)
                  }
                >
                  Next
                </button>
              </div>
            </div>
          </section>
        </div>
      </div>
    </main>
      </div>
    </AdminWorkspace>
  );
}
