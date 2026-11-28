"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowUp,
  ArrowDown,
  RotateCcw,
  Save,
  ExternalLink
} from "lucide-react";
import { AdminWorkspace } from "../AdminWorkspace";

type SectionId =
  | "hero"
  | "categories"
  | "top"
  | "shelves"
  | "all";

type Section = {
  id: SectionId;
  enabled: boolean;
};

const defaults: Section[] = [
  { id: "hero", enabled: true },
  { id: "categories", enabled: true },
  { id: "top", enabled: true },
  { id: "shelves", enabled: true },
  { id: "all", enabled: true }
];

const labels: Record<SectionId, string> = {
  hero: "Hero Slider & Side Banner",
  categories: "Featured Categories",
  top: "Top Selling Products",
  shelves: "Category Shelves & Promotional Banner",
  all: "All Products"
};

export default function LandingPages() {
  const [sections, setSections] = useState<Section[]>(defaults);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      try {
        const response = await fetch("/api/admin/landing", {
          credentials: "include",
          cache: "no-store",
          signal: controller.signal
        });

        const json = await response.json();

        if (!response.ok || !json.success) {
          throw new Error(json.message || "Unable to load settings");
        }

        if (!controller.signal.aborted) {
          const items = json.data?.sections;
          const valid = Array.isArray(items) &&
            items.length === 5 &&
            new Set(items.map((s: Section) => s.id)).size === 5 &&
            defaults.every(d =>
              items.some(
                (s: Section) =>
                  s.id === d.id && typeof s.enabled === "boolean"
              )
            );

          if (!valid) throw new Error("Invalid saved configuration");

          setSections(items);
        }
      } catch (cause) {
        if (!controller.signal.aborted) {
          setError(
            cause instanceof Error
              ? cause.message
              : "Unable to load settings"
          );
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void load();

    return () => controller.abort();
  }, []);

  function toggle(id: SectionId) {
    setMessage("");
    setSections(current =>
      current.map(section =>
        section.id === id
          ? { ...section, enabled: !section.enabled }
          : section
      )
    );
  }

  function move(index: number, direction: number) {
    const target = index + direction;

    if (target < 0 || target >= sections.length) return;

    setMessage("");
    setSections(current => {
      const next = [...current];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  async function save() {
    setSaving(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch("/api/admin/landing", {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sections })
      });

      const json = await response.json();

      if (!response.ok || !json.success) {
        throw new Error(json.message || "Save failed");
      }

      setMessage("Homepage configuration saved successfully.");
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Save failed"
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <AdminWorkspace
      title="Landing Pages"
      subtitle="Manage homepage section visibility and order"
    >
      <div style={{ maxWidth: 900, padding: "12px 0 50px" }}>
        <div style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 14,
          marginBottom: 24
        }}>
          <div>
            <h2 style={{ fontSize: 23, fontWeight: 750 }}>
              Homepage Sections
            </h2>
            <p style={{ color: "#64748b", marginTop: 6 }}>
              Enable, disable and reorder your storefront sections.
            </p>
          </div>

          <Link
            href="/"
            target="_blank"
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              color: "#167249",
              fontWeight: 650
            }}
          >
            View Website <ExternalLink size={16} />
          </Link>
        </div>

        {loading ? (
          <p>Loading homepage configuration...</p>
        ) : (
          <>
            <div style={{
              display: "grid",
              gap: 12
            }}>
              {sections.map((section, index) => (
                <div
                  key={section.id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                    flexWrap: "wrap",
                    background: "white",
                    border: "1px solid #e2e8f0",
                    borderRadius: 12,
                    padding: 16
                  }}
                >
                  <span style={{
                    color: "#64748b",
                    fontWeight: 700,
                    minWidth: 26
                  }}>
                    {String(index + 1).padStart(2, "0")}
                  </span>

                  <div style={{ flex: 1, minWidth: 190 }}>
                    <strong>{labels[section.id]}</strong>
                    <div style={{
                      fontSize: 12,
                      marginTop: 4,
                      color: section.enabled
                        ? "#188456"
                        : "#94a3b8"
                    }}>
                      {section.enabled ? "Visible" : "Hidden"}
                    </div>
                  </div>

                  <label style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 7,
                    cursor: "pointer"
                  }}>
                    <input
                      type="checkbox"
                      checked={section.enabled}
                      onChange={() => toggle(section.id)}
                    />
                    Show
                  </label>

                  <button
                    type="button"
                    disabled={index === 0}
                    onClick={() => move(index, -1)}
                    aria-label={"Move " + labels[section.id] + " up"}
                    style={{ padding: 8 }}
                  >
                    <ArrowUp size={18}/>
                  </button>

                  <button
                    type="button"
                    disabled={index === sections.length - 1}
                    onClick={() => move(index, 1)}
                    aria-label={"Move " + labels[section.id] + " down"}
                    style={{ padding: 8 }}
                  >
                    <ArrowDown size={18}/>
                  </button>
                </div>
              ))}
            </div>

            <div style={{
              display: "flex",
              flexWrap: "wrap",
              gap: 12,
              marginTop: 22
            }}>
              <button
                type="button"
                disabled={saving}
                onClick={() => void save()}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 9,
                  background: "#166b47",
                  color: "#fff",
                  padding: "12px 20px",
                  borderRadius: 8,
                  fontWeight: 700
                }}
              >
                <Save size={17}/>
                {saving ? "Saving..." : "Save Changes"}
              </button>

              <button
                type="button"
                disabled={saving}
                onClick={() => {
                  setSections(defaults.map(s => ({ ...s })));
                  setMessage("Defaults selected. Click Save Changes.");
                }}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 9,
                  background: "#edf2f0",
                  padding: "12px 18px",
                  borderRadius: 8
                }}
              >
                <RotateCcw size={17}/>
                Reset to Default
              </button>

              <Link
                href="/admin/banners"
                style={{
                  padding: "12px 16px",
                  color: "#166b47",
                  fontWeight: 650
                }}
              >
                Manage Banner Images
              </Link>
            </div>

            {message && (
              <p role="status" style={{
                marginTop: 16,
                color: "#167249"
              }}>
                {message}
              </p>
            )}

            {error && (
              <p role="alert" style={{
                marginTop: 16,
                color: "#b42318"
              }}>
                {error}
              </p>
            )}
          </>
        )}
      </div>
    </AdminWorkspace>
  );
}
