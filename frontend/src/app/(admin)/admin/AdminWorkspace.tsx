"use client";

// NUURMART_EVERYTHING_STYLE_V1
import "./admin-reference-v3.css";
import "./admin-everything-v1.css";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  useEffect,
  useState,
  type ReactNode
} from "react";
import {
  BarChart3,
  Boxes,
  ChevronLeft,
  ExternalLink,
  LayoutDashboard,
  Leaf,
  LogOut,
  Menu,
  Package,
  Search,
  Settings,
  ShoppingBag,
  Tag,
  Users,
  X,
  Image as ImageIcon,
  TicketPercent,
  FileText
} from "lucide-react";
import {
  adminMe,
  adminLogout,
  type AdminUser
} from "@/services/admin-api";

type Props = {
  title: string;
  subtitle: string;
  children: ReactNode;
  search?: string;
  onSearch?: (value: string) => void;
};

const links = [
  {
    label: "Overview",
    href: "/admin/dashboard",
    icon: LayoutDashboard
  },
  {
    label: "Products",
    href: "/admin/products",
    icon: Package
  },
  {
    label: "Categories",
    href: "/admin/categories",
    icon: Boxes
  },
  {
    label: "Orders",
    href: "/admin/orders",
    icon: ShoppingBag
  }
];

const upcoming = [
  { label: "Analytics", icon: BarChart3 },
  { label: "Customers", icon: Users },
  { label: "Coupons", icon: TicketPercent },
  { label: "Banners", icon: ImageIcon },
  { label: "Landing Pages", icon: FileText },
  { label: "Settings", icon: Settings }
];

