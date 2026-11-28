"use client";

// NUURMART_BANNERS_V11

import Image from "next/image";
import { useEffect, useState } from "react";
import {
  ImageIcon,
  Upload,
  Save,
  RefreshCw
} from "lucide-react";
import { AdminWorkspace } from "../AdminWorkspace";
import "./banners.css";

type Slot = "hero-1" | "hero-2" | "hero-3" | "side" | "shelf";

type Banner = {
  slot: Slot;
  image: string;
  href: string;
};

const defaults: Banner[] = [
  {
    slot: "hero-1",
    image: "/images/campaigns/hero-gourmet.jpg",
    href: "/collections"
  },
  {
    slot: "hero-2",
    image: "/images/campaigns/organic-market.jpg",
    href: "/collections"
  },
  {
    slot: "hero-3",
    image: "/images/campaigns/healthy-food.jpg",
    href: "/collections"
  },
  {
    slot: "side",
    image: "/images/campaigns/organic-market.jpg",
    href: "/collections"
  },
  {
    slot: "shelf",
    image: "",
    href: "/collections"
  }

];

const labels: Record<Slot, string> = {
  "hero-1": "Hero Slider 01",
  "hero-2": "Hero Slider 02",
  "hero-3": "Hero Slider 03",
  side: "Side Banner",
  shelf: "Category Promotional Banner"
};

export default function BannersPage() {
  const [banners, setBanners] = useState<Banner[]>(defaults);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      setLoading(true);
      setError("");

      try {
        const response = await fetch("/api/admin/banners", {
          credentials: "include",
          cache: "no-store",
          signal: controller.signal
        });

        const json = await response.json();

        if (!response.ok || !json.success) {
          throw new Error(
            json.message || "Unable to load banners"
          );
        }

        const saved = json.data as Banner[];

        if (!controller.signal.aborted) {
          setBanners(defaults.map(item =>
            saved.find(row => row.slot === item.slot) || item
          ));
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(
            err instanceof Error
              ? err.message
              : "Banner loading failed"
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void load();

    return () => controller.abort();
  }, [revision]);

  function update(slot: Slot, changes: Partial<Banner>) {
    setBanners(current => current.map(item =>
      item.slot === slot ? { ...item, ...changes } : item
    ));
  }

  async function uploadImage(slot: Slot, file: File) {
    if (busy) return;

    setBusy(slot);
    setError("");
    setNotice("");

    try {
      const body = new FormData();
      body.append("image", file);

      const response = await fetch(
        "/api/admin/banners/upload",
        {
          method: "POST",
          credentials: "include",
          body
        }
      );

      const json = await response.json();

      if (!response.ok || !json.success) {
        throw new Error(
          json.message || "Image upload failed"
        );
      }

      update(slot, { image: json.data.url });

      setNotice(
        `${labels[slot]} uploaded. Click Save Banner to publish.`
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Upload failed"
      );
    } finally {
      setBusy("");
    }
  }

  async function saveBanner(banner: Banner) {
    if (busy) return;

    setBusy(banner.slot);
    setError("");
    setNotice("");

    try {
      const response = await fetch(
        `/api/admin/banners/${banner.slot}`,
        {
          method: "PUT",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            image: banner.image,
            href: banner.href
          })
        }
      );

      const json = await response.json();

      if (!response.ok || !json.success) {
        throw new Error(
          json.message || "Failed to save banner"
        );
      }

      setNotice(`${labels[banner.slot]} saved successfully.`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Save failed"
      );
    } finally {
      setBusy("");
    }
  }

  return (
    <AdminWorkspace
      title="Banners"
      subtitle="Homepage banner management"
    >
      <div className="nb11-page">
        <header className="nb11-header">
          <div>
            <span className="nex-eyebrow">
              NUURMART / WEBSITE CONTENT
            </span>
            <h1>Banner Management</h1>
            <p>Manage homepage banners without editing code.</p>
          </div>

          <button
            type="button"
            className="nb11-light"
            disabled={Boolean(busy)}
            onClick={() => setRevision(v => v + 1)}
          >
            <RefreshCw size={16}/>
            Reload
          </button>
        </header>

        {error && <p className="nb11-error">{error}</p>}
        {notice && <p className="nb11-success">{notice}</p>}

        <div className="nb11-intro">
          <ImageIcon size={23}/>
          <div>
            <strong>Homepage Banner Control</strong>
            <p>
              Three hero slides and one side banner.
              JPG, PNG or WebP. Maximum 8 MB.
            </p>
          </div>
        </div>

        <div className="nb11-grid">
          {banners.map(banner => (
            <article
              className="nb11-card"
              key={banner.slot}
            >
              <div className="nb11-preview">
                {banner.image ? (
<Image
                  src={banner.image}
                  alt={labels[banner.slot]}
                  fill
                  unoptimized
                  sizes="(max-width: 850px) 100vw, 50vw"
                />
) : (
<div style={{ padding: 24, textAlign: "center", color: "#718076" }}>No image uploaded</div>
)}
              </div>

              <div className="nb11-content">
                <span className="nex-eyebrow">
                  HOMEPAGE BANNER
                </span>

                <h2>{labels[banner.slot]}</h2>

                <label className="nb11-field">
                  Destination Link
                  <input
                    value={banner.href}
                    placeholder="/collections"
                    onChange={event =>
                      update(banner.slot, {
                        href: event.target.value
                      })
                    }
                  />
                </label>

                <div className="nb11-actions">
                  <label className="nb11-upload">
                    <Upload size={16}/>
                    Replace Image
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      disabled={Boolean(busy)}
                      onChange={event => {
                        const file = event.target.files?.[0];

                        if (file) {
                          void uploadImage(banner.slot, file);
                        }

                        event.target.value = "";
                      }}
                    />
                  </label>

                  <button
                    type="button"
                    className="nb11-save"
                    disabled={Boolean(busy) || loading}
                    onClick={() => void saveBanner(banner)}
                  >
                    <Save size={16}/>
                    {busy === banner.slot
                      ? "Processing..."
                      : "Save Banner"}
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>

        <p className="nb11-footnote">
          Uploading an image does not publish it automatically.
          Click Save Banner, then refresh your homepage.
          Existing banner text and slider animation are preserved.
        </p>
      </div>
    </AdminWorkspace>
  );
}
