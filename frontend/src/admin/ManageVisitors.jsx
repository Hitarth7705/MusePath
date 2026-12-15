
import React, {
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  motion,
  AnimatePresence,
  useReducedMotion,
} from "framer-motion";

import {
  Users,
  UserPlus,
  Heart,
  Route,
  Search,
  Download,
  RefreshCw,
  LayoutGrid,
  List,
  Eye,
  X,
  Mail,
  CalendarDays,
  TrendingUp,
  Activity,
  Sparkles,
  AlertTriangle,
  UserRound,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import adminApi from "./adminApi";
import "./ManageVisitors.css";

const PAGE_SIZE = 12;

const COLORS = [
  "#806332",
  "#2563eb",
  "#059669",
  "#db2777",
  "#d97706",
  "#0891b2",
];

// ========================================
// Helper Functions
// ========================================

function formatDate(value) {
  if (!value) return "Not available";

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "Not available"
    : date.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
}

function getInitials(name = "") {
  name = String(name ?? "");
  return (
    name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((word) => word[0].toUpperCase())
      .join("") || "V"
  );
}

function getColor(name = "") {
  name = String(name ?? "");
  const number = [...name].reduce(
    (sum, character) =>
      sum + character.charCodeAt(0),
    0
  );

  return COLORS[number % COLORS.length];
}

function getActivity(visitor) {
  return (
    Number(visitor.totalFavorites || 0) +
    Number(visitor.totalTours || 0)
  );
}

function getEngagement(visitor) {
  const activity = getActivity(visitor);

  if (activity >= 10) {
    return {
      label: "Highly Engaged",
      className: "high",
    };
  }

  if (activity > 0) {
    return {
      label: "Engaged",
      className: "active",
    };
  }

  return {
    label: "No Saved Activity",
    className: "new",
  };
}

// ========================================
// Avatar Component
// ========================================

function Avatar({ visitor, large = false }) {
  const color = getColor(visitor.name);

  return (
    <div
      className={`mv-avatar ${
        large ? "mv-avatar-large" : ""
      }`}
      style={{
        color,
        backgroundColor: `${color}15`,
      }}
    >
      {getInitials(visitor.name)}
    </div>
  );
}

// ========================================
// Main Component
// ========================================

export default function ManageVisitors() {
  const [visitors, setVisitors] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [sort, setSort] = useState("newest");

  const [view, setView] = useState("table");
  const [page, setPage] = useState(1);

  const [selectedVisitor, setSelectedVisitor] =
    useState(null);

  const [reloadKey, setReloadKey] = useState(0);

  const reduceMotion = useReducedMotion();

  // ========================================
  // Fetch Visitors
  // ========================================

  useEffect(() => {
    const controller = new AbortController();

    async function fetchVisitors() {
      setLoading(true);
      setError("");

      try {
        const response = await adminApi.get(
          "/visitors",
          {
            signal: controller.signal,
          }
        );

        if (controller.signal.aborted) return;

        if (!Array.isArray(response.data)) {
          throw new Error(
            "Unexpected visitor response"
          );
        }

        setVisitors(response.data);
      } catch (err) {
        if (controller.signal.aborted) return;

        setError(
          err.response?.data?.message ||
            "Unable to load registered visitors."
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    fetchVisitors();

    return () => controller.abort();
  }, [reloadKey]);

  // ========================================
  // Visitor Statistics
  // ========================================

  const analytics = useMemo(() => {
    const now = new Date();

    const cutoff = new Date(
      now.getTime() -
        30 * 24 * 60 * 60 * 1000
    );

    const totalVisitors = visitors.length;

    const recentVisitors = visitors.filter(
      (visitor) => {
        const date = new Date(visitor.createdAt);

        return date >= cutoff && date <= now;
      }
    ).length;

    const totalFavorites = visitors.reduce(
      (sum, visitor) =>
        sum + Number(visitor.totalFavorites || 0),
      0
    );

    const totalTours = visitors.reduce(
      (sum, visitor) =>
        sum + Number(visitor.totalTours || 0),
      0
    );

    const engaged = visitors.filter(
      (visitor) => getActivity(visitor) > 0
    ).length;

    const highlyEngaged = visitors.filter(
      (visitor) => getActivity(visitor) >= 10
    ).length;

    const noActivity = totalVisitors - engaged;

    const engagementRate = totalVisitors
      ? Math.round(
          (engaged / totalVisitors) * 100
        )
      : 0;

    return {
      totalVisitors,
      recentVisitors,
      totalFavorites,
      totalTours,
      engaged,
      highlyEngaged,
      noActivity,
      engagementRate,
    };
  }, [visitors]);

  const stats = [
    {
      label: "Total Visitors",
      value: analytics.totalVisitors,
      icon: Users,
      color: "#806332",
      description: "Registered museum visitors",
    },
    {
      label: "New Visitors",
      value: analytics.recentVisitors,
      icon: UserPlus,
      color: "#2563eb",
      description: "Registered in last 30 days",
    },
    {
      label: "Saved Favorites",
      value: analytics.totalFavorites,
      icon: Heart,
      color: "#db2777",
      description: "Total saved exhibit selections",
    },
    {
      label: "Saved Tours",
      value: analytics.totalTours,
      icon: Route,
      color: "#059669",
      description: "Personalized museum journeys",
    },
  ];

  // ========================================
  // Monthly Registration Chart
  // ========================================

  const monthlyData = useMemo(() => {
    const now = new Date();

    return Array.from(
      { length: 6 },
      (_, index) => {
        const date = new Date(
          now.getFullYear(),
          now.getMonth() - 5 + index,
          1
        );

        const count = visitors.filter(
          (visitor) => {
            const joined = new Date(
              visitor.createdAt
            );

            return (
              joined.getMonth() ===
                date.getMonth() &&
              joined.getFullYear() ===
                date.getFullYear()
            );
          }
        ).length;

        return {
          key: `${date.getFullYear()}-${date.getMonth()}`,
          month: date.toLocaleDateString(
            "en-IN",
            { month: "short" }
          ),
          count,
        };
      }
    );
  }, [visitors]);

  const maximumMonthly = Math.max(
    1,
    ...monthlyData.map((item) => item.count)
  );

  // ========================================
  // Search, Filter and Sort
  // ========================================

  const filteredVisitors = useMemo(() => {
    const query = search.trim().toLowerCase();

    return visitors
      .filter((visitor) => {
        const matchesSearch = [
          visitor.name,
          visitor.email,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase()
          .includes(query);

        const activity = getActivity(visitor);

        const matchesFilter =
          filter === "all" ||
          (filter === "engaged" &&
            activity > 0) ||
          (filter === "high" &&
            activity >= 10) ||
          (filter === "inactive" &&
            activity === 0) ||
          (filter === "favorites" &&
            visitor.totalFavorites > 0) ||
          (filter === "tours" &&
            visitor.totalTours > 0);

        return matchesSearch && matchesFilter;
      })
      .sort((a, b) => {
        switch (sort) {
          case "name":
            return (a.name || "").localeCompare(
              b.name || ""
            );

          case "favorites":
            return (
              (b.totalFavorites || 0) -
              (a.totalFavorites || 0)
            );

          case "tours":
            return (
              (b.totalTours || 0) -
              (a.totalTours || 0)
            );

          case "engagement":
            return getActivity(b) - getActivity(a);

          case "oldest":
            return (
              new Date(a.createdAt || 0) -
              new Date(b.createdAt || 0)
            );

          default:
            return (
              new Date(b.createdAt || 0) -
              new Date(a.createdAt || 0)
            );
        }
      });
  }, [visitors, search, filter, sort]);

  // ========================================
  // Pagination
  // ========================================

  const totalPages = Math.max(
    1,
    Math.ceil(
      filteredVisitors.length / PAGE_SIZE
    )
  );

  const currentPage = Math.min(page, totalPages);

  const visibleVisitors = filteredVisitors.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  useEffect(() => {
    setPage(1);
  }, [search, filter, sort]);

  function resetFilters() {
    setSearch("");
    setFilter("all");
    setSort("newest");
    setPage(1);
  }

  // ========================================
  // CSV Export
  // ========================================

  function exportCSV() {
    if (!filteredVisitors.length) return;

    // Escape CSV values and prevent spreadsheet
    // formula injection from user-entered data.

    function escapeCSV(value) {
      let text = String(value ?? "");

      if (/^\s*[=+\-@]/.test(text)) {
        text = "'" + text;
      }

      return `"${text.replace(/"/g, '""')}"`;
    }

    const rows = [
      [
        "Visitor Name",
        "Email",
        "Role",
        "Favorites",
        "Tours",
        "Registration Date",
        "Engagement",
      ],

      ...filteredVisitors.map((visitor) => [
        visitor.name,
        visitor.email,
        visitor.role,
        visitor.totalFavorites || 0,
        visitor.totalTours || 0,
        formatDate(visitor.createdAt),
        getEngagement(visitor).label,
      ]),
    ];

    const csv = rows
      .map((row) =>
        row.map(escapeCSV).join(",")
      )
      .join("\r\n");

    const blob = new Blob(
      ["\uFEFF", csv],
      {
        type: "text/csv;charset=utf-8;",
      }
    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;

    link.download =
      `MusePath_Visitors_${
        new Date().toISOString().slice(0, 10)
      }.csv`;

    document.body.appendChild(link);

    link.click();

    link.remove();

    setTimeout(
      () => URL.revokeObjectURL(url),
      1000
    );
  }

  // ========================================
  // Profile Modal Keyboard Handling
  // ========================================

  useEffect(() => {
    if (!selectedVisitor) return;

    const previousOverflow =
      document.body.style.overflow;

    document.body.style.overflow = "hidden";

    function handleEscape(event) {
      if (event.key === "Escape") {
        setSelectedVisitor(null);
      }
    }

    document.addEventListener(
      "keydown",
      handleEscape
    );

    return () => {
      document.body.style.overflow =
        previousOverflow;

      document.removeEventListener(
        "keydown",
        handleEscape
      );
    };
  }, [selectedVisitor]);

  // ========================================
  // Page Interface
  // ========================================

  return (
    <motion.div
      className="mv-page"
      initial={
        reduceMotion
          ? false
          : { opacity: 0, y: 15 }
      }
      animate={{ opacity: 1, y: 0 }}
    >
      {/* Page Heading */}

      <header className="mv-heading">
        <div>
          <span className="mv-eyebrow">
            <Users size={15} />
            VISITOR MANAGEMENT
          </span>

          <h1>Registered Visitors</h1>

          <p>
            Explore your museum community and
            understand visitor engagement.
          </p>
        </div>

        <div className="mv-heading-actions">
          <button
            className="mv-secondary"
            disabled={loading}
            onClick={() =>
              setReloadKey((value) => value + 1)
            }
          >
            <RefreshCw
              size={17}
              className={
                loading ? "mv-spin" : ""
              }
            />

            Refresh
          </button>

          <button
            className="mv-primary"
            disabled={
              loading ||
              Boolean(error) ||
              !filteredVisitors.length
            }
            onClick={exportCSV}
          >
            <Download size={17} />
            Export CSV
          </button>
        </div>
      </header>

      {/* Hero Banner */}

      <section className="mv-banner">
        <div>
          <span>
            <Sparkles size={15} />
            MUSEUM COMMUNITY
          </span>

          <h2>
            Every visitor has a story.
          </h2>

          <p>
            Discover how visitors connect with
            history, art and culture through
            personalized museum experiences.
          </p>
        </div>

        <motion.div
          className="mv-banner-art"
          animate={
            reduceMotion
              ? {}
              : {
                  y: [0, -8, 0],
                  rotate: [0, 4, -4, 0],
                }
          }
          transition={{
            duration: 5,
            repeat: reduceMotion ? 0 : Infinity,
          }}
        >
          <Users size={100} strokeWidth={1} />
        </motion.div>
      </section>

      {/* Statistics */}

      <section className="mv-stat-grid">
        {stats.map((stat, index) => {
          const Icon = stat.icon;

          return (
            <motion.article
              className="mv-stat"
              key={stat.label}
              initial={
                reduceMotion
                  ? false
                  : { opacity: 0, y: 20 }
              }
              animate={{
                opacity: 1,
                y: 0,
              }}
              transition={{
                delay: reduceMotion
                  ? 0
                  : index * 0.08,
              }}
              whileHover={
                reduceMotion
                  ? {}
                  : { y: -5 }
              }
            >
              <div
                className="mv-stat-icon"
                style={{
                  color: stat.color,
                  backgroundColor:
                    `${stat.color}12`,
                }}
              >
                <Icon size={24} />
              </div>

              <p>{stat.label}</p>

              <h2>
                {loading || error
                  ? "—"
                  : stat.value.toLocaleString()}
              </h2>

              <small>{stat.description}</small>
            </motion.article>
          );
        })}
      </section>

      {/* Analytics */}

      {!loading && !error && (
        <section className="mv-analytics">
          {/* Registration Chart */}

          <article className="mv-chart-panel">
            <div className="mv-panel-heading">
              <div>
                <h2>Registration Trends</h2>

                <p>
                  Visitor registrations over
                  the last six calendar months.
                </p>
              </div>

              <div className="mv-chart-icon">
                <TrendingUp size={22} />
              </div>
            </div>

            <div className="mv-bar-chart">
              {monthlyData.map((item, index) => (
                <div
                  className="mv-bar-column"
                  key={item.key}
                >
                  <div className="mv-bar-track">
                    <motion.div
                      className={`mv-bar ${
                        index === 5
                          ? "current"
                          : ""
                      }`}
                      initial={{
                        height: reduceMotion
                          ? `${
                              item.count /
                              maximumMonthly *
                              100
                            }%`
                          : 0,
                      }}
                      animate={{
                        height: `${
                          item.count /
                          maximumMonthly *
                          100
                        }%`,
                      }}
                      transition={{
                        duration: reduceMotion
                          ? 0
                          : 0.7,
                        delay: reduceMotion
                          ? 0
                          : index * 0.08,
                      }}
                      title={
                        `${item.month}: ` +
                        `${item.count} registrations`
                      }
                    >
                      <span>{item.count}</span>
                    </motion.div>
                  </div>

                  <small>{item.month}</small>
                </div>
              ))}
            </div>

            <div className="mv-chart-footer">
              <span>
                <span className="mv-dot purple" />
                Monthly registrations
              </span>

              <span>
                Total:{" "}
                {monthlyData.reduce(
                  (sum, item) =>
                    sum + item.count,
                  0
                )}
              </span>
            </div>
          </article>

          {/* Engagement Chart */}

          <article className="mv-chart-panel">
            <div className="mv-panel-heading">
              <div>
                <h2>Visitor Engagement</h2>

                <p>
                  Based on saved favorites
                  and tours.
                </p>
              </div>

              <div className="mv-chart-icon">
                <Activity size={22} />
              </div>
            </div>

            <div className="mv-engagement">
              <div className="mv-donut">
                <svg viewBox="0 0 140 140">
                  <circle
                    cx="70"
                    cy="70"
                    r="57"
                    fill="none"
                    stroke="#E5DED0"
                    strokeWidth="14"
                  />

                  <motion.circle
                    cx="70"
                    cy="70"
                    r="57"
                    fill="none"
                    stroke="#B89B5E"
                    strokeWidth="14"
                    strokeLinecap="round"
                    pathLength={1}
                    strokeDasharray="1 1"
                    initial={{
                      strokeDashoffset:
                        reduceMotion
                          ? 1 -
                            analytics.engagementRate /
                              100
                          : 1,
                    }}
                    animate={{
                      strokeDashoffset:
                        1 -
                        analytics.engagementRate /
                          100,
                    }}
                    transition={{
                      duration: reduceMotion
                        ? 0
                        : 1,
                    }}
                    transform="rotate(-90 70 70)"
                  />
                </svg>

                <div className="mv-donut-label">
                  <strong>
                    {analytics.engagementRate}%
                  </strong>

                  <small>Engaged visitors</small>
                </div>
              </div>

              <div className="mv-legend">
                <div>
                  <span>
                    <i className="mv-dot purple" />
                    Highly engaged
                  </span>

                  <strong>
                    {analytics.highlyEngaged}
                  </strong>
                </div>

                <div>
                  <span>
                    <i className="mv-dot green" />
                    Other engaged
                  </span>

                  <strong>
                    {analytics.engaged -
                      analytics.highlyEngaged}
                  </strong>
                </div>

                <div>
                  <span>
                    <i className="mv-dot gray" />
                    No saved activity
                  </span>

                  <strong>
                    {analytics.noActivity}
                  </strong>
                </div>
              </div>
            </div>

            <p className="mv-chart-note">
              Engagement indicates saved content,
              not live online activity.
            </p>
          </article>
        </section>
      )}

      {/* Visitor Directory */}

      <section className="mv-panel">
        <div className="mv-panel-heading">
          <div>
            <h2>Visitor Directory</h2>

            <p>
              Browse registered visitor accounts
              and their saved museum experiences.
            </p>
          </div>

          <span className="mv-count">
            {filteredVisitors.length} visitors
          </span>
        </div>

        {/* Search and Filters */}

        <div className="mv-toolbar">
          <div className="mv-search">
            <Search size={18} />

            <input
              aria-label="Search visitors"
              placeholder="Search name or email..."
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
            />

            {search && (
              <button
                aria-label="Clear search"
                onClick={() => setSearch("")}
              >
                <X size={16} />
              </button>
            )}
          </div>

          <select
            aria-label="Filter visitors"
            value={filter}
            onChange={(event) =>
              setFilter(event.target.value)
            }
          >
            <option value="all">
              All visitors
            </option>

            <option value="engaged">
              Engaged visitors
            </option>

            <option value="high">
              Highly engaged
            </option>

            <option value="inactive">
              No saved activity
            </option>

            <option value="favorites">
              Has favorites
            </option>

            <option value="tours">
              Has tours
            </option>
          </select>

          <select
            aria-label="Sort visitors"
            value={sort}
            onChange={(event) =>
              setSort(event.target.value)
            }
          >
            <option value="newest">
              Newest first
            </option>

            <option value="oldest">
              Oldest first
            </option>

            <option value="name">
              Name A–Z
            </option>

            <option value="favorites">
              Most favorites
            </option>

            <option value="tours">
              Most tours
            </option>

            <option value="engagement">
              Most engaged
            </option>
          </select>

          <div className="mv-view-switch">
            <button
              className={
                view === "table" ? "selected" : ""
              }
              aria-label="Table view"
              aria-pressed={view === "table"}
              onClick={() => setView("table")}
            >
              <List size={18} />
            </button>

            <button
              className={
                view === "grid" ? "selected" : ""
              }
              aria-label="Grid view"
              aria-pressed={view === "grid"}
              onClick={() => setView("grid")}
            >
              <LayoutGrid size={18} />
            </button>
          </div>

          <button
            className="mv-secondary"
            onClick={resetFilters}
          >
            Reset
          </button>
        </div>

        {/* Loading State */}

        {loading ? (
          <div className="mv-loading">
            {[1, 2, 3, 4, 5].map((item) => (
              <div
                key={item}
                className="mv-skeleton"
              />
            ))}

            <p>Loading registered visitors...</p>
          </div>
        ) : error ? (
          <div className="mv-empty" role="alert">
            <AlertTriangle size={48} />

            <h3>Unable to load visitors</h3>

            <p>{error}</p>

            <button
              className="mv-primary"
              onClick={() =>
                setReloadKey(
                  (value) => value + 1
                )
              }
            >
              Try Again
            </button>
          </div>
        ) : !filteredVisitors.length ? (
          <div className="mv-empty">
            <Users size={55} strokeWidth={1} />

            <h3>No visitors found</h3>

            <p>
              {visitors.length
                ? "Try changing your search or filters."
                : "Registered visitors will appear here."}
            </p>

            {visitors.length > 0 && (
              <button
                className="mv-primary"
                onClick={resetFilters}
              >
                Clear Filters
              </button>
            )}
          </div>
        ) : view === "table" ? (
          /* Table View */

          <div className="mv-table-wrapper">
            <table className="mv-table">
              <thead>
                <tr>
                  <th>Visitor</th>
                  <th>Joined</th>
                  <th>Favorites</th>
                  <th>Tours</th>
                  <th>Engagement</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {visibleVisitors.map(
                  (visitor, index) => {
                    const engagement =
                      getEngagement(visitor);

                    return (
                      <motion.tr
                        key={visitor._id}
                        initial={
                          reduceMotion
                            ? false
                            : { opacity: 0 }
                        }
                        animate={{ opacity: 1 }}
                        transition={{
                          delay: reduceMotion
                            ? 0
                            : index * 0.035,
                        }}
                      >
                        <td>
                          <div className="mv-person">
                            <Avatar visitor={visitor} />

                            <div>
                              <strong>
                                {visitor.name}
                              </strong>

                              <small>
                                {visitor.email}
                              </small>
                            </div>
                          </div>
                        </td>

                        <td>
                          {formatDate(
                            visitor.createdAt
                          )}
                        </td>

                        <td>
                          <span className="mv-favorites">
                            <Heart size={15} />
                            {visitor.totalFavorites || 0}
                          </span>
                        </td>

                        <td>
                          <span className="mv-tours">
                            <Route size={15} />
                            {visitor.totalTours || 0}
                          </span>
                        </td>

                        <td>
                          <span
                            className={`mv-status ${
                              engagement.className
                            }`}
                          >
                            {engagement.label}
                          </span>
                        </td>

                        <td>
                          <button
                            className="mv-view-button"
                            aria-label={
                              `View ${visitor.name}`
                            }
                            title="View visitor"
                            onClick={() =>
                              setSelectedVisitor(visitor)
                            }
                          >
                            <Eye size={18} />
                          </button>
                        </td>
                      </motion.tr>
                    );
                  }
                )}
              </tbody>
            </table>
          </div>
        ) : (
          /* Grid View */

          <div className="mv-visitor-grid">
            {visibleVisitors.map(
              (visitor, index) => {
                const engagement =
                  getEngagement(visitor);

                return (
                  <motion.article
                    key={visitor._id}
                    className="mv-visitor-card"
                    initial={
                      reduceMotion
                        ? false
                        : { opacity: 0, y: 15 }
                    }
                    animate={{
                      opacity: 1,
                      y: 0,
                    }}
                    transition={{
                      delay: reduceMotion
                        ? 0
                        : index * 0.05,
                    }}
                    whileHover={
                      reduceMotion
                        ? {}
                        : { y: -4 }
                    }
                  >
                    <Avatar
                      visitor={visitor}
                      large
                    />

                    <h3>{visitor.name}</h3>

                    <p>{visitor.email}</p>

                    <span
                      className={`mv-status ${
                        engagement.className
                      }`}
                    >
                      {engagement.label}
                    </span>

                    <div className="mv-card-stats">
                      <div>
                        <Heart size={19} />

                        <strong>
                          {visitor.totalFavorites || 0}
                        </strong>

                        <small>Favorites</small>
                      </div>

                      <div>
                        <Route size={19} />

                        <strong>
                          {visitor.totalTours || 0}
                        </strong>

                        <small>Tours</small>
                      </div>
                    </div>

                    <div className="mv-card-date">
                      <CalendarDays size={14} />

                      Joined{" "}
                      {formatDate(visitor.createdAt)}
                    </div>

                    <button
                      className="mv-secondary"
                      onClick={() =>
                        setSelectedVisitor(visitor)
                      }
                    >
                      <Eye size={16} />
                      View Profile
                    </button>
                  </motion.article>
                );
              }
            )}
          </div>
        )}

        {/* Pagination */}

        {!loading &&
          !error &&
          filteredVisitors.length > 0 && (
            <div className="mv-pagination">
              <span>
                Showing{" "}
                {(currentPage - 1) * PAGE_SIZE + 1}
                {"–"}
                {Math.min(
                  currentPage * PAGE_SIZE,
                  filteredVisitors.length
                )}
                {" of "}
                {filteredVisitors.length} visitors
              </span>

              <div>
                <button
                  aria-label="Previous page"
                  disabled={currentPage === 1}
                  onClick={() =>
                    setPage(currentPage - 1)
                  }
                >
                  <ChevronLeft size={18} />
                </button>

                <strong>
                  {currentPage} / {totalPages}
                </strong>

                <button
                  aria-label="Next page"
                  disabled={
                    currentPage === totalPages
                  }
                  onClick={() =>
                    setPage(currentPage + 1)
                  }
                >
                  <ChevronRight size={18} />
                </button>
              </div>
            </div>
          )}
      </section>

      {/* Visitor Insights */}

      {!loading && !error && (
        <section className="mv-insights">
          <div className="mv-insight-icon">
            <TrendingUp size={28} />
          </div>

          <div>
            <h3>Community Insights</h3>

            <p>
              {analytics.totalVisitors
                ? `${analytics.engaged} of ${
                    analytics.totalVisitors
                  } registered visitors have saved at least one favorite exhibit or museum tour. Encourage exploration through curated exhibits and engaging museum experiences.`
                : "Visitor engagement insights will become available as people register and save museum content."}
            </p>
          </div>
        </section>
      )}

      {/* Visitor Profile Modal */}

      <AnimatePresence>
        {selectedVisitor && (
          <motion.div
            className="mv-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onMouseDown={(event) => {
              if (
                event.target ===
                event.currentTarget
              ) {
                setSelectedVisitor(null);
              }
            }}
          >
            <motion.div
              className="mv-modal"
              role="dialog"
              aria-modal="true"
              aria-label="Visitor profile"
              initial={
                reduceMotion
                  ? false
                  : { scale: 0.95, y: 20 }
              }
              animate={{
                scale: 1,
                y: 0,
              }}
              exit={{
                scale: 0.95,
                opacity: 0,
              }}
            >
              <div className="mv-modal-header">
                <h2>Visitor Profile</h2>

                <button
                  autoFocus
                  aria-label="Close profile"
                  onClick={() =>
                    setSelectedVisitor(null)
                  }
                >
                  <X size={22} />
                </button>
              </div>

              <div className="mv-modal-content">
                <div className="mv-profile-hero">
                  <Avatar
                    visitor={selectedVisitor}
                    large
                  />

                  <h2>{selectedVisitor.name}</h2>

                  <span
                    className={`mv-status ${
                      getEngagement(selectedVisitor)
                        .className
                    }`}
                  >
                    {
                      getEngagement(selectedVisitor)
                        .label
                    }
                  </span>
                </div>

                <div className="mv-profile-info">
                  <div>
                    <Mail size={19} />

                    <section>
                      <small>Email Address</small>

                      <strong>
                        {selectedVisitor.email}
                      </strong>
                    </section>
                  </div>

                  <div>
                    <CalendarDays size={19} />

                    <section>
                      <small>Registration Date</small>

                      <strong>
                        {formatDate(
                          selectedVisitor.createdAt
                        )}
                      </strong>
                    </section>
                  </div>

                  <div>
                    <UserRound size={19} />

                    <section>
                      <small>Account Role</small>

                      <strong>
                        {selectedVisitor.role ||
                          "visitor"}
                      </strong>
                    </section>
                  </div>
                </div>

                <h3>Museum Activity</h3>

                <div className="mv-profile-stats">
                  <div>
                    <Heart size={24} />

                    <strong>
                      {selectedVisitor.totalFavorites ||
                        0}
                    </strong>

                    <small>Saved Favorites</small>
                  </div>

                  <div>
                    <Route size={24} />

                    <strong>
                      {selectedVisitor.totalTours || 0}
                    </strong>

                    <small>Saved Tours</small>
                  </div>
                </div>

                <div className="mv-profile-note">
                  <Activity size={20} />

                  <p>
                    {getActivity(selectedVisitor) > 0
                      ? "This visitor has saved museum content and personalized their exploration experience."
                      : "This visitor has not saved any favorite exhibits or tours yet."}
                  </p>
                </div>
              </div>

              <div className="mv-modal-footer">
                <button
                  className="mv-primary"
                  onClick={() =>
                    setSelectedVisitor(null)
                  }
                >
                  Close Profile
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
