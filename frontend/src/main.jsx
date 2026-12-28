
import React, {
  lazy,
  Suspense,
} from "react";

import { createRoot } from "react-dom/client";

import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  Outlet,
} from "react-router-dom";

import { Toaster } from "react-hot-toast";
import { MotionConfig } from "framer-motion";

// ========================================
// Common Components
// ========================================

import Layout from "./components/Layout";
import AnimatedBackground from "./components/AnimatedBackground";
import ScrollToTop from "./components/ScrollToTop";
import PageLoader from "./components/PageLoader";
import PerformanceManager from "./components/PerformanceManager";
import ProtectedRoute from "./components/ProtectedRoute";
import {
  PageMotion,
  MotionObserver,
  MuseAmbient,
} from "./components/MuseMotion";

// ========================================
// Application Context
// ========================================

import {
  AppProvider,
  useApp,
} from "./context/AppContext";

// ========================================
// Global Styles
// ========================================

import "./styles.css";
import "./admin/admin.css";
import "./muse-motion.css";
import "./modern-theme.css";
import "./design-system.css";

// ========================================
// Visitor Pages - Lazy Loading
// ========================================

const Home = lazy(() => import("./pages/Home"));
const Contact = lazy(() => import("./pages/Contact"));

const About = lazy(() => import("./pages/About"));

const Explore = lazy(() => import("./pages/Explore"));

const Exhibit = lazy(() => import("./pages/Exhibit"));

const Tours = lazy(() => import("./pages/Tours"));

const Favorites = lazy(() => import("./pages/Favorites"));

const Scan = lazy(() => import("./pages/Scan"));
const VisitorDashboard = lazy(() =>
  import("./pages/VisitorDashboard")
);

const Payment = lazy(() =>
  import("./pages/Payment")
);
const Auth = lazy(() => import("./pages/Auth"));

// ========================================
// Admin Pages - Lazy Loading
// ========================================

const AdminLayout = lazy(
  () => import("./admin/AdminLayout")
);

const AdminDashboard = lazy(
  () => import("./admin/AdminDashboard")
);

const ManageExhibits = lazy(
  () => import("./admin/ManageExhibits")
);

const ManageTours = lazy(
  () => import("./admin/ManageTours")
);

const ManageVisitors = lazy(
  () => import("./admin/ManageVisitors")
);

const ManageFeedback = lazy(
  () => import("./admin/ManageFeedback")
);

const ManageContacts = lazy(() => import("./admin/ManageContacts"));
const ManagePayments = lazy(
  () => import("./admin/ManagePayments")
);
const ManageQR = lazy(
  () => import("./admin/ManageQR")
);

const ManageAudio = lazy(
  () => import("./admin/ManageAudio")
);

const AdminProfile = lazy(
  () => import("./admin/AdminProfile")
);

// ========================================
// Visitor Page Content
// ========================================

function VisitorPageContent() {
  return (
    <div className="mp-inner-page">
      <AnimatedBackground />
      <PageMotion>
        <Suspense fallback={<PageLoader />}>
          <Outlet />
        </Suspense>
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
      <PageLoader message="Verifying your session..." />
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
        to="/"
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

      {/* Performance Management */}

      <PerformanceManager />

      <ScrollToTop />

      {/* Global Toast Notifications */}

      <Toaster
        position="top-right"
        gutter={12}
        containerStyle={{
          top: 24,
          right: 20,
        }}
        toastOptions={{
          duration: 3500,

          style: {
            background: "#ffffff",
            color: "#211632",
            border: "1px solid #e9e2f3",
            borderRadius: "12px",
            padding: "14px 18px",
            fontSize: "13px",
            fontWeight: 500,
            boxShadow:
              "0 10px 35px rgba(33, 22, 50, 0.12)",
          },

          success: {
            duration: 3000,

            iconTheme: {
              primary: "#059669",
              secondary: "#ffffff",
            },
          },

          error: {
            duration: 4500,

            iconTheme: {
              primary: "#dc2626",
              secondary: "#ffffff",
            },
          },

          loading: {
            iconTheme: {
              primary: "#7c3aed",
              secondary: "#ede9fe",
            },
          },
        }}
      />

      {/* Global Animation Components */}

      <MotionObserver />

      <MuseAmbient />

      {/* Lazy Loading Routes */}

      <Suspense fallback={<PageLoader />}>

        <Routes>

          {/* ========================================
              Visitor Layout
          ======================================== */}

          <Route element={<VisitorLayout />}>

            {/* ========================================
                Public Routes
            ======================================== */}

            <Route path="/" element={<Home />} />
            <Route path="/explore" element={<Explore />} />
            <Route path="/about" element={<About />} />
            <Route path="/contact" element={<Contact />} />

            <Route
              path="/login"
              element={<GuestRoute />}
            />

            <Route
              path="/register"
              element={<GuestRoute register />}
            />

            {/* ========================================
                Protected Routes - Login Required
            ======================================== */}

            <Route element={<ProtectedRoute />}>

              <Route
                path="/exhibit/:id"
                element={<Exhibit />}
              />

              <Route
                path="/scan"
                element={<Scan />}
              />

            </Route>

            {/* ========================================
                Visitor Only Routes
            ======================================== */}

            <Route
              element={
                <ProtectedRoute role="visitor" />
                
              }
            >
<Route
  path="/dashboard"
  element={<VisitorDashboard />}
/>

<Route
  path="/payment"
  element={<Payment />}
/>
              <Route
                path="/tours"
                element={<Tours />}
              />

              <Route
                path="/favorites"
                element={<Favorites />}
              />

            </Route>

          </Route>

          {/* ========================================
              Old Admin Login Redirect
          ======================================== */}

          <Route
            path="/admin/login"
            element={
              <Navigate
                to="/login"
                replace
              />
            }
          />

          {/* ========================================
              Protected Admin Routes
          ======================================== */}

          <Route
            element={
              <ProtectedRoute role="admin" />
            }
          >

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
  path="payments"
  element={<ManagePayments />}
/>
              <Route
                path="feedback"
                element={<ManageFeedback />}
              />

              <Route path="contacts" element={<ManageContacts />} />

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

      </Suspense>

    </>
  );
}

// ========================================
// Render Application
// ========================================
createRoot(
  document.getElementById("root")
).render(
  <BrowserRouter
    future={{
      v7_startTransition: true,
      v7_relativeSplatPath: true,
    }}
  >
    <MotionConfig reducedMotion="user">
      <AppProvider>
        <App />
      </AppProvider>
    </MotionConfig>
  </BrowserRouter>
);