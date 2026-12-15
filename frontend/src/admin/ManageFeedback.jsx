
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
  MessageSquare,
  MessageSquareHeart,
  Star,
  Heart,
  Search,
  Download,
  RefreshCw,
  Trash2,
  CalendarDays,
  Landmark,
  TrendingUp,
  ThumbsUp,
  ThumbsDown,
  AlertTriangle,
  Sparkles,
  X,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Mail,
  CheckCircle,
} from "lucide-react";

import adminApi from "./adminApi";
import "./ManageFeedback.css";

const PAGE_SIZE = 9;

// ========================================
// Helper Functions
// ========================================

function getComment(review) {
  return review.comment || review.message || "";
}

function getName(review) {
  return (
    review.name ||
    review.user?.name ||
    "Museum Visitor"
  );
}

function getExhibit(review) {
  return (
    review.exhibit?.title ||
    "Unknown Exhibit"
  );
}

function formatDate(value) {
  if (!value) return "Date unavailable";

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "Date unavailable"
    : date.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
}

function getSentiment(rating) {
  if (rating >= 4) {
    return {
      label: "Positive",
      className: "positive",
    };
  }

  if (Number(rating) === 3) {
    return {
      label: "Neutral",
      className: "neutral",
    };
  }

  return {
    label: "Negative",
    className: "negative",
  };
}

// ========================================
// Star Rating Component
// ========================================

function Stars({ rating, size = 16 }) {
  return (
    <div
      className="mf-stars"
      role="img"
      aria-label={`${rating} out of 5 stars`}
    >
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          style={{ "--mf-star-index": star - 1 }}
          aria-hidden="true"
          size={size}
          fill={
            star <= rating
              ? "#B89B5E"
              : "none"
          }
          color={
            star <= rating
              ? "#B89B5E"
              : "#d1d5db"
          }
        />
      ))}
    </div>
  );
}

// ========================================
// Main Component
// ========================================

