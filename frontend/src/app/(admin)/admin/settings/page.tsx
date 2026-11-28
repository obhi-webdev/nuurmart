"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Save,
  Store,
  ExternalLink
} from "lucide-react";
import { AdminWorkspace } from "../AdminWorkspace";

type SettingsData = {
  storeName: string;
  tagline: string;
  supportPhone: string;
  supportEmail: string;
  address: string;
  footerNotice: string;
  logoUrl: string;
  metaPixelId: string;
  metaPixelEnabled: boolean;
};

const defaults: SettingsData = {
  storeName: "NUURMART",
  tagline: "NATURALLY GOOD",
  supportPhone: "",
  supportEmail: "",
  address: "Bangladesh",
  footerNotice: "",
  logoUrl: "",
  metaPixelId: "",
  metaPixelEnabled: false
};

const fields: {
  key: Exclude<keyof SettingsData, "metaPixelEnabled">;
  label: string;
  placeholder: string;
}[] = [
  {
    key: "storeName",
    label: "Store Name",
    placeholder: "NuurMart"
  },
  {
    key: "tagline",
    label: "Brand Tagline",
    placeholder: "Naturally Good"
  },
  {
    key: "supportPhone",
    label: "Support Phone",
    placeholder: "01XXXXXXXXX"
  },
  {
    key: "supportEmail",
    label: "Support Email",
    placeholder: "support@example.com"
  },
  {
    key: "address",
    label: "Business Address",
    placeholder: "City, Bangladesh"
  },
  {
    key: "footerNotice",
    label: "Footer Notice",
    placeholder: "A short customer notice"
  }
];

