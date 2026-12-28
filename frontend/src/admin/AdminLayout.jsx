
import React, {
  useState,
  useEffect,
  useRef,
  Suspense,
} from "react";
import {
  NavLink,
  Link,
  Outlet,
  useLocation,
  useNavigate,
} from "react-router-dom";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
} from "framer-motion";
import {
  LayoutDashboard,
  Landmark,
  Route,
  Users,
  MessageSquare,
  QrCode,
  Headphones,
  Settings,
  LogOut,
  Menu,
  X,
  Compass,
  ChevronRight,
  ArrowUpRight,
  Mail,
  CreditCard,
} from "lucide-react";

import AnimatedBackground from "../components/AnimatedBackground";
import PageLoader from "../components/PageLoader";
import { useApp } from "../context/AppContext";

const navigation = [
  ["Dashboard", "dashboard", LayoutDashboard],
  ["Exhibits", "exhibits", Landmark],
  ["Tours", "tours", Route],
  ["Visitors", "visitors", Users],
  ["Payments", "payments", CreditCard],
  ["Feedback", "feedback", MessageSquare],
  ["Contact Messages", "contacts", Mail],
  ["QR Codes", "qr", QrCode],
  ["Audio Guides", "audio", Headphones],
  ["Settings", "profile", Settings],
].map(([label, slug, icon]) => ({
  label,
  path: `/admin/${slug}`,
  icon,
}));

export default function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const { user, logout } = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const reduced = useReducedMotion();

  const menuRef = useRef(null);
  const closeRef = useRef(null);

  const name = user?.name || "Administrator";

  const initials =
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((n) => n[0])
      .join("")
      .toUpperCase() || "A";

  const currentPage = navigation.find(
    (item) =>
      location.pathname === item.path ||
      location.pathname.startsWith(`${item.path}/`)
  );

  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!sidebarOpen) return;

    closeRef.current?.focus();

    const onKey = (event) => {
      if (event.key === "Escape") {
        setSidebarOpen(false);
        menuRef.current?.focus();
      }
    };

    const media = window.matchMedia("(max-width: 768px)");

    const onResize = (event) => {
      if (!event.matches) {
        setSidebarOpen(false);
      }
    };

    document.addEventListener("keydown", onKey);
    media.addEventListener("change", onResize);

    return () => {
      document.removeEventListener("keydown", onKey);
      media.removeEventListener("change", onResize);
    };
  }, [sidebarOpen]);

  function closeMenu() {
    setSidebarOpen(false);
    menuRef.current?.focus();
  }

  function handleLogout() {
    logout();
    navigate("/login", { replace: true });
  }

  return (
    <div className="admin-shell">
      <a className="admin-skip" href="#admin-main-content">
        Skip to content
      </a>

      {sidebarOpen && (
        <div
          className="admin-mobile-overlay"
          onClick={closeMenu}
          aria-hidden="true"
        />
      )}

      <aside
        id="mp-admin-sidebar"
        aria-label="Administrator sidebar"
        className={`admin-sidebar ${sidebarOpen ? "open" : ""}`}
      >
        <div className="admin-brand">
          <motion.div
            className="admin-brand-icon"
            whileHover={reduced ? {} : { rotate: -15 }}
            whileTap={reduced ? {} : { scale: 0.95 }}
            aria-hidden="true"
          >
            <Compass size={24} />
          </motion.div>

          <div className="admin-brand-text">
            <h2 className="admin-brand-title">
              muse<span className="admin-brand-gold">path.</span>
            </h2>
            <span className="admin-brand-subtitle">
              Administration
            </span>
          </div>

          <button
            ref={closeRef}
            type="button"
            className="admin-mobile-close"
            onClick={closeMenu}
            aria-label="Close menu"
          >
            <X size={22} />
          </button>
        </div>

        <div className="admin-nav-label">MANAGEMENT</div>

        <nav
          className="admin-nav"
          aria-label="Administrator navigation"
        >
          {navigation.map(({ label, path, icon: Icon }, index) => (
            <motion.div
              key={path}
              initial={reduced ? false : { opacity: 0, x: -15 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{
                delay: reduced ? 0 : index * 0.05,
              }}
            >
              <NavLink
                to={path}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `admin-nav-link ${isActive ? "active" : ""}`
                }
              >
                <Icon size={20} />
                <span>{label}</span>
                <ChevronRight size={15} />
              </NavLink>
            </motion.div>
          ))}
        </nav>

        <div className="admin-sidebar-footer">
          <Link className="admin-public-link" to="/">
            View museum
            <ArrowUpRight size={16} />
          </Link>

          <div className="admin-user-info">
            <div className="admin-avatar">{initials}</div>

            <div>
              <strong>{name}</strong>
              <small>Administrator</small>
            </div>
          </div>

          <motion.button
            type="button"
            className="admin-logout"
            onClick={handleLogout}
            whileTap={reduced ? {} : { scale: 0.96 }}
          >
            <LogOut size={19} />
            Sign out
          </motion.button>
        </div>
      </aside>

      <div className="admin-main">
        <header className="admin-topbar">
          <div className="admin-topbar-left">
            <button
              ref={menuRef}
              type="button"
              className="admin-menu-button"
              onClick={() => setSidebarOpen((value) => !value)}
              aria-label={
                sidebarOpen
                  ? "Close administrator menu"
                  : "Open administrator menu"
              }
              aria-expanded={sidebarOpen}
              aria-controls="mp-admin-sidebar"
            >
              {sidebarOpen ? (
                <X size={24} />
              ) : (
                <Menu size={24} />
              )}
            </button>

            <div>
              <span>
                Administration / {currentPage?.label || "Overview"}
              </span>
              <h2>{currentPage?.label || "Dashboard"}</h2>
            </div>
          </div>

          <Link
            to="/admin/profile"
            className="admin-topbar-profile"
            aria-label="Administrator settings"
          >
            <div className="admin-avatar">{initials}</div>
            <div>
              <strong>{name}</strong>
              <small>Admin</small>
            </div>
          </Link>
        </header>

        <div className="mp-admin-ambient">
          <AnimatedBackground />

          <div className="mp-admin-foreground">
            <AnimatePresence mode="wait">
              <motion.main
                id="admin-main-content"
                tabIndex={-1}
                key={location.pathname}
                className="admin-content"
                initial={
                  reduced ? false : { opacity: 0, y: 15 }
                }
                animate={{ opacity: 1, y: 0 }}
                exit={
                  reduced
                    ? { opacity: 1 }
                    : { opacity: 0, y: -10 }
                }
                transition={{
                  duration: reduced ? 0 : 0.2,
                }}
              >
                <Suspense
                  fallback={
                    <PageLoader message="Loading administration..." />
                  }
                >
                  <Outlet />
                </Suspense>
              </motion.main>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
}
