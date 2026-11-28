"use client";

// NUURMART_ADMIN_REFERENCE_V3

import "./admin-reference-v3.css";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import {
  Bell,
  Boxes,
  ChartNoAxesCombined,
  ChevronDown,
  ExternalLink,
  LayoutDashboard,
  Leaf,
  LogOut,
  Package,
  Search,
  Settings,
  ShoppingBag,
  Tag,
  Truck,
  Users,
  Wallet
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

const navigation = [
  {
    label: "Dashboard",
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
    icon: Tag
  },
  {
    label: "Orders",
    href: "/admin/orders",
    icon: ShoppingBag
  }
];

export function AdminWorkspace({
  title,
  subtitle,
  children,
  search,
  onSearch
}: Props) {
  const router = useRouter();
  const pathname = usePathname();

  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [checking, setChecking] = useState(true);
  const [signingOut, setSigningOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    let active = true;

    adminMe()
      .then(user => {
        if (active) setAdmin(user);
      })
      .catch(() => {
        if (active) router.replace("/admin/login");
      })
      .finally(() => {
        if (active) setChecking(false);
      });

    return () => {
      active = false;
    };
  }, [router]);

  async function logout() {
    setSigningOut(true);
    setLogoutError("");

    try {
      await adminLogout();
      router.replace("/admin/login");
    } catch {
      setLogoutError("Unable to sign out.");
      setSigningOut(false);
    }
  }

  if (checking || !admin) {
    return (
      <div className="nrv-loading" role="status">
        <Leaf size={25}/>
        Checking admin session...
      </div>
    );
  }

  return (
    <div className="nrv-app">
      <aside className={
        menuOpen
          ? "nrv-sidebar nrv-sidebar-open"
          : "nrv-sidebar"
      }>
        <Link href="/admin/dashboard" className="nrv-brand">
          <span className="nrv-brand-icon">
            <Leaf size={24}/>
          </span>
          <span>
            <strong>NuurMart</strong>
            <small>Admin Panel</small>
          </span>
        </Link>

        <nav className="nrv-navigation" aria-label="Admin">
          <Link
            className={
              pathname === "/admin/dashboard"
                ? "nrv-side-link active"
                : "nrv-side-link"
            }
            href="/admin/dashboard"
            onClick={() => setMenuOpen(false)}
          >
            <LayoutDashboard size={17}/>
            Dashboard
          </Link>

          <details
            className="nrv-nav-group"
            open={
              pathname === "/admin/products" ||
              pathname === "/admin/categories"
                ? true
                : undefined
            }
          >
            <summary>
              <Boxes size={17}/>
              Catalog
              <ChevronDown size={15}/>
            </summary>
            {navigation.slice(1, 3).map(item => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                className={
                  pathname === item.href ? "active" : ""
                }
              >
                <item.icon size={16}/>
                {item.label}
              </Link>
            ))}
          </details>

          <details
            className="nrv-nav-group"
            open={pathname === "/admin/orders" ? true : undefined}
          >
            <summary>
              <ShoppingBag size={17}/>
              Sales
              <ChevronDown size={15}/>
            </summary>
            <Link
              href="/admin/orders"
              className={
                pathname === "/admin/orders" ? "active" : ""
              }
              onClick={() => setMenuOpen(false)}
            >
              <ShoppingBag size={16}/>
              Orders
            </Link>
            <span>Returns — Not available</span>
          </details>

          <div className="nrv-side-unavailable">
            <span><Users size={17}/> Customers</span>
            <span><Truck size={17}/> Shipping</span>
            <span><Wallet size={17}/> Payments</span>
            <span><ChartNoAxesCombined size={17}/> Reports</span>
            <span><Settings size={17}/> System</span>
          </div>
        </nav>

        <div className="nrv-side-bottom">
          <span className="nrv-status-dot"/>
          NuurMart Admin
        </div>
      </aside>

      <div className="nrv-workspace">
        <header className="nrv-topbar">
          <div className="nrv-topbar-heading">
            <button
              type="button"
              className="nrv-mobile-menu"
              onClick={() => setMenuOpen(!menuOpen)}
              aria-label="Toggle admin menu"
            >
              <Boxes size={19}/>
            </button>
            <div>
              <h1>{title}</h1>
              <p>{subtitle}</p>
            </div>
          </div>

          <div className="nrv-top-actions">
            <Link
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="nrv-visit"
              title="Open NuurMart Store"
            >
              <ExternalLink size={17}/>
            </Link>

            {onSearch && (
              <label className="nrv-header-search">
                <Search size={17}/>
                <input
                  type="search"
                  placeholder="Search orders..."
                  value={search ?? ""}
                  onChange={e => onSearch(e.target.value)}
                />
              </label>
            )}

            <div className="nrv-admin-user">
              <span className="nrv-avatar">
                {admin.name.charAt(0).toUpperCase()}
              </span>
              <span>
                <strong>{admin.name}</strong>
                <small>{admin.role.replace("_", " ")}</small>
              </span>
            </div>

            <button
              type="button"
              className="nrv-logout"
              disabled={signingOut}
              onClick={() => void logout()}
            >
              <LogOut size={17}/>
              <span>Logout</span>
            </button>
          </div>
        </header>

        <main className="nrv-main">
          {logoutError && (
            <p className="nrv-error" role="alert">
              {logoutError}
            </p>
          )}
          {children}
        </main>
      </div>
    </div>
  );
}