export default function SettingsPage() {
  const [form, setForm] = useState<SettingsData>(defaults);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [capiToken, setCapiToken] = useState("");
  const [capiConfigured, setCapiConfigured] = useState(false);
  const [capiClear, setCapiClear] = useState(false);
  const [capiTestCode, setCapiTestCode] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      try {
        const response = await fetch("/api/admin/settings", {
          credentials: "include",
          cache: "no-store",
          signal: controller.signal
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(
            result.message || "Failed to load settings"
          );
        }

        if (!controller.signal.aborted) {
          const data = result.data as Partial<SettingsData>;
          const valid = fields.every(
            field => typeof data?.[field.key] === "string"
          );

          if (!valid) {
            throw new Error("Invalid settings response");
          }

          setCapiConfigured(
            (
              result.data as {
                capiConfigured?: boolean
              }
            ).capiConfigured === true
          );

          setCapiTestCode(
            typeof (
              result.data as {
                capiTestEventCode?: string
              }
            ).capiTestEventCode === "string"
              ? (
                  result.data as {
                    capiTestEventCode: string
                  }
                ).capiTestEventCode
              : ""
          );

          setForm({
            ...defaults,
            ...data,
            logoUrl: typeof data.logoUrl === "string"
              ? data.logoUrl : "",
            metaPixelId: typeof data.metaPixelId === "string"
              ? data.metaPixelId : "",
            metaPixelEnabled: data.metaPixelEnabled === true
          });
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
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void load();

    return () => controller.abort();
  }, []);

  function update(
    field: keyof SettingsData,
    value: string
  ) {
    setForm(current => ({
      ...current,
      [field]: value
    }));
    setNotice("");
  }

  async function uploadLogo(file: File) {
    if (saving || uploadingLogo) return;

    if (
      !["image/png", "image/jpeg", "image/webp"].includes(file.type) ||
      file.size > 8 * 1024 * 1024
    ) {
      setError("Use PNG, JPG or WebP, maximum 8 MB.");
      return;
    }

    setUploadingLogo(true);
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

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Upload failed");
      }

      const url = result.data?.url;

      if (
        typeof url !== "string" ||
        !url.startsWith("https://")
      ) {
        throw new Error("Invalid ImageKit response");
      }

      setForm(current => ({ ...current, logoUrl: url }));
      setNotice("Logo uploaded. Click Save Changes to publish.");
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Logo upload failed"
      );
    } finally {
      setUploadingLogo(false);
    }
  }

  async function save() {
    if (uploadingLogo) return;
    setSaving(true);
    setError("");
    setNotice("");

    try {
      const response = await fetch("/api/admin/settings", {
        method: "PUT",
        credentials: "include",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          ...form,
          capiAccessToken: capiToken.trim(),
          capiClearToken: capiClear,
          capiTestEventCode: capiTestCode.trim()
        })
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Failed to save settings"
        );
      }

      setForm(result.data as SettingsData);
      setCapiConfigured(
        result.data?.capiConfigured === true
      );
      setCapiTestCode(
        typeof result.data?.capiTestEventCode === "string"
          ? result.data.capiTestEventCode
          : ""
      );
      setCapiToken("");
      setCapiClear(false);
      setNotice("Store settings saved successfully.");
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Failed to save settings"
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <AdminWorkspace
      title="Settings"
      subtitle="Configure your NuurMart store information"
    >
      <div style={{
        maxWidth: 950,
        padding: "10px 0 56px"
      }}>
        <div style={{
          display: "flex",
          justifyContent: "space-between",
          gap: 16,
          flexWrap: "wrap",
          marginBottom: 24
        }}>
          <div>
            <div style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              marginBottom: 8
            }}>
              <Store size={24} color="#17714c" />
              <h2 style={{
                fontSize: 24,
                fontWeight: 750
              }}>
                General Store Settings
              </h2>
            </div>
            <p style={{ color: "#64748b" }}>
              Manage your store identity and footer contact.
            </p>
          </div>

          <Link
            href="/"
            target="_blank"
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              color: "#166b47",
              fontWeight: 650
            }}
          >
            View Website <ExternalLink size={16}/>
          </Link>
        </div>

        {loading ? (
          <p>Loading store settings...</p>
        ) : (
          <div style={{
            background: "#fff",
            border: "1px solid #e2e8f0",
            borderRadius: 14,
            padding: 24
          }}>
            <form onSubmit={event => {
              event.preventDefault();
              if (!saving) void save();
            }}>


              {/* NUURMART_CAPI_V241 */}
              <section style={{
                background: "#ffffff",
                border: "1px solid #e2e8f0",
                borderRadius: 14,
                padding: 22,
                marginBottom: 24
              }}>
                <h3 style={{
                  fontSize: 19,
                  fontWeight: 800,
                  color: "#111216",
                  marginBottom: 8
                }}>
                  Meta Conversions API (CAPI)
                </h3>

                <p style={{
                  fontSize: 13,
                  color: "#64748b",
                  marginBottom: 20,
                  lineHeight: 1.7
                }}>
                  Configure secure server-side
                  Meta tracking credentials.
                </p>

                <div style={{
                  padding: 14,
                  borderRadius: 10,
                  background: "#f8fafc",
                  marginBottom: 18,
                  fontSize: 13
                }}>
                  CAPI Access Token:
                  <strong style={{
                    marginLeft: 8,
                    color: capiConfigured
                      ? "#15803d"
                      : "#64748b"
                  }}>
                    {capiClear
                      ? "Pending removal"
                      : capiConfigured
                        ? "Configured"
                        : "Not configured"}
                  </strong>
                </div>

                <label style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: 8,
                  marginBottom: 20
                }}>
                  <strong style={{ fontSize: 13 }}>
                    CAPI Access Token
                  </strong>

                  <input
                    type="password"
                    autoComplete="new-password"
                    value={capiToken}
                    disabled={loading || saving}
                    placeholder={
                      capiConfigured
                        ? "Enter new token to replace"
                        : "Enter CAPI Access Token"
                    }
                    onChange={event => {
                      setCapiToken(event.target.value);
                      setCapiClear(false);
                      setNotice("");
                    }}
                    style={{
                      width: "100%",
                      padding: "13px 15px",
                      border: "1px solid #dce1e8",
                      borderRadius: 9,
                      fontSize: 14
                    }}
                  />

                  <small style={{
                    color: "#64748b"
                  }}>
                    Leave blank to retain the saved token.
                    Stored tokens are never displayed.
                  </small>
                </label>

                <label style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: 8,
                  marginBottom: 20
                }}>
                  <strong style={{ fontSize: 13 }}>
                    Test Event Code
                  </strong>

                  <input
                    type="text"
                    autoComplete="off"
                    maxLength={64}
                    value={capiTestCode}
                    disabled={loading || saving}
                    placeholder="Example: TEST12345"
                    onChange={event => {
                      setCapiTestCode(
                        event.target.value.replace(
                          /[^A-Za-z0-9_-]/g,
                          ""
                        )
                      );
                      setNotice("");
                    }}
                    style={{
                      width: "100%",
                      padding: "13px 15px",
                      border: "1px solid #dce1e8",
                      borderRadius: 9,
                      fontSize: 14
                    }}
                  />

                  <small style={{
                    color: "#64748b"
                  }}>
                    Optional test code from Meta
                    Events Manager. Clear after testing.
                  </small>
                </label>

                {capiConfigured && (
                  <label style={{
                    display: "flex",
                    gap: 10,
                    alignItems: "center",
                    fontSize: 13
                  }}>
                    <input
                      type="checkbox"
                      checked={capiClear}
                      disabled={loading || saving}
                      onChange={event => {
                        setCapiClear(event.target.checked);
                        if (event.target.checked) {
                          setCapiToken("");
                        }
                      }}
                    />
                    Remove saved CAPI Access Token
                  </label>
                )}

                <p style={{
                  marginTop: 16,
                  fontSize: 12,
                  color: "#64748b"
                }}>
                  Click Save Changes to store these
                  settings securely.
                </p>
              </section>

              {/* NUURMART_META_PIXEL_V233 */}
              <section style={{
                background: "#fff",
                border: "1px solid #e2e8f0",
                borderRadius: 14,
                padding: 22,
                marginBottom: 24
              }}>
                <h3 style={{
                  fontSize: 19,
                  fontWeight: 800,
                  color: "#111216",
                  marginBottom: 8
                }}>
                  Meta Pixel Configuration
                </h3>

                <p style={{
                  fontSize: 13,
                  color: "#64748b",
                  lineHeight: 1.7,
                  marginBottom: 20
                }}>
                  Add or update your Facebook Meta Pixel
                  directly from NuurMart Settings.
                </p>

                <label style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: 9,
                  marginBottom: 20
                }}>
                  <strong style={{ fontSize: 13 }}>
                    Meta Pixel ID
                  </strong>

                  <input
                    type="text"
                    inputMode="numeric"
                    autoComplete="off"
                    maxLength={25}
                    placeholder="Enter your numeric Pixel ID"
                    value={form.metaPixelId}
                    disabled={loading || saving}
                    onChange={event => {
                      const value = event.target.value
                        .replace(/\D/g, "");

                      setForm(current => ({
                        ...current,
                        metaPixelId: value,
                        metaPixelEnabled: value
                          ? current.metaPixelEnabled
                          : false
                      }));

                      setNotice("");
                    }}
                    style={{
                      width: "100%",
                      padding: "13px 15px",
                      border: "1px solid #dce1e8",
                      borderRadius: 9,
                      fontSize: 14
                    }}
                  />
                </label>

                <label style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  background: "#f8fafc",
                  padding: 16,
                  border: "1px solid #e2e8f0",
                  borderRadius: 10,
                  cursor: "pointer"
                }}>
                  <input
                    type="checkbox"
                    checked={form.metaPixelEnabled}
                    disabled={
                      loading ||
                      saving ||
                      form.metaPixelId.length < 5
                    }
                    onChange={event => {
                      setForm(current => ({
                        ...current,
                        metaPixelEnabled: event.target.checked
                      }));
                      setNotice("");
                    }}
                    style={{
                      width: 19,
                      height: 19,
                      accentColor: "#ff6b14"
                    }}
                  />

                  <span>
                    <strong style={{
                      display: "block",
                      color: "#111216",
                      fontSize: 14
                    }}>
                      Enable Meta Pixel
                    </strong>
                    <small style={{ color: "#64748b" }}>
                      Track public website page views.
                    </small>
                  </span>
                </label>

                <p style={{
                  marginTop: 14,
                  fontSize: 12,
                  color: "#64748b"
                }}>
                  Click Save Changes to publish.
                  Reload the website after updating.
                </p>
              </section>

              {/* NUURMART_LOGO_V202 */}
              <div style={{
                border: "1px solid #e2e8f0",
                padding: 20,
                borderRadius: 12,
                marginBottom: 24
              }}>
                <h3 style={{
                  fontSize: 18,
                  fontWeight: 750,
                  marginBottom: 8
                }}>
                  Store Logo
                </h3>

                <p style={{
                  color: "#64748b",
                  fontSize: 13,
                  marginBottom: 16
                }}>
                  Upload PNG, JPG or WebP (max 8 MB).
                  Recommended transparent image: 600 × 200 px.
                </p>

                <div style={{
                  minHeight: 110,
                  padding: 20,
                  borderRadius: 10,
                  background: "#f8fafc",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  marginBottom: 16
                }}>
                  {form.logoUrl ? (
                    <img
                      src={form.logoUrl}
                      alt="NuurMart logo preview"
                      style={{
                        maxWidth: "100%",
                        maxHeight: 90,
                        objectFit: "contain"
                      }}
                    />
                  ) : (
                    <strong>{form.storeName}</strong>
                  )}
                </div>

                <div style={{
                  display: "flex",
                  gap: 12,
                  flexWrap: "wrap"
                }}>
                  <label style={{
                    background: "#ff6b14",
                    color: "#fff",
                    padding: "12px 18px",
                    borderRadius: 9,
                    fontWeight: 700,
                    cursor: uploadingLogo ? "wait" : "pointer"
                  }}>
                    {uploadingLogo ? "Uploading..." :
                      form.logoUrl ? "Replace Logo" : "Upload Logo"}

                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      disabled={uploadingLogo || saving}
                      style={{ display: "none" }}
                      onChange={event => {
                        const file = event.target.files?.[0];
                        if (file) void uploadLogo(file);
                        event.target.value = "";
                      }}
                    />
                  </label>

                  {form.logoUrl && (
                    <button
                      type="button"
                      disabled={uploadingLogo || saving}
                      onClick={() => {
                        update("logoUrl", "");
                        setNotice("Click Save Changes to remove logo.");
                      }}
                      style={{
                        padding: "12px 16px",
                        border: "1px solid #cbd5e1",
                        borderRadius: 9
                      }}
                    >
                      Remove Logo
                    </button>
                  )}
                </div>
              </div>

              <div style={{
                display: "grid",
                gridTemplateColumns:
                  "repeat(auto-fit, minmax(min(100%, 280px), 1fr))",
                gap: 20
              }}>
                {fields.map(field => (
                  <label
                    key={field.key}
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: 9
                    }}
                  >
                    <span style={{
                      fontWeight: 650,
                      fontSize: 14,
                      color: "#334155"
                    }}>
                      {field.label}
                    </span>

                    {field.key === "address" ||
                     field.key === "footerNotice" ? (
                      <textarea
                        value={form[field.key]}
                        maxLength={
                          field.key === "address" ? 300 : 500
                        }
                        onChange={event =>
                          update(field.key, event.target.value)
                        }
                        placeholder={field.placeholder}
                        rows={3}
                        style={{
                          width: "100%",
                          padding: 12,
                          border: "1px solid #cbd5e1",
                          borderRadius: 8,
                          resize: "vertical",
                          color: "#0f172a"
                        }}
                      />
                    ) : (
                      <input
                        type={
                          field.key === "supportEmail"
                            ? "email"
                            : "text"
                        }
                        value={form[field.key]}
                        onChange={event =>
                          update(field.key, event.target.value)
                        }
                        maxLength={
                          field.key === "storeName" ? 100
                          : field.key === "supportPhone" ? 40
                          : 150
                        }
                        required={field.key === "storeName"}
                        placeholder={field.placeholder}
                        style={{
                          width: "100%",
                          padding: 12,
                          border: "1px solid #cbd5e1",
                          borderRadius: 8,
                          color: "#0f172a"
                        }}
                      />
                    )}
                  </label>
                ))}
              </div>

              <div style={{
                display: "flex",
                gap: 14,
                alignItems: "center",
                flexWrap: "wrap",
                marginTop: 28,
                paddingTop: 20,
                borderTop: "1px solid #e2e8f0"
              }}>
                <button
                  type="submit"
                  disabled={saving || uploadingLogo}
                  style={{
                    display: "flex",
                    gap: 9,
                    alignItems: "center",
                    background: "#176c49",
                    color: "#fff",
                    border: 0,
                    borderRadius: 8,
                    padding: "13px 20px",
                    cursor: saving ? "wait" : "pointer",
                    fontWeight: 700,
                    opacity: saving ? .7 : 1
                  }}
                >
                  <Save size={17}/>
                  {saving ? "Saving..." : "Save Changes"}
                </button>
              </div>

              {notice && (
                <p role="status" style={{
                  color: "#167249",
                  marginTop: 18
                }}>
                  {notice}
                </p>
              )}

              {error && (
                <p role="alert" style={{
                  color: "#b42318",
                  marginTop: 18
                }}>
                  {error}
                </p>
              )}
            </form>
          </div>
        )}
      </div>
    </AdminWorkspace>
  );
}
