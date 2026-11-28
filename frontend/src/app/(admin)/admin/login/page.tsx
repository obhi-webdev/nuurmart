"use client";

// NUURMART_ADMIN_LOGIN_V2

import "./login-v2.css";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Eye,
  EyeOff,
  Leaf,
  LockKeyhole,
  ShieldCheck,
  ShoppingBag,
  Sparkles
} from "lucide-react";
import { adminLogin } from "@/services/admin-api";

export default function AdminLoginPage() {
  const router = useRouter();

  // NUURMART_LOGIN_REMEMBER_V3
  const [email, setEmail] = useState("");
  const [rememberEmail, setRememberEmail] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(
        "nuurmart_admin_remembered_email"
      );

      if (saved) {
        setEmail(saved);
        setRememberEmail(true);
      }
    } catch {
      // Browser storage may be unavailable.
    }
  }, []);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (loading) return;

    setError("");
    setLoading(true);

    try {
      await adminLogin(email.trim(), password);

      try {
        if (rememberEmail) {
          localStorage.setItem(
            "nuurmart_admin_remembered_email",
            email.trim()
          );
        } else {
          localStorage.removeItem(
            "nuurmart_admin_remembered_email"
          );
        }
      } catch {
        // Login still succeeds if storage is unavailable.
      }
      router.replace("/admin/dashboard");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to sign in. Please try again."
      );
      setLoading(false);
    }
  }

  return (
    <main className="nlogin2">
      <div className="nlogin2-shell">
        <aside className="nlogin2-story">
          <Link
            href="/"
            className="nlogin2-brand"
            aria-label="NuurMart home"
          >
            <span className="nlogin2-brand-symbol">
              <Leaf size={25} strokeWidth={2.3}/>
            </span>
            <span>
              <strong>NuurMart</strong>
              <small>ADMIN WORKSPACE</small>
            </span>
          </Link>

          <div className="nlogin2-story-content">
            <span className="nlogin2-eyebrow">
              <span className="nlogin2-dot"/>
              YOUR STORE. YOUR CONTROL.
            </span>

            <h1>
              Everything your
              <br/>
              store needs.
              <br/>
              <em>One workspace.</em>
            </h1>

            <p>
              A smarter way to manage your
              products, orders and daily
              store operations.
            </p>

            <div className="nlogin2-features">
              <div>
                <span><ShoppingBag size={18}/></span>
                <span>
                  <strong>Product Management</strong>
                  <small>Catalog, pricing and inventory</small>
                </span>
              </div>

              <div>
                <span><Sparkles size={18}/></span>
                <span>
                  <strong>Simple Operations</strong>
                  <small>Manage your store in one place</small>
                </span>
              </div>

              <div>
                <span><ShieldCheck size={18}/></span>
                <span>
                  <strong>Protected Access</strong>
                  <small>Authorized administrators only</small>
                </span>
              </div>
            </div>
          </div>

          <div className="nlogin2-story-footer">
            <span>© 2026 NuurMart</span>
            <span>Store Administration</span>
          </div>

          <div className="nlogin2-glow nlogin2-glow-one"/>
          <div className="nlogin2-glow nlogin2-glow-two"/>
        </aside>

        <section className="nlogin2-access">
          <div className="nlogin2-access-top">
            <span>
              <LockKeyhole size={15}/>
              SECURE ADMIN LOGIN
            </span>

            <Link href="/">
              Visit Store
              <ArrowUpRight size={15}/>
            </Link>
          </div>

          <div className="nlogin2-form-wrap">
            <div className="nlogin2-form-icon">
              <Leaf size={26}/>
            </div>

            <span className="nlogin2-form-overline">
              WELCOME TO NUURMART
            </span>

            <h2>Welcome back</h2>

            <p className="nlogin2-form-subtitle">
              Sign in to your admin workspace
              to manage your store.
            </p>

            <form onSubmit={handleSubmit}>
              <div className="nlogin2-field">
                <label htmlFor="nlogin2-email">
                  Email Address
                </label>
                <input
                  id="nlogin2-email"
                  name="username"
                  type="email"
                  autoComplete="username"
                  autoCapitalize="none"
                  spellCheck={false}
                  placeholder="Enter your admin email"
                  value={email}
                  onChange={event =>
                    setEmail(event.target.value)
                  }
                  required
                  disabled={loading}
                />
              </div>

              <div className="nlogin2-field">
                <label htmlFor="nlogin2-password">
                  Password
                </label>

                <div className="nlogin2-password-wrap">
                  <input
                    id="nlogin2-password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={event =>
                      setPassword(event.target.value)
                    }
                    required
                    disabled={loading}
                  />

                  <button
                    type="button"
                    className="nlogin2-password-toggle"
                    onClick={() =>
                      setShowPassword(current => !current)
                    }
                    aria-label={
                      showPassword
                        ? "Hide password"
                        : "Show password"
                    }
                    aria-pressed={showPassword}
                  >
                    {showPassword
                      ? <EyeOff size={19}/>
                      : <Eye size={19}/>}
                  </button>
                </div>
              </div>

              <label className="nlogin3-remember">
                <input
                  type="checkbox"
                  name="rememberEmail"
                  checked={rememberEmail}
                  onChange={event => {
                    setRememberEmail(event.target.checked);

                    if (!event.target.checked) {
                      try {
                        localStorage.removeItem(
                          "nuurmart_admin_remembered_email"
                        );
                      } catch {
                        // Storage might be unavailable.
                      }
                    }
                  }}
                />
                <span>Remember my email on this device</span>
              </label>

              <p className="nlogin3-password-hint">
                Your browser can securely save and autofill
                your password after sign-in.
              </p>

              {error && (
                <p className="nlogin2-error" role="alert">
                  {error}
                </p>
              )}

              <button
                type="submit"
                className="nlogin2-submit"
                disabled={loading}
              >
                <span>
                  {loading
                    ? "Signing in..."
                    : "Sign In to Dashboard"}
                </span>
                <ArrowRight size={19}/>
              </button>
            </form>

            <div className="nlogin2-security">
              <ShieldCheck size={17}/>
              <span>
                Restricted to authorized
                NuurMart administrators.
              </span>
            </div>
          </div>

          <div className="nlogin2-access-bottom">
            <span>NuurMart Admin Panel</span>
            <span>Secure Store Access</span>
          </div>
        </section>
      </div>
    </main>
  );
}