export function AdminWorkspace({
  title,
  subtitle,
  children,
  search,
  onSearch
}: Props) {
  const pathname = usePathname();
  const router = useRouter();

  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [checking, setChecking] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;

    adminMe()
      .then(user => {
        if (mounted) setAdmin(user);
      })
      .catch(() => {
        if (mounted) router.replace("/admin/login");
      })
      .finally(() => {
        if (mounted) setChecking(false);
      });

    return () => {
      mounted = false;
    };
  }, [router]);

  async function signOut() {
    if (loggingOut) return;

    setLoggingOut(true);
    setError("");

    try {
      await adminLogout();
      router.replace("/admin/login");
      router.refresh();
    } catch {
      setError("Sign out failed. Please try again.");
      setLoggingOut(false);
    }
  }

  if (checking || !admin) {
    return (
      <div className="nex-loading" role="status">
        <Leaf size={25}/>
        Checking administrator session...
      </div>
    );
  }

  return (
    <div className="nex-app">
      {menuOpen && (
        <button
          type="button"
          className="nex-overlay"
          aria-label="Close navigation"
          onClick={() => setMenuOpen(false)}
        />
      )}

      <aside className={
        menuOpen
          ? "nex-sidebar nex-sidebar-open"
          : "nex-sidebar"
      }>
        <div className="nex-brand-area">
          <Link
            href="/admin/dashboard"
            className="nex-brand"
            onClick={() => setMenuOpen(false)}
          >
            <span className="nex-brand-logo">
              <Leaf size={24}/>
            </span>
            <span>
              <strong>NuurMart<span className="nex-dot">.</span></strong>
              <small>STORE ADMINISTRATION</small>
            </span>
          </Link>

          <button
            type="button"
            className="nex-mobile-close"
            onClick={() => setMenuOpen(false)}
            aria-label="Close navigation"
          >
            <X size={19}/>
          </button>
        </div>

        <nav className="nex-navigation" aria-label="Admin navigation">
          <p className="nex-nav-label">MANAGEMENT</p>

          <Link
            href="/admin/dashboard"
            className={
              pathname === "/admin/dashboard"
                ? "nex-nav-link active"
                : "nex-nav-link"
            }
            onClick={() => setMenuOpen(false)}
          >
            <LayoutDashboard size={18}/>
            Overview
          </Link>

          <Link
            href="/admin/analytics"
            className={
              pathname === "/admin/analytics"
                ? "nex-nav-link active"
                : "nex-nav-link"
            }
            onClick={() => setMenuOpen(false)}
          >
            <BarChart3 size={18}/>
            Analytics
          </Link>

          {links.slice(1).map(link => (
            <Link
              key={link.href}
              href={link.href}
              className={
                pathname === link.href
                  ? "nex-nav-link active"
                  : "nex-nav-link"
              }
              onClick={() => setMenuOpen(false)}
            >
              <link.icon size={18}/>
              {link.label}
            </Link>
          ))}

          <Link
            href="/admin/customers"
            className={
              pathname === "/admin/customers"
                ? "nex-nav-link active"
                : "nex-nav-link"
            }
            onClick={() => setMenuOpen(false)}
          >
            <Users size={18}/>
            Customers
          </Link>

          <Link
            href="/admin/coupons"
            className={
              pathname === "/admin/coupons"
                ? "nex-nav-link active"
                : "nex-nav-link"
            }
            onClick={() => setMenuOpen(false)}
          >
            <TicketPercent size={18}/>
            Coupons
          </Link>

          {/* NUURMART_BANNERS_V11 */}
          <Link
            href="/admin/banners"
            className={
              pathname === "/admin/banners"
                ? "nex-nav-link active"
                : "nex-nav-link"
            }
            onClick={() => setMenuOpen(false)}
          >
            <ImageIcon size={18}/>
            Banners
          </Link>

          {/* NUURMART_LANDING_V17 */}
          <Link
            href="/admin/landing-pages"
            className={
              pathname === "/admin/landing-pages"
                ? "nex-nav-link active"
                : "nex-nav-link"
            }
            onClick={() => setMenuOpen(false)}
          >
            <FileText size={18}/>
            Landing Pages
          </Link>

          {/* NUURMART_SETTINGS_V18 */}
          <Link
            href="/admin/settings"
            className={
              pathname === "/admin/settings"
                ? "nex-nav-link active"
                : "nex-nav-link"
            }
            onClick={() => setMenuOpen(false)}
          >
            <Settings size={18}/>
            Settings
          </Link>

          {upcoming.slice(1).filter(
            link => link.label !== "Customers" &&
              link.label !== "Coupons" &&
              link.label !== "Banners" &&
              link.label !== "Landing Pages" &&
              link.label !== "Settings"
          ).map(link => (
            <span
              className="nex-nav-disabled"
              key={link.label}
              title="Feature under development"
            >
              <link.icon size={18}/>
              {link.label}
              <small>SOON</small>
            </span>
          ))}
        </nav>

        <div className="nex-sidebar-footer">
          <button
            type="button"
            onClick={() => void signOut()}
            disabled={loggingOut}
          >
            <LogOut size={18}/>
            {loggingOut ? "Signing out..." : "Logout"}
          </button>
        </div>
      </aside>

      <div className="nex-workspace">
        <header className="nex-topbar">
          <div className="nex-topbar-left">
            <button
              type="button"
              className="nex-menu-button"
              onClick={() => setMenuOpen(true)}
              aria-label="Open navigation"
            >
              <Menu size={21}/>
            </button>

            <span className="nex-header-location">
              NUURMART ADMIN
            </span>

            <ChevronLeft
              size={15}
              className="nex-header-chevron"
            />

            <strong>
              {pathname === "/admin/dashboard"
                ? "Overview"
                : pathname === "/admin/products"
                ? "Products"
                : pathname === "/admin/categories"
                ? "Categories"
                : pathname === "/admin/orders"
                ? "Orders"
                : title}
            </strong>
          </div>

          <div className="nex-topbar-right">
            {onSearch && (
              <label className="nex-topbar-search">
                <Search size={16}/>
                <input
                  type="search"
                  placeholder="Search orders..."
                  value={search ?? ""}
                  onChange={event =>
                    onSearch(event.target.value)
                  }
                />
              </label>
            )}

            <Link
              className="nex-store-link"
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              title="Open NuurMart Store"
            >
              <ExternalLink size={17}/>
            </Link>

            <div className="nex-profile">
              <span className="nex-profile-avatar">
                {admin.name.charAt(0).toUpperCase()}
              </span>
              <span>
                <strong>{admin.name}</strong>
                <small>{admin.role.replace("_", " ")}</small>
              </span>
            </div>
          </div>
        </header>

        <main className="nex-content">
          {error && (
            <p className="nex-error" role="alert">{error}</p>
          )}
          {children}
        </main>
      </div>
    </div>
  );
}
