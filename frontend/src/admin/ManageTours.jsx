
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
  Route,
  Users,
  Landmark,
  Clock,
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  ChevronDown,
  ChevronUp,
  ArrowUp,
  ArrowDown,
  RefreshCw,
  MapPin,
  Check,
  Save,
  Sparkles,
  Compass,
  AlertTriangle,
  CalendarDays,
} from "lucide-react";

import toast from "react-hot-toast";
import adminApi from "./adminApi";
import "./ManageTours.css";

const EMPTY_FORM = {
  name: "",
  userId: "",
  exhibits: [],
};

const MAX_EXHIBITS = 30;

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

// ========================================
// Exhibit Thumbnail
// ========================================

function TourImage({ src, title }) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  return (
    <div className="mtr-thumbnail">
      {src && !failed ? (
        <img
          src={src}
          alt={title || "Museum exhibit"}
          loading="lazy"
          onError={() => setFailed(true)}
        />
      ) : (
        <Landmark size={25} strokeWidth={1.5} />
      )}
    </div>
  );
}

// ========================================
// Main Component
// ========================================

export default function ManageTours() {
  const [tours, setTours] = useState([]);
  const [visitors, setVisitors] = useState([]);
  const [exhibits, setExhibits] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [visitorFilter, setVisitorFilter] =
    useState("All");

  const [durationFilter, setDurationFilter] =
    useState("All");

  const [sort, setSort] = useState("newest");

  const [expanded, setExpanded] = useState([]);
  const [reloadKey, setReloadKey] = useState(0);

  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] =
    useState(null);

  const [form, setForm] = useState(EMPTY_FORM);

  const [exhibitSearch, setExhibitSearch] =
    useState("");

  const [exhibitCategory, setExhibitCategory] =
    useState("All");

  const reduceMotion = useReducedMotion();

  // ========================================
  // Load Tours, Visitors and Exhibits
  // ========================================

  useEffect(() => {
    const controller = new AbortController();

    async function loadData() {
      setLoading(true);
      setError("");

      try {
        const config = {
          signal: controller.signal,
        };

        const [
          toursResponse,
          visitorsResponse,
          exhibitsResponse,
        ] = await Promise.all([
          adminApi.get("/tours", config),
          adminApi.get("/visitors", config),
          adminApi.get("/exhibits", config),
        ]);

        if (controller.signal.aborted) return;

        if (
          !Array.isArray(toursResponse.data) ||
          !Array.isArray(visitorsResponse.data) ||
          !Array.isArray(exhibitsResponse.data)
        ) {
          throw new Error(
            "Unexpected server response"
          );
        }

        setTours(toursResponse.data);
        setVisitors(visitorsResponse.data);
        setExhibits(exhibitsResponse.data);
      } catch (err) {
        if (controller.signal.aborted) return;

        setError(
          err.response?.data?.message ||
            "Unable to load museum tours."
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadData();

    return () => controller.abort();
  }, [reloadKey]);

  // ========================================
  // Statistics
  // ========================================

  const totalDuration = tours.reduce(
    (total, tour) =>
      total + Number(tour.duration || 0),
    0
  );

  const totalSelections = tours.reduce(
    (total, tour) =>
      total + (tour.exhibits?.length || 0),
    0
  );

  const uniqueVisitors = new Set(
    tours
      .map((tour) => tour.userId)
      .filter(Boolean)
  ).size;

  const averageDuration = tours.length
    ? Math.round(totalDuration / tours.length)
    : 0;

  const stats = [
    {
      label: "Total Tours",
      value: tours.length,
      icon: Route,
      color: "#806332",
      background: "#F1E9D9",
    },
    {
      label: "Tour Visitors",
      value: uniqueVisitors,
      icon: Users,
      color: "#2563eb",
      background: "#eff6ff",
    },
    {
      label: "Exhibit Selections",
      value: totalSelections,
      icon: Landmark,
      color: "#059669",
      background: "#ecfdf5",
    },
    {
      label: "Average Duration",
      value: `${averageDuration} min`,
      icon: Clock,
      color: "#d97706",
      background: "#fff7ed",
    },
  ];

  // ========================================
  // Tour Filtering and Sorting
  // ========================================

  const filteredTours = useMemo(() => {
    const query = search.trim().toLowerCase();

    return tours
      .filter((tour) => {
        const searchable = [
          tour.name,
          tour.title,
          tour.visitorName,
          tour.visitorEmail,
          ...(tour.exhibits || []).map(
            (item) => item.title
          ),
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();

        const matchesSearch =
          searchable.includes(query);

        const matchesVisitor =
          visitorFilter === "All" ||
          String(tour.userId) === visitorFilter;

        const duration = Number(
          tour.duration || 0
        );

        const matchesDuration =
          durationFilter === "All" ||
          (durationFilter === "short" &&
            duration <= 15) ||
          (durationFilter === "medium" &&
            duration > 15 &&
            duration <= 30) ||
          (durationFilter === "long" &&
            duration > 30);

        return (
          matchesSearch &&
          matchesVisitor &&
          matchesDuration
        );
      })
      .sort((a, b) => {
        switch (sort) {
          case "name":
            return (a.name || "").localeCompare(
              b.name || ""
            );

          case "shortest":
            return (
              (a.duration || 0) -
              (b.duration || 0)
            );

          case "longest":
            return (
              (b.duration || 0) -
              (a.duration || 0)
            );

          case "exhibits":
            return (
              (b.exhibits?.length || 0) -
              (a.exhibits?.length || 0)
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
    tours,
    search,
    visitorFilter,
    durationFilter,
    sort,
  ]);

  const tourOwners = useMemo(() => {
    return [
      ...new Map(
        tours
          .filter((tour) => tour.userId)
          .map((tour) => [
            String(tour.userId),
            {
              id: String(tour.userId),
              name: tour.visitorName,
              email: tour.visitorEmail,
            },
          ])
      ).values(),
    ];
  }, [tours]);

  function resetFilters() {
    setSearch("");
    setVisitorFilter("All");
    setDurationFilter("All");
    setSort("newest");
  }

  // ========================================
  // Expand and Collapse Tours
  // ========================================

  function toggleExpanded(id) {
    setExpanded((previous) =>
      previous.includes(id)
        ? previous.filter((item) => item !== id)
        : [...previous, id]
    );
  }

  // ========================================
  // Open Create/Edit Form
  // ========================================

  function openForm(tour = null) {
    setEditing(tour);
    setExhibitSearch("");
    setExhibitCategory("All");

    if (tour) {
      setForm({
        name: tour.name || tour.title || "",
        userId: String(tour.userId || ""),
        exhibits: (tour.exhibits || [])
          .map((item) =>
            String(item._id || item)
          ),
      });
    } else {
      setForm({
        name: "",
        userId: "",
        exhibits: [],
      });
    }

    setModal(true);
  }

  // ========================================
  // Exhibit Selection
  // ========================================

  const categories = useMemo(() => {
    return [
      ...new Set(
        exhibits
          .map((item) => item.category)
          .filter(Boolean)
      ),
    ].sort();
  }, [exhibits]);

  const filteredExhibits = useMemo(() => {
    const query = exhibitSearch
      .trim()
      .toLowerCase();

    return exhibits.filter((item) => {
      const text = [
        item.title,
        item.code,
        item.category,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return (
        text.includes(query) &&
        (exhibitCategory === "All" ||
          item.category === exhibitCategory)
      );
    });
  }, [
    exhibits,
    exhibitSearch,
    exhibitCategory,
  ]);

  const exhibitMap = useMemo(
    () =>
      new Map(
        exhibits.map((item) => [
          String(item._id),
          item,
        ])
      ),
    [exhibits]
  );

  const selectedExhibits = form.exhibits.map(
    (id) =>
      exhibitMap.get(id) || {
        _id: id,
        title: "Unavailable exhibit",
        duration: 0,
      }
  );

  const estimatedDuration =
    selectedExhibits.reduce(
      (total, item) =>
        total + Number(item.duration || 0),
      0
    );

  function toggleExhibit(id) {
    const exhibitId = String(id);

    if (
      !form.exhibits.includes(exhibitId) &&
      form.exhibits.length >= MAX_EXHIBITS
    ) {
      toast.error(
        "Maximum 30 exhibits per tour"
      );
      return;
    }

    setForm((previous) => ({
      ...previous,

      exhibits: previous.exhibits.includes(
        exhibitId
      )
        ? previous.exhibits.filter(
            (item) => item !== exhibitId
          )
        : [...previous.exhibits, exhibitId],
    }));
  }

  // ========================================
  // Reorder Selected Exhibits
  // ========================================

  function moveExhibit(index, direction) {
    setForm((previous) => {
      const next = [...previous.exhibits];
      const target = index + direction;

      if (
        target < 0 ||
        target >= next.length
      ) {
        return previous;
      }

      [next[index], next[target]] = [
        next[target],
        next[index],
      ];

      return {
        ...previous,
        exhibits: next,
      };
    });
  }

  // ========================================
  // Save Tour
  // ========================================

  async function saveTour(event) {
    event.preventDefault();

    if (saving) return;

    if (!form.name.trim()) {
      toast.error("Enter a tour name");
      return;
    }

    if (!editing && !form.userId) {
      toast.error("Select a visitor");
      return;
    }

    if (!form.exhibits.length) {
      toast.error(
        "Select at least one exhibit"
      );
      return;
    }

    if (
      form.exhibits.some(
        (id) => !exhibitMap.has(id)
      )
    ) {
      toast.error(
        "Remove unavailable exhibits before saving"
      );
      return;
    }

    const payload = {
      name: form.name.trim(),
      exhibits: form.exhibits,
    };

    if (!editing) {
      payload.userId = form.userId;
    }

    setSaving(true);

    try {
      if (editing) {
        await adminApi.put(
          `/tours/${editing._id}`,
          payload
        );

        toast.success(
          "Tour updated successfully"
        );
      } else {
        await adminApi.post(
          "/tours",
          payload
        );

        toast.success(
          "Tour created successfully"
        );
      }

      setModal(false);
      setEditing(null);

      setReloadKey(
        (previous) => previous + 1
      );
    } catch (err) {
      toast.error(
        err.response?.data?.message ||
          "Unable to save tour"
      );
    } finally {
      setSaving(false);
    }
  }

  // ========================================
  // Delete Tour
  // ========================================

  async function deleteTour() {
    if (!deleteTarget || deleting) return;

    setDeleting(true);

    try {
      await adminApi.delete(
        `/tours/${deleteTarget._id}`
      );

      toast.success(
        "Tour deleted successfully"
      );

      setExpanded((previous) =>
        previous.filter(
          (id) => id !== deleteTarget._id
        )
      );

      setDeleteTarget(null);

      setReloadKey(
        (previous) => previous + 1
      );
    } catch (err) {
      toast.error(
        err.response?.data?.message ||
          "Unable to delete tour"
      );
    } finally {
      setDeleting(false);
    }
  }

  // ========================================
  // Modal Keyboard Handling
  // ========================================

  useEffect(() => {
    if (!modal && !deleteTarget) return;

    const previousOverflow =
      document.body.style.overflow;

    document.body.style.overflow = "hidden";

    function handleEscape(event) {
      if (
        event.key === "Escape" &&
        !saving &&
        !deleting
      ) {
        setModal(false);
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
  }, [modal, deleteTarget, saving, deleting]);

  // ========================================
  // Page Interface
  // ========================================

  return (
    <motion.div
      className="mtr-page"
      initial={
        reduceMotion
          ? false
          : { opacity: 0, y: 15 }
      }
      animate={{ opacity: 1, y: 0 }}
    >
      {/* Page Heading */}

      <header className="mtr-heading">
        <div>
          <span className="mtr-eyebrow">
            <Route size={15} />
            TOUR MANAGEMENT
          </span>

          <h1>Manage Museum Tours</h1>

          <p>
            Create and manage personalized
            museum journeys for visitors.
          </p>
        </div>

        <div className="mtr-heading-actions">
          <button
            className="mtr-secondary"
            disabled={loading}
            onClick={() =>
              setReloadKey(
                (previous) => previous + 1
              )
            }
          >
            <RefreshCw
              size={17}
              className={
                loading ? "mtr-spin" : ""
              }
            />
            Refresh
          </button>

          <button
            className="mtr-primary"
            disabled={loading || Boolean(error)}
            onClick={() => openForm()}
          >
            <Plus size={18} />
            Create Tour
          </button>
        </div>
      </header>

      {/* Hero Banner */}

      <section className="mtr-banner">
        <div>
          <span>
            <Sparkles size={15} />
            CURATED EXPERIENCES
          </span>

          <h2>
            Every journey tells a story.
          </h2>

          <p>
            Connect artifacts, history and
            culture through thoughtfully
            organized museum itineraries.
          </p>
        </div>

        <motion.div
          className="mtr-banner-art"
          animate={
            reduceMotion
              ? {}
              : {
                  rotate: [0, 8, -8, 0],
                  y: [0, -6, 0],
                }
          }
          transition={{
            duration: 5,
            repeat: reduceMotion ? 0 : Infinity,
          }}
        >
          <Compass size={100} strokeWidth={1} />
        </motion.div>
      </section>

      {/* Statistics */}

      <section className="mtr-stat-grid">
        {stats.map((stat, index) => {
          const Icon = stat.icon;

          return (
            <motion.article
              key={stat.label}
              className="mtr-stat"
              initial={
                reduceMotion
                  ? false
                  : { opacity: 0, y: 15 }
              }
              animate={{ opacity: 1, y: 0 }}
              transition={{
                delay: reduceMotion
                  ? 0
                  : index * 0.08,
              }}
              whileHover={
                reduceMotion ? {} : { y: -4 }
              }
            >
              <div
                className="mtr-stat-icon"
                style={{
                  color: stat.color,
                  background: stat.background,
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

              <small>
                Museum tour overview
              </small>
            </motion.article>
          );
        })}
      </section>

      {/* Tour Collection */}

      <section className="mtr-panel">
        <div className="mtr-panel-heading">
          <div>
            <h2>Museum Tour Collection</h2>

            <p>
              Explore and manage saved
              visitor itineraries.
            </p>
          </div>

          <span className="mtr-count">
            {filteredTours.length} tours
          </span>
        </div>

        {/* Search and Filters */}

        <div className="mtr-toolbar">
          <div className="mtr-search">
            <Search size={18} />

            <input
              aria-label="Search tours"
              placeholder="Search tours or visitors..."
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
            aria-label="Filter by visitor"
            value={visitorFilter}
            onChange={(event) =>
              setVisitorFilter(
                event.target.value
              )
            }
          >
            <option value="All">
              All visitors
            </option>

            {tourOwners.map((visitor) => (
              <option
                key={visitor.id}
                value={visitor.id}
              >
                {visitor.name} — {visitor.email}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by duration"
            value={durationFilter}
            onChange={(event) =>
              setDurationFilter(
                event.target.value
              )
            }
          >
            <option value="All">
              All durations
            </option>

            <option value="short">
              Short (up to 15 min)
            </option>

            <option value="medium">
              Medium (16–30 min)
            </option>

            <option value="long">
              Long (over 30 min)
            </option>
          </select>

          <select
            aria-label="Sort tours"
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

            <option value="shortest">
              Shortest duration
            </option>

            <option value="longest">
              Longest duration
            </option>

            <option value="exhibits">
              Most exhibits
            </option>
          </select>

          <button
            className="mtr-secondary"
            onClick={resetFilters}
          >
            Reset
          </button>
        </div>

        {/* Loading */}

        {loading ? (
          <div
            className="mtr-loading"
            role="status"
          >
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="mtr-skeleton"
              />
            ))}

            <p>Loading museum tours...</p>
          </div>
        ) : error ? (
          <div className="mtr-empty" role="alert">
            <AlertTriangle size={48} />

            <h3>Unable to load tours</h3>

            <p>{error}</p>

            <button
              className="mtr-primary"
              onClick={() =>
                setReloadKey(
                  (previous) => previous + 1
                )
              }
            >
              Try Again
            </button>
          </div>
        ) : !filteredTours.length ? (
          <div className="mtr-empty">
            <Route size={55} strokeWidth={1} />

            <h3>No tours found</h3>

            <p>
              Create a new tour or adjust
              your search filters.
            </p>

            <button
              className="mtr-primary"
              onClick={
                tours.length
                  ? resetFilters
                  : () => openForm()
              }
            >
              {tours.length
                ? "Clear Filters"
                : "Create First Tour"}
            </button>
          </div>
        ) : (
          <div className="mtr-tour-list">
            {filteredTours.map((tour, index) => {
              const isExpanded =
                expanded.includes(tour._id);

              const tourExhibits =
                tour.exhibits || [];

              const duration = Number(
                tour.duration || 0
              );

              const durationLabel =
                duration <= 15
                  ? "Short Tour"
                  : duration <= 30
                  ? "Medium Tour"
                  : "Extended Tour";

              return (
                <motion.article
                  className="mtr-tour-card"
                  key={tour._id}
                  initial={
                    reduceMotion
                      ? false
                      : { opacity: 0, y: 12 }
                  }
                  animate={{
                    opacity: 1,
                    y: 0,
                  }}
                  transition={{
                    delay: reduceMotion
                      ? 0
                      : Math.min(
                          index * 0.05,
                          0.4
                        ),
                  }}
                >
                  <div className="mtr-tour-top">
                    <div className="mtr-tour-icon">
                      <Route size={28} />
                    </div>

                    <div className="mtr-tour-title">
                      <h3>
                        {tour.name ||
                          tour.title ||
                          "Untitled Tour"}
                      </h3>

                      <span>
                        <Users size={14} />
                        {tour.visitorName ||
                          "Unknown visitor"}
                      </span>

                      <small>
                        {tour.visitorEmail}
                      </small>
                    </div>

                    <div className="mtr-actions">
                      <button
                        className="mtr-edit"
                        aria-label="Edit tour"
                        title="Edit tour"
                        onClick={() =>
                          openForm(tour)
                        }
                      >
                        <Pencil size={17} />
                      </button>

                      <button
                        className="mtr-delete"
                        aria-label="Delete tour"
                        title="Delete tour"
                        onClick={() =>
                          setDeleteTarget(tour)
                        }
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                  </div>

                  <div className="mtr-tour-meta">
                    <span>
                      <Landmark size={16} />
                      {tourExhibits.length} exhibits
                    </span>

                    <span>
                      <Clock size={16} />
                      {duration} min
                    </span>

                    <span>
                      <CalendarDays size={16} />
                      {formatDate(tour.createdAt)}
                    </span>

                    <span className="mtr-duration-tag">
                      {durationLabel}
                    </span>
                  </div>

                  {/* Exhibit Preview Strip */}

                  <div className="mtr-preview-row">
                    <div className="mtr-preview-images">
                      {tourExhibits
                        .slice(0, 5)
                        .map((item) => (
                          <TourImage
                            key={item._id}
                            src={item.image}
                            title={item.title}
                          />
                        ))}

                      {tourExhibits.length > 5 && (
                        <div className="mtr-more">
                          +{tourExhibits.length - 5}
                        </div>
                      )}
                    </div>

                    <button
                      className="mtr-expand"
                      aria-expanded={isExpanded}
                      onClick={() =>
                        toggleExpanded(tour._id)
                      }
                    >
                      {isExpanded
                        ? "Hide Itinerary"
                        : "View Itinerary"}

                      {isExpanded ? (
                        <ChevronUp size={18} />
                      ) : (
                        <ChevronDown size={18} />
                      )}
                    </button>
                  </div>

                  {/* Expandable Itinerary */}

                  <AnimatePresence initial={false}>
                    {isExpanded && (
                      <motion.div
                        className="mtr-itinerary"
                        initial={{
                          height: 0,
                          opacity: 0,
                        }}
                        animate={{
                          height: "auto",
                          opacity: 1,
                        }}
                        exit={{
                          height: 0,
                          opacity: 0,
                        }}
                        transition={{
                          duration: reduceMotion
                            ? 0
                            : 0.3,
                        }}
                      >
                        <div className="mtr-itinerary-inner">
                          <h4>
                            <MapPin size={17} />
                            Tour Itinerary
                          </h4>

                          {tourExhibits.length ? (
                            tourExhibits.map(
                              (item, position) => (
                                <motion.div
                                  initial={reduceMotion ? false : { opacity: 0, x: -8 }}
                                  animate={{ opacity: 1, x: 0 }}
                                  transition={{ delay: reduceMotion ? 0 : Math.min(position * 0.05, 0.35) }}
                                  className="mtr-itinerary-stop"
                                  key={item._id}
                                >
                                  <div className="mtr-stop-number">
                                    {position + 1}
                                  </div>

                                  <TourImage
                                    src={item.image}
                                    title={item.title}
                                  />

                                  <div className="mtr-stop-info">
                                    <strong>
                                      {item.title}
                                    </strong>

                                    <small>
                                      {item.code}
                                      {" · "}
                                      {item.category ||
                                        "Museum exhibit"}
                                    </small>
                                  </div>

                                  <span className="mtr-stop-time">
                                    <Clock size={14} />
                                    {item.duration || 0}
                                    {" min"}
                                  </span>
                                </motion.div>
                              )
                            )
                          ) : (
                            <p>
                              No available exhibits
                              in this tour.
                            </p>
                          )}

                          <div className="mtr-itinerary-total">
                            <span>
                              Estimated total visit
                              duration
                            </span>

                            <strong>
                              {duration} minutes
                            </strong>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.article>
              );
            })}
          </div>
        )}
      </section>

      {/* Visitor Experience Tips */}

      <section className="mtr-tips">
        <div className="mtr-tip-icon">
          <Compass size={27} />
        </div>

        <div>
          <h3>
            Designing better museum tours
          </h3>

          <p>
            Combine related exhibits, arrange
            them in a meaningful sequence and
            consider visitor interests. Shorter
            tours are useful for quick visits,
            while longer tours allow deeper
            exploration.
          </p>
        </div>
      </section>

      {/* Create / Edit Tour Modal */}

      <AnimatePresence>
        {modal && (
          <motion.div
            className="mtr-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onMouseDown={(event) => {
              if (
                event.target ===
                  event.currentTarget &&
                !saving
              ) {
                setModal(false);
              }
            }}
          >
            <motion.div
              className="mtr-modal"
              role="dialog"
              aria-modal="true"
              aria-label={
                editing
                  ? "Edit Tour"
                  : "Create Tour"
              }
              initial={
                reduceMotion
                  ? false
                  : {
                      scale: 0.95,
                      y: 20,
                    }
              }
              animate={{ scale: 1, y: 0 }}
              exit={{
                opacity: 0,
                scale: 0.95,
              }}
            >
              <div className="mtr-modal-header">
                <div>
                  <h2>
                    {editing
                      ? "Edit Museum Tour"
                      : "Create Museum Tour"}
                  </h2>

                  <p>
                    Build a personalized
                    museum itinerary.
                  </p>
                </div>

                <button
                  className="mtr-close"
                  aria-label="Close dialog"
                  disabled={saving}
                  onClick={() => setModal(false)}
                >
                  <X size={22} />
                </button>
              </div>

              <form
                className="mtr-form"
                onSubmit={saveTour}
              >
                <div className="mtr-form-content">
                  <div className="mtr-form-grid">
                    <label>
                      Tour Name *

                      <input
                        autoFocus
                        required
                        placeholder="Journey Through History"
                        value={form.name}
                        onChange={(event) =>
                          setForm((previous) => ({
                            ...previous,
                            name: event.target.value,
                          }))
                        }
                      />
                    </label>

                    <label>
                      Assign to Visitor *

                      {editing ? (
                        <input
                          readOnly
                          value={
                            editing.visitorName ||
                            editing.visitorEmail ||
                            "Existing tour owner"
                          }
                        />
                      ) : (
                        <select
                          required
                          value={form.userId}
                          onChange={(event) =>
                            setForm((previous) => ({
                              ...previous,
                              userId:
                                event.target.value,
                            }))
                          }
                        >
                          <option value="">
                            Select visitor
                          </option>

                          {visitors.map((visitor) => (
                            <option
                              key={visitor._id}
                              value={visitor._id}
                            >
                              {visitor.name}
                              {" — "}
                              {visitor.email}
                            </option>
                          ))}
                        </select>
                      )}
                    </label>
                  </div>

                  {!editing && !visitors.length && (
                    <p className="mtr-form-warning">
                      No registered visitors are
                      available. Register a visitor
                      before creating a tour.
                    </p>
                  )}

                  {/* Live Tour Summary */}

                  <div className="mtr-form-summary" aria-live="polite">
                    <div>
                      <Landmark size={23} />

                      <span>
                        Selected Exhibits
                      </span>

                      <strong>
                        {form.exhibits.length}
                        {" / "}
                        {MAX_EXHIBITS}
                      </strong>
                      <div className="mtr-capacity" role="progressbar" aria-label="Tour exhibit capacity" aria-valuemin={0} aria-valuemax={MAX_EXHIBITS} aria-valuenow={form.exhibits.length}>
                        <motion.span initial={false} animate={{ width: `${Math.min(100, form.exhibits.length / MAX_EXHIBITS * 100)}%` }} transition={{ duration: reduceMotion ? 0 : 0.35 }} />
                      </div>
                    </div>

                    <div>
                      <Clock size={23} />

                      <span>
                        Estimated Duration
                      </span>

                      <strong>
                        {estimatedDuration} min
                      </strong>
                    </div>
                  </div>

                  {/* Selected Itinerary */}

                  <section className="mtr-selected">
                    <div className="mtr-section-heading">
                      <h3>
                        <Route size={19} />
                        Selected Itinerary
                      </h3>

                      {form.exhibits.length > 0 && (
                        <button
                          type="button"
                          className="mtr-text-button"
                          onClick={() =>
                            setForm((previous) => ({
                              ...previous,
                              exhibits: [],
                            }))
                          }
                        >
                          Clear All
                        </button>
                      )}
                    </div>

                    {!selectedExhibits.length ? (
                      <div className="mtr-selection-empty">
                        <Route size={30} />

                        <p>
                          Select exhibits below
                          to build your itinerary.
                        </p>
                      </div>
                    ) : (
                      <div className="mtr-selected-list">
                        {selectedExhibits.map(
                          (item, index) => (
                            <motion.div
                              layout={!reduceMotion}
                              key={item._id}
                              className="mtr-selected-item"
                            >
                              <span className="mtr-stop-number">
                                {index + 1}
                              </span>

                              <TourImage
                                src={item.image}
                                title={item.title}
                              />

                              <div className="mtr-stop-info">
                                <strong>
                                  {item.title}
                                </strong>

                                <small>
                                  {item.duration || 0}
                                  {" min"}
                                </small>
                              </div>

                              <div className="mtr-reorder">
                                <button
                                  type="button"
                                  aria-label="Move exhibit up"
                                  disabled={index === 0}
                                  onClick={() =>
                                    moveExhibit(index, -1)
                                  }
                                >
                                  <ArrowUp size={16} />
                                </button>

                                <button
                                  type="button"
                                  aria-label="Move exhibit down"
                                  disabled={
                                    index ===
                                    selectedExhibits.length - 1
                                  }
                                  onClick={() =>
                                    moveExhibit(index, 1)
                                  }
                                >
                                  <ArrowDown size={16} />
                                </button>

                                <button
                                  type="button"
                                  className="mtr-remove"
                                  aria-label="Remove exhibit"
                                  onClick={() =>
                                    toggleExhibit(item._id)
                                  }
                                >
                                  <X size={17} />
                                </button>
                              </div>
                            </motion.div>
                          )
                        )}
                      </div>
                    )}
                  </section>

                  {/* Available Exhibits */}

                  <section className="mtr-picker">
                    <div className="mtr-section-heading">
                      <h3>
                        <Landmark size={19} />
                        Available Exhibits
                      </h3>

                      <small>
                        {filteredExhibits.length}
                        {" available"}
                      </small>
                    </div>

                    <div className="mtr-picker-filters">
                      <div className="mtr-search">
                        <Search size={17} />

                        <input
                          aria-label="Search available exhibits"
                          placeholder="Search exhibits..."
                          value={exhibitSearch}
                          onChange={(event) =>
                            setExhibitSearch(
                              event.target.value
                            )
                          }
                        />
                      </div>

                      <select
                        aria-label="Exhibit category"
                        value={exhibitCategory}
                        onChange={(event) =>
                          setExhibitCategory(
                            event.target.value
                          )
                        }
                      >
                        <option value="All">
                          All categories
                        </option>

                        {categories.map((item) => (
                          <option
                            key={item}
                            value={item}
                          >
                            {item}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="mtr-picker-grid">
                      {filteredExhibits.map((item) => {
                        const selected =
                          form.exhibits.includes(
                            String(item._id)
                          );

                        return (
                          <motion.button
                            type="button"
                            key={item._id}
                            className={`mtr-picker-card ${
                              selected ? "selected" : ""
                            }`}
                            aria-pressed={selected}
                            whileTap={
                              reduceMotion
                                ? {}
                                : { scale: 0.97 }
                            }
                            onClick={() =>
                              toggleExhibit(item._id)
                            }
                          >
                            <TourImage
                              src={item.image}
                              title={item.title}
                            />

                            <div className="mtr-picker-info">
                              <strong>
                                {item.title}
                              </strong>

                              <small>
                                {item.category}
                              </small>

                              <span>
                                <Clock size={12} />
                                {item.duration || 0}
                                {" min"}
                              </span>
                            </div>

                            <div className="mtr-picker-check">
                              {selected ? (
                                <Check size={17} />
                              ) : (
                                <Plus size={17} />
                              )}
                            </div>
                          </motion.button>
                        );
                      })}
                    </div>

                    {!filteredExhibits.length && (
                      <p className="mtr-selection-empty">
                        No matching exhibits found.
                      </p>
                    )}
                  </section>
                </div>

                {/* Form Footer */}

                <div className="mtr-modal-footer">
                  <span>
                    {form.exhibits.length} exhibits
                    {" · "}
                    {estimatedDuration} min
                  </span>

                  <div>
                    <button
                      type="button"
                      className="mtr-secondary"
                      disabled={saving}
                      onClick={() => setModal(false)}
                    >
                      Cancel
                    </button>

                    <button
                      type="submit"
                      className="mtr-primary"
                      disabled={
                        saving ||
                        !form.name.trim() ||
                        (!editing && !form.userId) ||
                        !form.exhibits.length
                      }
                    >
                      {saving ? (
                        <RefreshCw
                          size={17}
                          className="mtr-spin"
                        />
                      ) : (
                        <Save size={17} />
                      )}

                      {saving
                        ? "Saving..."
                        : editing
                        ? "Update Tour"
                        : "Create Tour"}
                    </button>
                  </div>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Delete Confirmation */}

      <AnimatePresence>
        {deleteTarget && (
          <motion.div
            className="mtr-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              className="mtr-modal mtr-small-modal"
              role="alertdialog"
              aria-modal="true"
              aria-label="Confirm tour deletion"
              initial={
                reduceMotion
                  ? false
                  : { scale: 0.95 }
              }
              animate={{ scale: 1 }}
            >
              <div className="mtr-delete-content">
                <div className="mtr-warning-icon">
                  <AlertTriangle size={34} />
                </div>

                <h2>Delete Museum Tour?</h2>

                <strong>
                  {deleteTarget.name ||
                    deleteTarget.title}
                </strong>

                <p>
                  This tour will be permanently
                  removed from{" "}
                  {deleteTarget.visitorName ||
                    "the visitor"}
                  's saved tours.
                </p>

                <small>
                  Individual exhibits will not
                  be deleted from the museum.
                </small>
              </div>

              <div className="mtr-modal-footer">
                <div>
                  <button
                    autoFocus
                    className="mtr-secondary"
                    disabled={deleting}
                    onClick={() =>
                      setDeleteTarget(null)
                    }
                  >
                    Cancel
                  </button>

                  <button
                    className="mtr-danger"
                    disabled={deleting}
                    onClick={deleteTour}
                  >
                    <Trash2 size={17} />

                    {deleting
                      ? "Deleting..."
                      : "Delete Tour"}
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
