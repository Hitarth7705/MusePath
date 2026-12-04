import React from "react";

import { createRoot } from "react-dom/client";

import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  Outlet,
} from "react-router-dom";

import { Toaster } from "react-hot-toast";

// ========================================
// Application Context
// ========================================

import {
  AppProvider,
  useApp,
} from "./context/AppContext";

// ========================================
// Visitor Pages
// ========================================

import Layout from "./components/Layout";

import Home from "./pages/Home";
import Explore from "./pages/Explore";
import Exhibit from "./pages/Exhibit";
import Tours from "./pages/Tours";
import Favorites from "./pages/Favorites";
import Scan from "./pages/Scan";
import Auth from "./pages/Auth";

// ========================================
// Admin Pages
// ========================================

import AdminProtectedRoute from "./admin/AdminProtectedRoute";
import AdminLayout from "./admin/AdminLayout";
import AdminDashboard from "./admin/AdminDashboard";

import ManageExhibits from "./admin/ManageExhibits";
import ManageTours from "./admin/ManageTours";
import ManageVisitors from "./admin/ManageVisitors";
import ManageFeedback from "./admin/ManageFeedback";
import ManageQR from "./admin/ManageQR";
import ManageAudio from "./admin/ManageAudio";
import AdminProfile from "./admin/AdminProfile";
import AnimatedBackground from "./components/AnimatedBackground";
// ========================================
// Styles
// ========================================

import "./styles.css";
import "./admin/admin.css";
import "./muse-motion.css";
import "./modern-theme.css";

import {
  PageMotion,
  MotionObserver,
  MuseAmbient,
} from "./components/MuseMotion";
import { useLocation } from "react-router-dom";
import { MotionConfig } from "framer-motion";

function VisitorPageContent() {
  const { pathname } = useLocation();

  const isHomePage = pathname === "/";

  if (isHomePage) {
    return (
      <PageMotion>
        <Outlet />
      </PageMotion>
    );
  }

  return (
    <div className="mp-inner-page">
      <AnimatedBackground />

      <PageMotion>
        <Outlet />
      </PageMotion>
    </div>
  );
}
// ========================================
// Visitor Layout
// ========================================

function VisitorLayout() {
  return (
    <Layout>
     <VisitorPageContent />
    </Layout>
  );
}

// ========================================
// Guest Authentication Route
// ========================================

function GuestRoute({ register = false }) {
  const { user, authLoading } = useApp();

  if (authLoading) {
    return (
      <div className="admin-auth-loading">
        <h3>Loading MusePath...</h3>
      </div>
    );
  }

  if (user?.role === "admin") {
    return (
      <Navigate
        to="/admin/dashboard"
        replace
      />
    );
  }

  if (user?.role === "visitor") {
    return (
      <Navigate
        to="/explore"
        replace
      />
    );
  }

  return <Auth register={register} />;
}

// ========================================
// Application
// ========================================

function App() {
  return (
    <>
      <Toaster position="top-right" />
      <MotionObserver />

<MuseAmbient />
      <Routes>

        {/* ========================================
            Visitor Routes
        ======================================== */}

        <Route element={<VisitorLayout />}>

          <Route
            path="/"
            element={<Home />}
          />

          <Route
            path="/explore"
            element={<Explore />}
          />

          <Route
            path="/exhibit/:id"
            element={<Exhibit />}
          />

          <Route
            path="/tours"
            element={<Tours />}
          />

          <Route
            path="/favorites"
            element={<Favorites />}
          />

          <Route
            path="/scan"
            element={<Scan />}
          />

          <Route
            path="/login"
            element={<GuestRoute />}
          />

          <Route
            path="/register"
            element={<GuestRoute register />}
          />

        </Route>

        {/* ========================================
            Old Admin Login Redirect
        ======================================== */}

        <Route
          path="/admin/login"
          element={<Navigate to="/login" replace />}
        />

        {/* ========================================
            Protected Admin Routes
        ======================================== */}

        <Route element={<AdminProtectedRoute />}>

          <Route
            path="/admin"
            element={<AdminLayout />}
          >

            <Route
              index
              element={
                <Navigate
                  to="dashboard"
                  replace
                />
              }
            />

            <Route
              path="dashboard"
              element={<AdminDashboard />}
            />

            <Route
              path="exhibits"
              element={<ManageExhibits />}
            />

            <Route
              path="tours"
              element={<ManageTours />}
            />

            <Route
              path="visitors"
              element={<ManageVisitors />}
            />

            <Route
              path="feedback"
              element={<ManageFeedback />}
            />

            <Route
              path="qr"
              element={<ManageQR />}
            />

            <Route
              path="audio"
              element={<ManageAudio />}
            />

            <Route
              path="profile"
              element={<AdminProfile />}
            />

          </Route>

        </Route>

        {/* ========================================
            Page Not Found
        ======================================== */}

        <Route
          path="*"
          element={
            <div className="shell page-pad">
              <h1>404 - Page not found</h1>
            </div>
          }
        />

      </Routes>
    </>
  );
}

// ========================================
// Render Application
// ========================================
createRoot(
  document.getElementById("root")
).render(
  <BrowserRouter>
    <MotionConfig reducedMotion="user">
      <AppProvider>
        <App />
      </AppProvider>
    </MotionConfig>
  </BrowserRouter>
);