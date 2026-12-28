
import React, { useEffect, useState } from "react";

import {
  motion,
  animate,
  useReducedMotion,
} from "framer-motion";

import { Link } from "react-router-dom";

import {
  Landmark,
  Images,
  Users,
  Route,
  MessageSquare,
  ArrowUpRight,
  ArrowRight,
  Plus,
  RefreshCw,
  Star,
  Heart,
  Headphones,
  QrCode,
  Layers,
  Clock,
  CalendarDays,
  Activity,
  Sparkles,
  AlertCircle,
  CheckCircle2,
  BarChart3,
  TrendingUp,
  CreditCard,
  Gift,
  IndianRupee,
  Wallet,
  Receipt,
  CircleCheck,
  CircleX,
  Clock3,
} from "lucide-react";

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";

import adminApi from "./adminApi";
import { useApp } from "../context/AppContext";
import "./AdminDashboard.css";

// ========================================
// Chart Colors
// ========================================

const COLORS = [
  "#806332",
  "#B89B5E",
  "#34465A",
  "#527D78",
  "#B89B5E",
  "#986B59",
  "#64788A",
  "#64748b",
];

// ========================================
// Animation Variants
// ========================================

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.08 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.4 },
  },
};

// ========================================
// Animated Counter
// ========================================

function AnimatedCounter({ value = 0 }) {
  const [count, setCount] = useState(0);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const target = Number(value) || 0;

    if (reduceMotion) {
      setCount(target);
      return;
    }

    const animation = animate(0, target, {
      duration: 1.2,
      onUpdate: (latest) => setCount(Math.round(latest)),
    });

    return () => animation.stop();
  }, [value, reduceMotion]);

  return <>{count.toLocaleString("en-IN")}</>;
}

// ========================================
// Currency Counter
// ========================================

function CurrencyCounter({ value = 0 }) {
  const [count, setCount] = useState(0);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const target = Number(value) || 0;

    if (reduceMotion) {
      setCount(target);
      return;
    }

    const animation = animate(0, target, {
      duration: 1.2,
      onUpdate: (latest) => setCount(latest),
    });

    return () => animation.stop();
  }, [value, reduceMotion]);

  return (
    <>
      ₹
      {count.toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}
    </>
  );
}

// ========================================
// Format Helpers
// ========================================

