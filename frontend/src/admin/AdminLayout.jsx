import React, {
  useState,
  useEffect,
} from "react";
import AnimatedBackground from "../components/AnimatedBackground";
import {
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { Suspense } from "react";
import PageLoader from "../components/PageLoader";
import {
  AnimatePresence,
  motion,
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
} from "lucide-react";

import { useApp } from "../context/AppContext";

// ========================================
// Admin Navigation
// ========================================

const navigation = [
  {
    label: "Dashboard",
    path: "/admin/dashboard",
    icon: LayoutDashboard,
  },
  {
    label: "Exhibits",
    path: "/admin/exhibits",
    icon: Landmark,
  },
  {
    label: "Tours",
    path: "/admin/tours",
    icon: Route,
  },
  {
    label: "Visitors",
    path: "/admin/visitors",
    icon: Users,
  },
  {
    label: "Feedback",
    path: "/admin/feedback",
    icon: MessageSquare,
  },
  {
    label: "QR Codes",
    path: "/admin/qr",
    icon: QrCode,
  },
  {
    label: "Audio Guides",
    path: "/admin/audio",
    icon: Headphones,
  },
  {
    label: "Settings",
    path: "/admin/profile",
    icon: Settings,
  },
];

// ========================================
// Admin Layout
// ========================================

export default function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const { user, logout } = useApp();

  const navigate = useNavigate();

  const location = useLocation();

// Close sidebar whenever the route changes.

useEffect(() => {
  setSidebarOpen(false);
}, [location.pathname]);

// Close sidebar with the Escape key.

useEffect(() => {
  if (!sidebarOpen) return;

  function handleEscape(event) {
    if (event.key === "Escape") {
      setSidebarOpen(false);
    }
  }

  document.addEventListener(
    "keydown",
    handleEscape
  );

  return () => {
    document.removeEventListener(
      "keydown",
      handleEscape
    );
  };

}, [sidebarOpen]);

  const currentPage = navigation.find(
    (item) => item.path === location.pathname
  );

  // ========================================
  // Common Logout
  // ========================================

  function handleLogout() {
    logout();

    navigate("/login", {
      replace: true,
    });
  }

  return (
    <div className="admin-shell">

      {/* Mobile Overlay */}

      {sidebarOpen && (
        <div
          className="admin-mobile-overlay"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* ========================================
          Sidebar
      ======================================== */}

      <aside
      id="mp-admin-sidebar"
aria-label="Administrator sidebar"
        className={`admin-sidebar ${
          sidebarOpen ? "open" : ""
        }`}
      >
        <div className="admin-brand">
          <motion.div
            whileHover={{ rotate: 30 }}
            className="admin-brand-icon"
          >
            <Compass size={30} />
          </motion.div>

          <div>
            <h2>MusePath</h2>

            <span>Administration</span>
          </div>

          <button
            className="admin-mobile-close"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close menu"
          >
            <X size={22} />
          </button>
        </div>

        <div className="admin-nav-label">
          MANAGEMENT
        </div>
<nav
  className="admin-nav"
  aria-label="Administrator navigation"
>
          {navigation.map((item, index) => {
            const Icon = item.icon;

            return (
              <motion.div
                key={item.path}
                initial={{ opacity: 0, x: -15 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{
                  delay: index * 0.05,
                }}
              >
                <NavLink
                  to={item.path}
                  onClick={() => setSidebarOpen(false)}
                  className={({ isActive }) =>
                    `admin-nav-link ${
                      isActive ? "active" : ""
                    }`
                  }
                >
                  <Icon size={20} />

                  <span>{item.label}</span>

                  <ChevronRight size={15} />
                </NavLink>
              </motion.div>
            );
          })}
        </nav>

        {/* Admin Account */}

        <div className="admin-sidebar-footer">
          <div className="admin-user-info">
            <div className="admin-avatar">
              {user?.name?.charAt(0).toUpperCase() || "A"}
            </div>

            <div>
              <strong>
                {user?.name || "Administrator"}
              </strong>

              <small>Administrator</small>
            </div>
          </div>

          <motion.button
            className="admin-logout"
            onClick={handleLogout}
            whileTap={{ scale: 0.96 }}
          >
            <LogOut size={19} />

            Sign out
          </motion.button>
        </div>
      </aside>

      {/* ========================================
          Main Content
      ======================================== */}

      <div className="admin-main">

        {/* Header */}

        <header className="admin-topbar">
          <div className="admin-topbar-left">
            <button
  type="button"
  className="admin-menu-button"
  onClick={() =>
    setSidebarOpen((previous) => !previous)
  }
  aria-label={
    sidebarOpen
      ? "Close administrator menu"
      : "Open administrator menu"
  }
  aria-expanded={sidebarOpen}
  aria-controls="mp-admin-sidebar"
>
  {sidebarOpen
    ? <X size={24} />
    : <Menu size={24} />}
</button>

            <div>
              <span>Administration</span>

              <h2>
                {currentPage?.label || "Dashboard"}
              </h2>
            </div>
          </div>

          <div className="admin-topbar-profile">
            <div className="admin-avatar">
              {user?.name?.charAt(0).toUpperCase() || "A"}
            </div>

            <div>
              <strong>{user?.name}</strong>

              <small>Admin</small>
            </div>
          </div>
        </header>

        
{/* ========================================
    Animated Background & Page Transitions
======================================== */}

<div className="mp-admin-ambient">

  {/* Continuous animated background */}

  <AnimatedBackground />

  {/* Admin page content */}

  <div className="mp-admin-foreground">

    <AnimatePresence mode="wait">
      <motion.main
        key={location.pathname}
        className="admin-content"
        initial={{
          opacity: 0,
          y: 15,
        }}
        animate={{
          opacity: 1,
          y: 0,
        }}
        exit={{
          opacity: 0,
          y: -10,
        }}
        transition={{
          duration: 0.2,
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