export default function ManageFeedback() {
  const [feedback, setFeedback] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [search, setSearch] = useState("");
  const [ratingFilter, setRatingFilter] =
    useState("all");

  const [sentimentFilter, setSentimentFilter] =
    useState("all");

  const [exhibitFilter, setExhibitFilter] =
    useState("all");

  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);

  const [expanded, setExpanded] = useState({});

  const [deleteTarget, setDeleteTarget] =
    useState(null);

  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  const [reloadKey, setReloadKey] = useState(0);

  const reduceMotion = useReducedMotion();

  // ========================================
  // Fetch Feedback
  // ========================================

  useEffect(() => {
    const controller = new AbortController();

    async function loadFeedback() {
      setLoading(true);
      setError("");

      try {
        const response = await adminApi.get(
          "/feedback",
          {
            signal: controller.signal,
          }
        );

        if (controller.signal.aborted) return;

        if (!Array.isArray(response.data)) {
          throw new Error(
            "Unexpected feedback response"
          );
        }

        setFeedback(response.data);
      } catch (err) {
        if (controller.signal.aborted) return;

        setError(
          err.response?.data?.message ||
            "Unable to load visitor feedback."
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadFeedback();

    return () => controller.abort();
  }, [reloadKey]);

  // ========================================
  // Notification
  // ========================================

  useEffect(() => {
    if (!notice) return;

    const timer = setTimeout(
      () => setNotice(""),
      4000
    );

    return () => clearTimeout(timer);
  }, [notice]);

  // ========================================
  // Feedback Analytics
  // ========================================

  const analytics = useMemo(() => {
    const total = feedback.length;

    const sum = feedback.reduce(
      (result, review) =>
        result + Number(review.rating || 0),
      0
    );

    const average = total
      ? (sum / total).toFixed(1)
      : "0.0";

    const positive = feedback.filter(
      (review) => review.rating >= 4
    ).length;

    const neutral = feedback.filter(
      (review) => Number(review.rating) === 3
    ).length;

    const negative = feedback.filter(
      (review) => review.rating <= 2
    ).length;

    const satisfaction = total
      ? Math.round((positive / total) * 100)
      : 0;

    const distribution = [5, 4, 3, 2, 1].map(
      (rating) => {
        const count = feedback.filter(
          (review) =>
            Number(review.rating) === rating
        ).length;

        return {
          rating,
          count,
          percentage: total
            ? (count / total) * 100
            : 0,
        };
      }
    );

    return {
      total,
      average,
      positive,
      neutral,
      negative,
      satisfaction,
      distribution,
    };
  }, [feedback]);

  const stats = [
    {
      label: "Total Reviews",
      value: analytics.total,
      icon: MessageSquare,
      color: "#806332",
      description: "All visitor feedback",
    },
    {
      label: "Average Rating",
      value: `${analytics.average}/5`,
      icon: Star,
      color: "#806332",
      description: "Overall museum rating",
    },
    {
      label: "Satisfaction",
      value: `${analytics.satisfaction}%`,
      icon: Heart,
      color: "#059669",
      description: "Four and five-star reviews",
    },
    {
      label: "Low Ratings",
      value: analytics.negative,
      icon: ThumbsDown,
      color: "#dc2626",
      description: "One and two-star reviews",
    },
  ];

  // ========================================
  // Exhibit-wise Analytics
  // ========================================

  const exhibitAnalytics = useMemo(() => {
    const groups = new Map();

    feedback.forEach((review) => {
      const id =
        review.exhibit?._id || "unknown";

      if (!groups.has(id)) {
        groups.set(id, {
          id,
          title: getExhibit(review),
          code: review.exhibit?.code || "",
          count: 0,
          totalRating: 0,
        });
      }

      const item = groups.get(id);

      item.count += 1;
      item.totalRating += Number(
        review.rating || 0
      );
    });

    return Array.from(groups.values())
      .map((item) => ({
        ...item,
        average: (
          item.totalRating / item.count
        ).toFixed(1),
      }))
      .sort(
        (a, b) =>
          b.count - a.count ||
          Number(b.average) - Number(a.average)
      );
  }, [feedback]);

  // ========================================
  // Search, Filter and Sort
  // ========================================

  const filteredFeedback = useMemo(() => {
    const query = search.trim().toLowerCase();

    return feedback
      .filter((review) => {
        const rating = Number(review.rating);

        const text = [
          getName(review),
          getComment(review),
          getExhibit(review),
          review.exhibit?.code,
          review.user?.email,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();

        const matchesSearch =
          text.includes(query);

        const matchesRating =
          ratingFilter === "all" ||
          rating === Number(ratingFilter);

        const matchesSentiment =
          sentimentFilter === "all" ||
          getSentiment(rating).className ===
            sentimentFilter;

        const matchesExhibit =
          exhibitFilter === "all" ||
          (review.exhibit?._id || "unknown") ===
            exhibitFilter;

        return (
          matchesSearch &&
          matchesRating &&
          matchesSentiment &&
          matchesExhibit
        );
      })
      .sort((a, b) => {
        switch (sort) {
          case "highest":
            return b.rating - a.rating;

          case "lowest":
            return a.rating - b.rating;

          case "name":
            return getName(a).localeCompare(
              getName(b)
            );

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
  }, [
    feedback,
    search,
    ratingFilter,
    sentimentFilter,
    exhibitFilter,
    sort,
  ]);

  // ========================================
  // Pagination
  // ========================================

  const totalPages = Math.max(
    1,
    Math.ceil(
      filteredFeedback.length / PAGE_SIZE
    )
  );

  const currentPage = Math.min(page, totalPages);

  const visibleFeedback = filteredFeedback.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  useEffect(() => {
    setPage(1);
  }, [
    search,
    ratingFilter,
    sentimentFilter,
    exhibitFilter,
    sort,
  ]);

  function resetFilters() {
    setSearch("");
    setRatingFilter("all");
    setSentimentFilter("all");
    setExhibitFilter("all");
    setSort("newest");
    setPage(1);
  }

  // ========================================
  // Delete Feedback
  // ========================================

  async function deleteFeedback() {
    if (!deleteTarget || deleting) return;

    setDeleting(true);
    setDeleteError("");

    try {
      await adminApi.delete(
        `/feedback/${deleteTarget._id}`
      );

      setFeedback((previous) =>
        previous.filter(
          (review) =>
            review._id !== deleteTarget._id
        )
      );

      setDeleteTarget(null);

      setNotice(
        "Feedback deleted successfully."
      );
    } catch (err) {
      setDeleteError(
        err.response?.data?.message ||
          "Unable to delete feedback."
      );
    } finally {
      setDeleting(false);
    }
  }

  // ========================================
  // CSV Export
  // ========================================

  function exportCSV() {
    if (!filteredFeedback.length) return;

    function escapeCSV(value) {
      let text = String(value ?? "");

      // Prevent spreadsheet formula injection.
      if (/^\s*[=+\-@]/.test(text)) {
        text = "'" + text;
      }

      return `"${text.replace(/"/g, '""')}"`;
    }

    const rows = [
      [
        "Visitor",
        "Exhibit",
        "Exhibit Code",
        "Rating",
        "Sentiment",
        "Feedback",
        "Submitted On",
      ],

      ...filteredFeedback.map((review) => [
        getName(review),
        getExhibit(review),
        review.exhibit?.code || "",
        review.rating,
        getSentiment(
          Number(review.rating)
        ).label,
        getComment(review),
        formatDate(review.createdAt),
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
      `MusePath_Feedback_${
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
  // Modal Keyboard Handling
  // ========================================

  useEffect(() => {
    if (!deleteTarget) return;

    const previousOverflow =
      document.body.style.overflow;

    document.body.style.overflow = "hidden";

    function handleEscape(event) {
      if (
        event.key === "Escape" &&
        !deleting
      ) {
        setDeleteTarget(null);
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
  }, [deleteTarget, deleting]);

  // ========================================
  // Page Interface
  // ========================================

  return (
    <motion.div
      className="mf-page"
      initial={
        reduceMotion
          ? false
          : { opacity: 0, y: 15 }
      }
      animate={{ opacity: 1, y: 0 }}
    >
      {/* Page Header */}

      <header className="mf-heading">
        <div>
          <span className="mf-eyebrow">
            <MessageSquareHeart size={15} />
            VISITOR EXPERIENCE
          </span>

          <h1>Feedback Management</h1>

          <p>
            Monitor visitor satisfaction and
            discover opportunities to improve
            museum experiences.
          </p>
        </div>

        <div className="mf-actions">
          <button
            className="mf-secondary"
            disabled={loading || deleting}
            onClick={() =>
              setReloadKey((value) => value + 1)
            }
          >
            <RefreshCw
              size={17}
              className={
                loading ? "mf-spin" : ""
              }
            />

            Refresh
          </button>

          <button
            className="mf-primary"
            disabled={
              loading ||
              Boolean(error) ||
              !filteredFeedback.length
            }
            onClick={exportCSV}
          >
            <Download size={17} />
            Export Report
          </button>
        </div>
      </header>

      {/* Notification */}

      <AnimatePresence>
        {notice && (
          <motion.div
            className="mf-notice"
            role="status"
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
          >
            <CheckCircle size={19} />

            {notice}

            <button
              aria-label="Dismiss notification"
              onClick={() => setNotice("")}
            >
              <X size={17} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Hero Banner */}

      <section className="mf-banner">
        <div>
          <span>
            <Sparkles size={15} />
            EVERY VOICE MATTERS
          </span>

          <h2>Listen. Learn. Improve.</h2>

          <p>
            Visitor feedback helps MusePath
            create more meaningful, accessible
            and memorable museum experiences.
          </p>
        </div>

        <motion.div
          className="mf-banner-art"
          aria-hidden="true"
          animate={
            reduceMotion
              ? {}
              : {
                  y: [0, -10, 0],
                  rotate: [0, 5, -5, 0],
                }
          }
          transition={{
            duration: 5,
            repeat: Infinity,
          }}
        >
          <MessageSquareHeart
            size={95}
            strokeWidth={1}
          />
        </motion.div>
      </section>

      {/* Statistics */}

      <section className="mf-stat-grid">
        {stats.map((stat, index) => {
          const Icon = stat.icon;

          return (
            <motion.article
              className="mf-stat"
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
                className="mf-stat-icon"
                style={{
                  color: stat.color,
                  backgroundColor:
                    `${stat.color}15`,
                }}
              >
                <Icon size={24} />
              </div>

              <p>{stat.label}</p>

              <h2>
                {loading || error
                  ? "—"
                  : stat.value}
              </h2>

              <small>{stat.description}</small>
            </motion.article>
          );
        })}
      </section>

      {/* Analytics */}

      {!loading && !error && (
        <>
          <section className="mf-analytics">
            {/* Rating Distribution */}

            <article className="mf-panel">
              <div className="mf-panel-heading">
                <div>
                  <h2>Rating Distribution</h2>

                  <p>
                    Breakdown of all submitted
                    star ratings.
                  </p>
                </div>

                <div className="mf-panel-icon">
                  <Star size={22} />
                </div>
              </div>

              <div className="mf-average">
                <strong>
                  {analytics.average}
                </strong>

                <div>
                  <Stars
                    rating={Math.round(
                      Number(analytics.average)
                    )}
                    size={20}
                  />

                  <small>
                    Based on {analytics.total} reviews
                  </small>
                </div>
              </div>

              <div className="mf-distribution">
                {analytics.distribution.map(
                  (item) => (
                    <div
                      className="mf-rating-row"
                      key={item.rating}
                    >
                      <span>
                        {item.rating}

                        <Star
                          size={14}
                          fill="#B89B5E"
                          color="#B89B5E"
                        />
                      </span>

                      <div className="mf-track">
                        <motion.div
                          initial={{
                            width: reduceMotion
                              ? `${item.percentage}%`
                              : 0,
                          }}
                          animate={{
                            width:
                              `${item.percentage}%`,
                          }}
                          transition={{
                            duration: reduceMotion
                              ? 0
                              : 0.8,
                          }}
                        />
                      </div>

                      <strong>{item.count}</strong>
                    </div>
                  )
                )}
              </div>
            </article>

            {/* Satisfaction */}

            <article className="mf-panel">
              <div className="mf-panel-heading">
                <div>
                  <h2>Visitor Satisfaction</h2>

                  <p>
                    Percentage of reviews
                    rated four stars or higher.
                  </p>
                </div>

                <div className="mf-panel-icon">
                  <Heart size={22} />
                </div>
              </div>

              <div className="mf-satisfaction">
                <div className="mf-donut">
                  <svg viewBox="0 0 140 140">
                    <circle
                      cx="70"
                      cy="70"
                      r="57"
                      fill="none"
                      stroke="#EDE6D8"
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
                              analytics.satisfaction /
                                100
                            : 1,
                      }}
                      animate={{
                        strokeDashoffset:
                          1 -
                          analytics.satisfaction /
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

                  <div className="mf-donut-label">
                    <strong>
                      {analytics.satisfaction}%
                    </strong>

                    <small>Satisfaction</small>
                  </div>
                </div>

                <div className="mf-legend">
                  {[
                    {
                      label: "Positive",
                      count: analytics.positive,
                      color: "#10b981",
                    },
                    {
                      label: "Neutral",
                      count: analytics.neutral,
                      color: "#B89B5E",
                    },
                    {
                      label: "Negative",
                      count: analytics.negative,
                      color: "#ef4444",
                    },
                  ].map((item) => (
                    <div key={item.label}>
                      <span>
                        <i
                          style={{
                            background: item.color,
                          }}
                        />

                        {item.label}
                      </span>

                      <strong>{item.count}</strong>
                    </div>
                  ))}
                </div>
              </div>
            </article>
          </section>

          {/* Exhibit Performance */}

          <section className="mf-panel">
            <div className="mf-panel-heading">
              <div>
                <h2>Exhibit Performance</h2>

                <p>
                  Visitor ratings and review
                  counts for individual exhibits.
                </p>
              </div>

              <div className="mf-panel-icon">
                <Landmark size={22} />
              </div>
            </div>

            {exhibitAnalytics.length ? (
              <div className="mf-exhibit-grid">
                {exhibitAnalytics.map(
                  (item, index) => (
                    <motion.button
                      key={item.id}
                      className={
                        `mf-exhibit-card ${
                          exhibitFilter === item.id
                            ? "selected"
                            : ""
                        }`
                      }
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
                          : Math.min(index, 10) * 0.04,
                      }}
                      onClick={() =>
                        setExhibitFilter(
                          exhibitFilter === item.id
                            ? "all"
                            : item.id
                        )
                      }
                      aria-pressed={
                        exhibitFilter === item.id
                      }
                    >
                      <div className="mf-exhibit-icon">
                        <Landmark size={23} />
                      </div>

                      <div className="mf-exhibit-info">
                        <small>{item.code}</small>

                        <h3>{item.title}</h3>

                        <p>
                          {item.count}{" "}
                          {item.count === 1
                            ? "review"
                            : "reviews"}
                        </p>
                      </div>

                      <span className="mf-exhibit-rating">
                        <Star
                          size={16}
                          fill="#B89B5E"
                          color="#B89B5E"
                        />

                        {item.average}
                      </span>
                    </motion.button>
                  )
                )}
              </div>
            ) : (
              <p className="mf-muted">
                Exhibit ratings will appear
                after visitors submit feedback.
              </p>
            )}
          </section>
        </>
      )}

      {/* Feedback Directory */}

      <section className="mf-panel">
        <div className="mf-panel-heading">
          <div>
            <h2>Visitor Reviews</h2>

            <p>
              Browse and manage individual
              museum reviews.
            </p>
          </div>

          <span className="mf-count">
            {filteredFeedback.length} reviews
          </span>
        </div>

        {/* Search and Filters */}

        <div className="mf-toolbar">
          <div className="mf-search">
            <Search size={18} />

            <input
              aria-label="Search feedback"
              placeholder="Search visitor, exhibit or feedback..."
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
            aria-label="Filter by rating"
            value={ratingFilter}
            onChange={(event) =>
              setRatingFilter(event.target.value)
            }
          >
            <option value="all">
              All ratings
            </option>

            {[5, 4, 3, 2, 1].map((rating) => (
              <option
                key={rating}
                value={rating}
              >
                {rating} Star
                {rating !== 1 ? "s" : ""}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by sentiment"
            value={sentimentFilter}
            onChange={(event) =>
              setSentimentFilter(
                event.target.value
              )
            }
          >
            <option value="all">
              All sentiments
            </option>

            <option value="positive">
              Positive
            </option>

            <option value="neutral">
              Neutral
            </option>

            <option value="negative">
              Negative
            </option>
          </select>

          <select
            aria-label="Filter by exhibit"
            value={exhibitFilter}
            onChange={(event) =>
              setExhibitFilter(
                event.target.value
              )
            }
          >
            <option value="all">
              All exhibits
            </option>

            {exhibitAnalytics.map((item) => (
              <option
                key={item.id}
                value={item.id}
              >
                {item.title}
              </option>
            ))}
          </select>

          <select
            aria-label="Sort reviews"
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

            <option value="highest">
              Highest rating
            </option>

            <option value="lowest">
              Lowest rating
            </option>

            <option value="name">
              Visitor A–Z
            </option>
          </select>

          <button
            className="mf-secondary"
            onClick={resetFilters}
          >
            Reset
          </button>
        </div>

        {/* Loading State */}

        {loading ? (
          <div className="mf-review-grid">
            {[1, 2, 3, 4, 5, 6].map((item) => (
              <div
                className="mf-skeleton"
                key={item}
              />
            ))}
          </div>
        ) : error ? (
          <div className="mf-empty" role="alert">
            <AlertTriangle size={48} />

            <h3>Unable to load feedback</h3>

            <p>{error}</p>

            <button
              className="mf-primary"
              onClick={() =>
                setReloadKey((value) => value + 1)
              }
            >
              Try Again
            </button>
          </div>
        ) : !filteredFeedback.length ? (
          <div className="mf-empty">
            <MessageSquare
              size={55}
              strokeWidth={1}
            />

            <h3>No feedback found</h3>

            <p>
              {feedback.length
                ? "Try changing your search or filters."
                : "Visitor reviews will appear here when submitted."}
            </p>

            {feedback.length > 0 && (
              <button
                className="mf-primary"
                onClick={resetFilters}
              >
                Clear Filters
              </button>
            )}
          </div>
        ) : (
          <div className="mf-review-grid">
            <AnimatePresence mode="popLayout">
              {visibleFeedback.map(
                (review, index) => {
                  const sentiment = getSentiment(
                    Number(review.rating)
                  );

                  const comment =
                    getComment(review);

                  const isExpanded =
                    expanded[review._id];

                  const isLong =
                    comment.length > 160;

                  return (
                    <motion.article
                      layout={!reduceMotion}
                      key={review._id}
                      className="mf-review-card"
                      initial={
                        reduceMotion
                          ? false
                          : { opacity: 0, y: 15 }
                      }
                      animate={{
                        opacity: 1,
                        y: 0,
                      }}
                      exit={{ opacity: 0 }}
                      transition={{
                        delay: reduceMotion
                          ? 0
                          : index * 0.04,
                      }}
                      whileHover={
                        reduceMotion
                          ? {}
                          : { y: -4 }
                      }
                    >
                      <div className="mf-review-header">
                        <div className="mf-avatar">
                          {getName(review)
                            .trim()
                            .charAt(0)
                            .toUpperCase() || "V"}
                        </div>

                        <div className="mf-review-person">
                          <h3>
                            {getName(review)}
                          </h3>

                          <small>
                            <CalendarDays size={12} />

                            {formatDate(
                              review.createdAt
                            )}
                          </small>
                        </div>

                        <button
                          className="mf-delete-button"
                          title="Delete feedback"
                          aria-label={
                            `Delete feedback by ${
                              getName(review)
                            }`
                          }
                          onClick={() => {
                            setDeleteError("");
                            setDeleteTarget(review);
                          }}
                        >
                          <Trash2 size={17} />
                        </button>
                      </div>

                      <div className="mf-review-rating">
                        <Stars
                          rating={Number(
                            review.rating
                          )}
                        />

                        <span
                          className={
                            `mf-sentiment ${
                              sentiment.className
                            }`
                          }
                        >
                          {sentiment.label}
                        </span>
                      </div>

                      <div className="mf-review-exhibit">
                        <Landmark size={16} />

                        <div>
                          <small>
                            REVIEWED EXHIBIT
                          </small>

                          <strong>
                            {getExhibit(review)}
                          </strong>
                        </div>
                      </div>

                      <div className="mf-comment">
                        <p>
                          {isLong && !isExpanded
                            ? comment.slice(0, 160) +
                              "..."
                            : comment ||
                              "No written comment."}
                        </p>

                        {isLong && (
                          <button
                            className="mf-read-more"
                            aria-expanded={
                              Boolean(isExpanded)
                            }
                            onClick={() =>
                              setExpanded(
                                (previous) => ({
                                  ...previous,
                                  [review._id]:
                                    !previous[review._id],
                                })
                              )
                            }
                          >
                            {isExpanded
                              ? "Show less"
                              : "Read more"}

                            <ChevronDown
                              size={14}
                              style={{
                                transform:
                                  isExpanded
                                    ? "rotate(180deg)"
                                    : "none",
                              }}
                            />
                          </button>
                        )}
                      </div>

                      <div className="mf-review-footer">
                        <span>
                          <MessageSquare size={14} />

                          Visitor feedback
                        </span>

                        <strong>
                          {review.rating}/5
                        </strong>
                      </div>
                    </motion.article>
                  );
                }
              )}
            </AnimatePresence>
          </div>
        )}

        {/* Pagination */}

        {!loading &&
          !error &&
          filteredFeedback.length > 0 && (
            <div className="mf-pagination">
              <span>
                Showing{" "}
                {(currentPage - 1) * PAGE_SIZE + 1}
                {"–"}
                {Math.min(
                  currentPage * PAGE_SIZE,
                  filteredFeedback.length
                )}
                {" of "}
                {filteredFeedback.length} reviews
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

      {/* Feedback Insights */}

      {!loading && !error && (
        <section className="mf-insights">
          <div className="mf-insight-icon">
            <TrendingUp size={28} />
          </div>

          <div>
            <h3>Visitor Experience Insights</h3>

            <p>
              {analytics.total === 0
                ? "Collect visitor feedback to understand the quality of your museum experiences."
                : analytics.satisfaction >= 80
                ? `${analytics.satisfaction}% of reviews are positive. Continue improving exhibit descriptions, audio guides and accessibility.`
                : `${analytics.negative} reviews have low ratings. Examine visitor comments to identify possible improvements in museum content and experiences.`}
            </p>
          </div>
        </section>
      )}

      {/* Delete Confirmation */}

      <AnimatePresence>
        {deleteTarget && (
          <motion.div
            className="mf-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onMouseDown={(event) => {
              if (
                event.target ===
                  event.currentTarget &&
                !deleting
              ) {
                setDeleteTarget(null);
              }
            }}
          >
            <motion.div
              className="mf-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="mf-delete-title"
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
              <div className="mf-danger-icon">
                <Trash2 size={30} />
              </div>

              <h2 id="mf-delete-title">
                Delete Feedback?
              </h2>

              <p>
                You are about to permanently
                delete feedback submitted by
                {" "}
                <strong>
                  {getName(deleteTarget)}
                </strong>
                .
              </p>

              <div className="mf-delete-preview">
                <Stars
                  rating={Number(
                    deleteTarget.rating
                  )}
                />

                <strong>
                  {getExhibit(deleteTarget)}
                </strong>

                <p>
                  {getComment(deleteTarget)}
                </p>
              </div>

              <p className="mf-warning">
                This action cannot be undone.
              </p>

              {deleteError && (
                <p
                  className="mf-warning"
                  role="alert"
                >
                  {deleteError}
                </p>
              )}

              <div className="mf-modal-actions">
                <button
                  autoFocus
                  className="mf-secondary"
                  disabled={deleting}
                  onClick={() =>
                    setDeleteTarget(null)
                  }
                >
                  Cancel
                </button>

                <button
                  className="mf-danger"
                  disabled={deleting}
                  onClick={deleteFeedback}
                >
                  <Trash2 size={16} />

                  {deleting
                    ? "Deleting..."
                    : "Delete Feedback"}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