function formatDate(value) {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Not available";
  }

  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatDateTime(value) {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Not available";
  }

  return date.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatCurrency(value) {
  return `₹${Number(value || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatChartDate(value) {
  return new Date(`${value}T00:00:00Z`).toLocaleDateString(
    "en-IN",
    {
      day: "numeric",
      month: "short",
      timeZone: "UTC",
    }
  );
}

// ========================================
// Avatar
// ========================================

function Avatar({ name = "Visitor" }) {
  const initials = String(name || "Visitor")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();

  return (
    <div className="mp-dash-avatar">
      {initials || "V"}
    </div>
  );
}

// ========================================
// Empty State
// ========================================

function EmptyState({ message }) {
  return (
    <div className="mp-dash-empty">
      <Landmark size={30} />
      <p>{message}</p>
    </div>
  );
}

// ========================================
// Payment Status
// ========================================

function PaymentStatus({ status }) {
  const normalizedStatus = String(status || "pending").toLowerCase();

  const config = {
    success: {
      label: "Success",
      icon: CircleCheck,
      className: "success",
    },
    pending: {
      label: "Pending",
      icon: Clock3,
      className: "pending",
    },
    failed: {
      label: "Failed",
      icon: CircleX,
      className: "failed",
    },
  };

  const current = config[normalizedStatus] || config.pending;
  const Icon = current.icon;

  return (
    <span className={`mp-dash-payment-status ${current.className}`}>
      <Icon size={14} />
      {current.label}
    </span>
  );
}

// ========================================
// Dashboard Component
// ========================================

export default function AdminDashboard() {
  const { user } = useApp();

  const [stats, setStats] = useState(null);

  const [paymentData, setPaymentData] = useState({
    payments: [],
    summary: {
      totalPayments: 0,
      successfulPayments: 0,
      pendingPayments: 0,
      failedPayments: 0,
      totalRevenue: 0,
    },
  });

  const [paymentsLoading, setPaymentsLoading] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [paymentError, setPaymentError] = useState("");

  const [refreshKey, setRefreshKey] = useState(0);
  const [activeCategory, setActiveCategory] = useState(null);

  const reduceMotion = useReducedMotion();

  // ========================================
  // Fetch Dashboard Data
  // ========================================

  useEffect(() => {
    const controller = new AbortController();

    async function loadDashboard() {
      setLoading(true);
      setError("");

      try {
        const response = await adminApi.get("/dashboard", {
          signal: controller.signal,
        });

        if (!controller.signal.aborted) {
          setStats(response.data);
          setActiveCategory(null);
        }
      } catch (err) {
        if (controller.signal.aborted) return;

        setError(
          err.response?.data?.message ||
          "Unable to load dashboard statistics."
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadDashboard();

    return () => controller.abort();
  }, [refreshKey]);

  // ========================================
  // Fetch Admin Payments
  // ========================================

  useEffect(() => {
    const controller = new AbortController();

    async function loadPayments() {
      setPaymentsLoading(true);
      setPaymentError("");

      try {
        const response = await adminApi.get("/payments", {
          params: {
            page: 1,
            limit: 5,
          },
          signal: controller.signal,
        });

        if (!controller.signal.aborted) {
          setPaymentData({
            payments: response.data?.payments || [],
            summary: {
              totalPayments:
                response.data?.summary?.totalPayments || 0,
              successfulPayments:
                response.data?.summary?.successfulPayments || 0,
              pendingPayments:
                response.data?.summary?.pendingPayments || 0,
              failedPayments:
                response.data?.summary?.failedPayments || 0,
              totalRevenue:
                response.data?.summary?.totalRevenue || 0,
            },
          });
        }
      } catch (err) {
        if (controller.signal.aborted) return;

        console.error(
          "Unable to load admin payments:",
          err.response?.data || err.message
        );

        setPaymentError(
          err.response?.data?.message ||
          "Unable to load payment records."
        );
      } finally {
        if (!controller.signal.aborted) {
          setPaymentsLoading(false);
        }
      }
    }

    loadPayments();

    return () => controller.abort();
  }, [refreshKey]);

  // ========================================
  // Loading State
  // ========================================

  if (loading && !stats) {
    return (
      <div className="mp-dashboard" role="status">
        <div className="mp-dash-skeleton heading" />

        <div className="mp-dash-stat-grid">
          {[1, 2, 3, 4].map((item) => (
            <div
              key={item}
              className="mp-dash-skeleton stat"
            />
          ))}
        </div>

        <div className="mp-dash-chart-grid">
          <div className="mp-dash-skeleton chart" />
          <div className="mp-dash-skeleton chart" />
        </div>

        <p className="mp-dash-loading-text">
          Loading museum statistics...
        </p>
      </div>
    );
  }

  // ========================================
  // Initial Error State
  // ========================================

  if (error && !stats) {
    return (
      <div className="mp-dash-error-page">
        <AlertCircle size={50} />
        <h2>Dashboard unavailable</h2>
        <p>{error}</p>

        <button
          className="mp-dash-primary"
          onClick={() =>
            setRefreshKey((previous) => previous + 1)
          }
        >
          <RefreshCw size={17} />
          Try again
        </button>
      </div>
    );
  }

  if (!stats) return null;

  // ========================================
  // Pricing Values
  // ========================================

  const paidExhibits = Number(stats.paidExhibits || 0);
  const freeExhibits = Number(stats.freeExhibits || 0);

  const potentialExhibitRevenue = Number(
    stats.potentialExhibitRevenue || 0
  );

  // ========================================
  // Payment Values
  // ========================================

  const paymentSummary = paymentData.summary || {};

  const totalPayments = Number(
    paymentSummary.totalPayments || 0
  );

  const successfulPayments = Number(
    paymentSummary.successfulPayments || 0
  );

  const pendingPayments = Number(
    paymentSummary.pendingPayments || 0
  );

  const failedPayments = Number(
    paymentSummary.failedPayments || 0
  );

  const totalRevenue = Number(
    paymentSummary.totalRevenue || 0
  );

  const recentPayments = paymentData.payments || [];

  // ========================================
  // Statistics Cards
  // ========================================

  const cards = [
    {
      title: "Total Exhibits",
      value: stats.totalExhibits,
      icon: Images,
      color: "#806332",
      background: "#F0E8D8",
      description: "Museum collection",
      path: "/admin/exhibits",
    },
    {
      title: "Registered Visitors",
      value: stats.totalVisitors,
      icon: Users,
      color: "#34465A",
      background: "#E8EDF2",
      description: "Visitor accounts",
      path: "/admin/visitors",
    },
    {
      title: "Museum Tours",
      value: stats.totalTours,
      icon: Route,
      color: "#94733D",
      background: "#F8F1E3",
      description: "Saved visitor tours",
      path: "/admin/tours",
    },
    {
      title: "Total Feedback",
      value: stats.totalFeedback,
      icon: MessageSquare,
      color: "#376B59",
      background: "#E8F2EC",
      description: "Visitor reviews",
      path: "/admin/feedback",
    },
  ];

  // ========================================
  // Secondary Statistics
  // ========================================

  const secondaryStats = [
    {
      icon: Layers,
      label: "Categories",
      value: stats.totalCategories,
    },
    {
      icon: Sparkles,
      label: "Featured exhibits",
      value: stats.featuredExhibits,
    },
    {
      icon: Headphones,
      label: "Audio-enabled exhibits",
      value: stats.audioExhibits,
    },
    {
      icon: Heart,
      label: "Saved favorites",
      value: stats.totalFavorites,
    },
  ];

  // ========================================
  // Quick Actions
  // ========================================

  const quickActions = [
    {
      icon: Landmark,
      title: "Manage Exhibits",
      description: "Add or update museum exhibits",
      path: "/admin/exhibits",
    },
    {
      icon: Route,
      title: "Manage Tours",
      description: "Review visitor-created tours",
      path: "/admin/tours",
    },
    {
      icon: Users,
      title: "Manage Visitors",
      description: "View registered visitors",
      path: "/admin/visitors",
    },
    {
      icon: QrCode,
      title: "QR Codes",
      description: "Generate exhibit QR codes",
      path: "/admin/qr",
    },
    {
      icon: Headphones,
      title: "Audio Guides",
      description: "Manage exhibit narration",
      path: "/admin/audio",
    },
    {
      icon: MessageSquare,
      title: "Visitor Feedback",
      description: "Review museum experiences",
      path: "/admin/feedback",
    },
  ];

  const categories = stats.categoryAnalytics || [];
  const ratings = stats.ratingDistribution || [];
  const totalRatings = stats.totalRatings || 0;

  const audioCoverage = Math.min(
    100,
    Math.max(0, stats.audioCoverage || 0)
  );

  const activeCategoryData =
    activeCategory !== null
      ? categories[activeCategory]
      : null;

  return (
    <motion.div
      className="mp-dashboard"
      variants={containerVariants}
      initial={reduceMotion ? false : "hidden"}
      animate="visible"
    >
      {/* ========================================
          Dashboard Header
      ======================================== */}

      <motion.div
        className="mp-dash-header"
        variants={itemVariants}
      >
        <div>
          <div className="mp-dash-eyebrow">
            <Activity size={15} />
            MUSEUM MANAGEMENT SYSTEM
          </div>

          <h1>
            Welcome back,{" "}
            <span>{user?.name || "Admin"}!</span>
          </h1>

          <p>
            Monitor your collections, visitor engagement
            and museum performance.
          </p>
        </div>

        <div className="mp-dash-header-actions">
          <button
            className="mp-dash-secondary"
            disabled={loading || paymentsLoading}
            onClick={() =>
              setRefreshKey((previous) => previous + 1)
            }
          >
            <RefreshCw
              size={17}
              className={
                loading || paymentsLoading
                  ? "mp-dash-spin"
                  : ""
              }
            />
            Refresh
          </button>

          <Link
            to="/admin/exhibits"
            className="mp-dash-primary"
          >
            <Plus size={18} />
            Add Exhibit
          </Link>
        </div>
      </motion.div>

      {/* Refresh Error */}

      {error && (
        <div className="mp-dash-warning" role="alert">
          <AlertCircle size={19} />
          {error} Showing previously loaded data.
        </div>
      )}

      {/* ========================================
          Welcome Banner
      ======================================== */}

      <motion.section
        className="mp-dash-banner"
        variants={itemVariants}
      >
        <div className="mp-dash-banner-content">
          <span className="mp-dash-banner-tag">
            <Sparkles size={14} />
            ADMINISTRATION OVERVIEW
          </span>

          <h2>
            Preserving history.
            <br />
            Creating experiences.
          </h2>

          <p>
            Manage your digital museum from one place.
            Keep collections organized, enrich visitor
            experiences and make culture more accessible.
          </p>

          <Link to="/admin/exhibits">
            Explore management tools
            <ArrowRight size={17} />
          </Link>
        </div>

        <motion.div
          className="mp-dash-banner-art"
          aria-hidden="true"
          animate={
            reduceMotion
              ? {}
              : { y: [0, -9, 0] }
          }
          transition={{
            duration: 4,
            repeat: Infinity,
          }}
        >
          <div className="mp-dash-orbit orbit-1" />
          <div className="mp-dash-orbit orbit-2" />
          <Landmark size={115} strokeWidth={1} />
        </motion.div>
      </motion.section>

      {/* ========================================
          Database Information
      ======================================== */}

      <div className="mp-dash-update">
        <span>
          <span
            className="mp-dash-live-dot"
            aria-hidden="true"
          />

          {loading
            ? "Refreshing database statistics..."
            : "Database overview"}
        </span>

        {stats.updatedAt && (
          <span>
            <Clock size={14} />
            Updated:{" "}
            {new Date(stats.updatedAt).toLocaleTimeString(
              "en-IN"
            )}
          </span>
        )}
      </div>

      {/* ========================================
          Main Statistics
      ======================================== */}

      <div className="mp-dash-stat-grid">
        {cards.map((card) => {
          const Icon = card.icon;

          return (
            <motion.article
              className="mp-dash-stat-card"
              key={card.title}
              variants={itemVariants}
              whileHover={reduceMotion ? {} : { y: -5 }}
            >
              <div className="mp-dash-stat-top">
                <div
                  className="mp-dash-stat-icon"
                  style={{
                    color: card.color,
                    background: card.background,
                  }}
                >
                  <Icon size={25} />
                </div>

                <Link
                  to={card.path}
                  aria-label={`Manage ${card.title}`}
                  className="mp-dash-stat-arrow"
                >
                  <ArrowUpRight size={19} />
                </Link>
              </div>

              <p>{card.title}</p>

              <h2>
                <AnimatedCounter value={card.value} />
              </h2>

              <span className="mp-dash-stat-caption">
                {card.description}
              </span>
            </motion.article>
          );
        })}
      </div>

      {/* ========================================
          Exhibit Pricing Overview
      ======================================== */}

      <motion.section
        className="mp-dash-pricing-section"
        variants={itemVariants}
      >
        <div className="mp-dash-pricing-heading">
          <div>
            <div className="mp-dash-eyebrow">
              <CreditCard size={15} />
              EXHIBIT MONETIZATION
            </div>

            <h2>Exhibit Pricing Overview</h2>

            <p>
              Monitor paid and free exhibits and their
              combined listed value.
            </p>
          </div>

          <Link
            to="/admin/exhibits"
            className="mp-dash-text-link"
          >
            Manage pricing
            <ArrowUpRight size={17} />
          </Link>
        </div>

        <div className="mp-dash-pricing-grid">
          <article className="mp-dash-pricing-card paid">
            <div className="mp-dash-pricing-icon">
              <CreditCard size={23} />
            </div>

            <div>
              <span>Paid Exhibits</span>

              <strong>
                <AnimatedCounter value={paidExhibits} />
              </strong>

              <p>Exhibits requiring payment</p>
            </div>

            <span className="mp-dash-pricing-tag">
              PAID
            </span>
          </article>

          <article className="mp-dash-pricing-card free">
            <div className="mp-dash-pricing-icon">
              <Gift size={23} />
            </div>

            <div>
              <span>Free Exhibits</span>

              <strong>
                <AnimatedCounter value={freeExhibits} />
              </strong>

              <p>Available without payment</p>
            </div>

            <span className="mp-dash-pricing-tag">
              FREE
            </span>
          </article>

          <article className="mp-dash-pricing-card revenue">
            <div className="mp-dash-pricing-icon">
              <IndianRupee size={23} />
            </div>

            <div>
              <span>Potential Exhibit Revenue</span>

              <strong className="mp-dash-revenue-value">
                <CurrencyCounter
                  value={potentialExhibitRevenue}
                />
              </strong>

              <p>
                Combined listed price of paid exhibits
              </p>
            </div>

            <span className="mp-dash-pricing-tag">
              LISTED VALUE
            </span>
          </article>
        </div>

        <div className="mp-dash-pricing-note">
          <AlertCircle size={16} />

          <span>
            This is the combined listed value of paid
            exhibits, not the amount collected from
            successful visitor payments.
          </span>
        </div>
      </motion.section>

      {/* ========================================
          Actual Payment Overview
      ======================================== */}

      <motion.section
        className="mp-dash-payment-section"
        variants={itemVariants}
      >
        <div className="mp-dash-payment-heading">
          <div>
            <div className="mp-dash-eyebrow">
              <Wallet size={15} />
              PAYMENT MANAGEMENT
            </div>

            <h2>Visitor Payments</h2>

            <p>
              Track visitor transactions and actual collected
              payment revenue.
            </p>
          </div>

          <div className="mp-dash-payment-mode">
            <span className="mp-dash-payment-mode-dot" />
            RAZORPAY TEST MODE
          </div>
        </div>

        {paymentError && (
          <div className="mp-dash-payment-error" role="alert">
            <AlertCircle size={17} />
            {paymentError}
          </div>
        )}

        <div className="mp-dash-payment-summary">
          <article className="mp-dash-payment-summary-card collected">
            <div className="mp-dash-payment-summary-icon">
              <IndianRupee size={22} />
            </div>

            <div>
              <span>Actual Collected Revenue</span>

              <strong>
                <CurrencyCounter value={totalRevenue} />
              </strong>

              <small>Successful payments only</small>
            </div>
          </article>

          <article className="mp-dash-payment-summary-card">
            <div className="mp-dash-payment-summary-icon">
              <Receipt size={22} />
            </div>

            <div>
              <span>Total Transactions</span>

              <strong>
                <AnimatedCounter value={totalPayments} />
              </strong>

              <small>All payment records</small>
            </div>
          </article>

          <article className="mp-dash-payment-summary-card successful">
            <div className="mp-dash-payment-summary-icon">
              <CheckCircle2 size={22} />
            </div>

            <div>
              <span>Successful</span>

              <strong>
                <AnimatedCounter value={successfulPayments} />
              </strong>

              <small>Verified payments</small>
            </div>
          </article>

          <article className="mp-dash-payment-summary-card pending">
            <div className="mp-dash-payment-summary-icon">
              <Clock3 size={22} />
            </div>

            <div>
              <span>Pending</span>

              <strong>
                <AnimatedCounter value={pendingPayments} />
              </strong>

              <small>Awaiting confirmation</small>
            </div>
          </article>

          <article className="mp-dash-payment-summary-card failed">
            <div className="mp-dash-payment-summary-icon">
              <CircleX size={22} />
            </div>

            <div>
              <span>Failed</span>

              <strong>
                <AnimatedCounter value={failedPayments} />
              </strong>

              <small>Expired or failed orders</small>
            </div>
          </article>
        </div>

        {/* Recent Transactions */}

        <div className="mp-dash-payment-list-header">
          <div>
            <h3>Recent Transactions</h3>
            <p>Latest five visitor payment records</p>
          </div>

          <button
            type="button"
            className="mp-dash-payment-refresh"
            disabled={paymentsLoading}
            onClick={() =>
              setRefreshKey((previous) => previous + 1)
            }
          >
            <RefreshCw
              size={15}
              className={
                paymentsLoading ? "mp-dash-spin" : ""
              }
            />
            Refresh payments
          </button>
        </div>

        {paymentsLoading ? (
          <div className="mp-dash-payment-loading">
            <RefreshCw size={21} className="mp-dash-spin" />
            <span>Loading payment transactions...</span>
          </div>
        ) : recentPayments.length > 0 ? (
          <div className="mp-dash-payment-table-wrap">
            <table className="mp-dash-payment-table">
              <thead>
                <tr>
                  <th>Visitor</th>
                  <th>Purchased Exhibits</th>
                  <th>Amount</th>
                  <th>Payment Date</th>
                  <th>Status</th>
                  <th>Payment ID</th>
                </tr>
              </thead>

              <tbody>
                {recentPayments.map((payment) => (
                  <tr key={payment.id}>
                    <td>
                      <div className="mp-dash-payment-visitor">
                        <Avatar
                          name={payment.visitor?.name}
                        />

                        <div>
                          <strong>
                            {payment.visitor?.name ||
                              "Unknown visitor"}
                          </strong>

                          <span>
                            {payment.visitor?.email ||
                              "Email unavailable"}
                          </span>
                        </div>
                      </div>
                    </td>

                    <td>
                      <div className="mp-dash-payment-exhibits">
                        {payment.exhibits?.length > 0 ? (
                          <>
                            {payment.exhibits
                              .slice(0, 2)
                              .map((exhibit, index) => (
                                <span key={`${exhibit.exhibitId || exhibit.title}-${index}`}>
                                  {exhibit.title}
                                </span>
                              ))}

                            {payment.exhibits.length > 2 && (
                              <small>
                                +{payment.exhibits.length - 2} more
                              </small>
                            )}
                          </>
                        ) : (
                          <span>
                            {payment.product ||
                              "Museum purchase"}
                          </span>
                        )}
                      </div>
                    </td>

                    <td>
                      <strong className="mp-dash-payment-amount">
                        {formatCurrency(payment.amount)}
                      </strong>
                    </td>

                    <td>
                      <span className="mp-dash-payment-date">
                        {formatDateTime(payment.createdAt)}
                      </span>
                    </td>

                    <td>
                      <PaymentStatus status={payment.status} />
                    </td>

                    <td>
                      <span
                        className="mp-dash-payment-id"
                        title={payment.paymentId || payment.orderId || ""}
                      >
                        {payment.paymentId ||
                          payment.orderId ||
                          "Not available"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="mp-dash-payment-empty">
            <div>
              <CreditCard size={30} />
            </div>

            <h3>No payment transactions yet</h3>

            <p>
              When visitors make exhibit purchases, their
              transactions will appear here.
            </p>
          </div>
        )}

        <div className="mp-dash-payment-note">
          <AlertCircle size={16} />

          <span>
            Revenue includes only payments verified as successful.
            Pending and failed transactions are not included.
          </span>
        </div>
      </motion.section>

      {/* ========================================
          Secondary Statistics
      ======================================== */}

      <motion.div
        className="mp-dash-secondary-grid"
        variants={itemVariants}
      >
        {secondaryStats.map((item) => {
          const Icon = item.icon;

          return (
            <div
              className="mp-dash-mini-stat"
              key={item.label}
            >
              <div className="mp-dash-mini-icon">
                <Icon size={20} />
              </div>

              <div>
                <span>{item.label}</span>

                <strong>
                  <AnimatedCounter value={item.value} />
                </strong>
              </div>
            </div>
          );
        })}
      </motion.div>

      {/* ========================================
          Analytics Charts
      ======================================== */}

      <div className="mp-dash-chart-grid">
        {/* Visitor Analytics */}

        <motion.section
          className="mp-dash-panel"
          variants={itemVariants}
        >
          <div className="mp-dash-panel-header">
            <div>
              <h2>Visitor Registrations</h2>
              <p>Last seven days · UTC</p>
            </div>

            <div className="mp-dash-panel-icon">
              <TrendingUp size={21} />
            </div>
          </div>

          <div className="mp-dash-chart-summary">
            <h3>
              <AnimatedCounter value={stats.weeklyVisitors} />
            </h3>

            <span>New registrations</span>
          </div>

          <div className="mp-dash-chart">
            <ResponsiveContainer width="100%" height={270}>
              <AreaChart
                data={stats.visitorAnalytics || []}
                margin={{
                  top: 10,
                  right: 15,
                  left: -20,
                  bottom: 5,
                }}
              >
                <defs>
                  <linearGradient
                    id="mpVisitorGradient"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop
                      offset="0%"
                      stopColor="#806332"
                      stopOpacity={0.35}
                    />

                    <stop
                      offset="100%"
                      stopColor="#806332"
                      stopOpacity={0.02}
                    />
                  </linearGradient>
                </defs>

                <CartesianGrid
                  strokeDasharray="4 4"
                  stroke="#E5DED0"
                  vertical={false}
                />

                <XAxis
                  dataKey="_id"
                  tickFormatter={formatChartDate}
                  tick={{
                    fontSize: 11,
                    fill: "#536273",
                  }}
                  axisLine={false}
                  tickLine={false}
                />

                <YAxis
                  allowDecimals={false}
                  tick={{
                    fontSize: 11,
                    fill: "#536273",
                  }}
                  axisLine={false}
                  tickLine={false}
                />

                <Tooltip
                  labelFormatter={formatChartDate}
                  contentStyle={{
                    borderRadius: "12px",
                    border: "1px solid #E5DED0",
                    boxShadow: "0 5px 20px rgba(0,0,0,0.06)",
                  }}
                />

                <Area
                  type="monotone"
                  dataKey="visitors"
                  name="Registrations"
                  stroke="#806332"
                  strokeWidth={3}
                  fill="url(#mpVisitorGradient)"
                  animationDuration={1200}
                  isAnimationActive={!reduceMotion}
                  activeDot={{
                    r: 6,
                    fill: "#806332",
                  }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </motion.section>

        {/* Category Analytics */}

        <motion.section
          className="mp-dash-panel"
          variants={itemVariants}
        >
          <div className="mp-dash-panel-header">
            <div>
              <h2>Exhibit Categories</h2>
              <p>Collection distribution</p>
            </div>

            <div className="mp-dash-panel-icon">
              <BarChart3 size={21} />
            </div>
          </div>

          {categories.length > 0 ? (
            <>
              <div className="mp-dash-donut">
                <ResponsiveContainer width="100%" height={230}>
                  <PieChart>
                    <Pie
                      data={categories}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={65}
                      outerRadius={95}
                      paddingAngle={3}
                      stroke="none"
                      isAnimationActive={!reduceMotion}
                      animationDuration={1200}
                      onMouseEnter={(_, index) =>
                        setActiveCategory(index)
                      }
                      onMouseLeave={() =>
                        setActiveCategory(null)
                      }
                    >
                      {categories.map((entry, index) => (
                        <Cell
                          key={entry.name}
                          fill={COLORS[index % COLORS.length]}
                          opacity={
                            activeCategory === null ||
                            activeCategory === index
                              ? 1
                              : 0.3
                          }
                        />
                      ))}
                    </Pie>

                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>

                <div className="mp-dash-donut-center">
                  <strong>
                    {activeCategoryData
                      ? activeCategoryData.value
                      : stats.totalExhibits}
                  </strong>

                  <span>
                    {activeCategoryData
                      ? activeCategoryData.name
                      : "Total exhibits"}
                  </span>
                </div>
              </div>

              <div className="mp-dash-legend">
                {categories.map((category, index) => (
                  <button
                    type="button"
                    className="mp-dash-legend-item"
                    aria-pressed={activeCategory === index}
                    key={category.name}
                    onMouseEnter={() =>
                      setActiveCategory(index)
                    }
                    onMouseLeave={() =>
                      setActiveCategory(null)
                    }
                    onFocus={() =>
                      setActiveCategory(index)
                    }
                    onBlur={() =>
                      setActiveCategory(null)
                    }
                    onClick={() =>
                      setActiveCategory(
                        activeCategory === index
                          ? null
                          : index
                      )
                    }
                  >
                    <span
                      className="mp-dash-legend-dot"
                      style={{
                        background: COLORS[index % COLORS.length],
                      }}
                    />

                    <span>{category.name}</span>
                    <strong>{category.value}</strong>
                  </button>
                ))}
              </div>
            </>
          ) : (
            <EmptyState message="No exhibit categories available." />
          )}
        </motion.section>
      </div>

      {/* ========================================
          Feedback and Audio Coverage
      ======================================== */}

      <div className="mp-dash-two-grid">
        {/* Visitor Satisfaction */}

        <motion.section
          className="mp-dash-panel"
          variants={itemVariants}
        >
          <div className="mp-dash-panel-header">
            <div>
              <h2>Visitor Satisfaction</h2>
              <p>Feedback and rating analysis</p>
            </div>

            <div className="mp-dash-panel-icon">
              <Star size={21} />
            </div>
          </div>

          <div className="mp-dash-rating-summary">
            <h3>
              {totalRatings > 0
                ? Number(stats.averageRating || 0).toFixed(1)
                : "—"}

              <span> / 5</span>
            </h3>

            <div className="mp-dash-stars">
              {[1, 2, 3, 4, 5].map((star) => (
                <Star
                  key={star}
                  size={21}
                  fill={
                    star <= Math.round(stats.averageRating || 0)
                      ? "#B89B5E"
                      : "none"
                  }
                  color="#B89B5E"
                />
              ))}
            </div>

            <p>Based on {totalRatings} ratings</p>
          </div>

          <div className="mp-dash-rating-bars">
            {ratings.map((item) => {
              const percentage =
                totalRatings > 0
                  ? (item.count / totalRatings) * 100
                  : 0;

              return (
                <div
                  className="mp-dash-rating-row"
                  key={item.rating}
                >
                  <span>
                    {item.rating}
                    <Star size={13} />
                  </span>

                  <div className="mp-dash-progress">
                    <motion.div
                      initial={{
                        width: reduceMotion ? `${percentage}%` : 0,
                      }}
                      animate={{
                        width: `${percentage}%`,
                      }}
                      transition={{
                        duration: reduceMotion ? 0 : 1,
                      }}
                    />
                  </div>

                  <strong>{item.count}</strong>
                </div>
              );
            })}
          </div>

          <div className="mp-dash-satisfaction">
            <CheckCircle2 size={20} />

            <div>
              <strong>
                {totalRatings > 0
                  ? `${stats.satisfactionRate}% positive ratings`
                  : "No ratings yet"}
              </strong>

              <p>
                Percentage of ratings with 4 or 5 stars
              </p>
            </div>
          </div>
        </motion.section>

        {/* Audio Guide Coverage */}

        <motion.section
          className="mp-dash-panel"
          variants={itemVariants}
        >
          <div className="mp-dash-panel-header">
            <div>
              <h2>Audio Guide Coverage</h2>
              <p>Digital narration availability</p>
            </div>

            <div className="mp-dash-panel-icon">
              <Headphones size={21} />
            </div>
          </div>

          <div className="mp-dash-coverage">
            <div
              className="mp-dash-coverage-ring"
              style={{
                background: `conic-gradient(
                  #806332 ${audioCoverage}%,
                  #E5DED0 ${audioCoverage}%
                )`,
              }}
            >
              <div className="mp-dash-coverage-inner">
                <Headphones size={27} />

                <strong>
                  <AnimatedCounter value={audioCoverage} />
                  %
                </strong>

                <span>Coverage</span>
              </div>
            </div>
          </div>

          <div className="mp-dash-coverage-stats">
            <div>
              <span>With narration</span>
              <strong>{stats.audioExhibits || 0}</strong>
            </div>

            <div>
              <span>Without narration</span>
              <strong>
                {Math.max(
                  0,
                  (stats.totalExhibits || 0) -
                  (stats.audioExhibits || 0)
                )}
              </strong>
            </div>
          </div>

          <Link
            to="/admin/audio"
            className="mp-dash-panel-link"
          >
            Manage audio guides
            <ArrowRight size={17} />
          </Link>
        </motion.section>
      </div>

      {/* ========================================
          Quick Management Actions
      ======================================== */}

      <motion.section
        className="mp-dash-panel"
        variants={itemVariants}
      >
        <div className="mp-dash-panel-header">
          <div>
            <h2>Quick Management</h2>
            <p>Access museum administration tools</p>
          </div>

          <div className="mp-dash-panel-icon">
            <Layers size={21} />
          </div>
        </div>

        <div className="mp-dash-action-grid">
          {quickActions.map((action) => {
            const Icon = action.icon;

            return (
              <Link
                to={action.path}
                className="mp-dash-action"
                key={action.title}
              >
                <div className="mp-dash-action-icon">
                  <Icon size={23} />
                </div>

                <div>
                  <h3>{action.title}</h3>
                  <p>{action.description}</p>
                </div>

                <ArrowUpRight
                  className="mp-dash-action-arrow"
                  size={18}
                />
              </Link>
            );
          })}
        </div>
      </motion.section>

      {/* ========================================
          Recent Exhibits
      ======================================== */}

      <motion.section
        className="mp-dash-panel"
        variants={itemVariants}
      >
        <div className="mp-dash-panel-header">
          <div>
            <h2>Recently Added Exhibits</h2>
            <p>Latest entries in your collection</p>
          </div>

          <Link
            to="/admin/exhibits"
            className="mp-dash-text-link"
          >
            View all
            <ArrowRight size={16} />
          </Link>
        </div>

        {(stats.recentExhibits || []).length > 0 ? (
          <div className="mp-dash-table-wrap">
            <table className="mp-dash-table">
              <thead>
                <tr>
                  <th>Exhibit</th>
                  <th>Code</th>
                  <th>Category</th>
                  <th>Collection type</th>
                  <th>Date added</th>
                </tr>
              </thead>

              <tbody>
                {stats.recentExhibits.map((exhibit) => (
                  <tr key={exhibit._id}>
                    <td>
                      <div className="mp-dash-table-exhibit">
                        <div className="mp-dash-exhibit-icon">
                          <Landmark size={21} />
                        </div>

                        <strong>{exhibit.title}</strong>
                      </div>
                    </td>

                    <td>
                      <span className="mp-dash-code">
                        {exhibit.code}
                      </span>
                    </td>

                    <td>
                      {exhibit.category || "Uncategorized"}
                    </td>

                    <td>
                      <span
                        className={
                          exhibit.featured
                            ? "mp-dash-featured"
                            : "mp-dash-standard"
                        }
                      >
                        {exhibit.featured ? "Featured" : "Standard"}
                      </span>
                    </td>

                    <td>{formatDate(exhibit.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState message="No exhibits have been added yet." />
        )}
      </motion.section>

      {/* ========================================
          Recent Visitors and Feedback
      ======================================== */}

      <div className="mp-dash-two-grid">
        {/* Recent Visitors */}

        <motion.section
          className="mp-dash-panel"
          variants={itemVariants}
        >
          <div className="mp-dash-panel-header">
            <div>
              <h2>Recent Visitors</h2>
              <p>Latest registered accounts</p>
            </div>

            <Link
              to="/admin/visitors"
              className="mp-dash-text-link"
            >
              View all
              <ArrowRight size={16} />
            </Link>
          </div>

          {(stats.recentVisitors || []).length > 0 ? (
            <div className="mp-dash-activity-list">
              {stats.recentVisitors.map((visitor) => (
                <div
                  className="mp-dash-activity-item"
                  key={visitor._id}
                >
                  <Avatar name={visitor.name} />

                  <div className="mp-dash-activity-content">
                    <strong>{visitor.name}</strong>
                    <p>Registered visitor</p>
                  </div>

                  <span className="mp-dash-activity-date">
                    {formatDate(visitor.createdAt)}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState message="No registered visitors yet." />
          )}
        </motion.section>

        {/* Recent Feedback */}

        <motion.section
          className="mp-dash-panel"
          variants={itemVariants}
        >
          <div className="mp-dash-panel-header">
            <div>
              <h2>Recent Feedback</h2>
              <p>Latest visitor experiences</p>
            </div>

            <Link
              to="/admin/feedback"
              className="mp-dash-text-link"
            >
              View all
              <ArrowRight size={16} />
            </Link>
          </div>

          {(stats.recentFeedback || []).length > 0 ? (
            <div className="mp-dash-feedback-list">
              {stats.recentFeedback.map((feedback) => (
                <article
                  className="mp-dash-feedback"
                  key={feedback._id}
                >
                  <div className="mp-dash-feedback-header">
                    <Avatar name={feedback.name} />

                    <div>
                      <strong>{feedback.name}</strong>

                      <p>
                        {feedback.exhibit?.title ||
                          "Exhibit unavailable"}
                      </p>
                    </div>

                    <span className="mp-dash-feedback-rating">
                      <Star size={15} fill="#B89B5E" />
                      {feedback.rating}/5
                    </span>
                  </div>

                  <p className="mp-dash-feedback-comment">
                    {feedback.comment}
                  </p>

                  <span className="mp-dash-activity-date">
                    {formatDate(feedback.createdAt)}
                  </span>
                </article>
              ))}
            </div>
          ) : (
            <EmptyState message="No visitor feedback available." />
          )}
        </motion.section>
      </div>

      {/* ========================================
          Dashboard Footer
      ======================================== */}

      <div className="mp-dash-footer">
        <Landmark size={19} />

        <span>
          MusePath Administration · Museum Management
        </span>

        <span>
          <CalendarDays size={15} />
          {formatDate(new Date())}
        </span>
      </div>
    </motion.div>
  );
}
