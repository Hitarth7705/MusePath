
import React, {
  useEffect,
  useMemo,
  useState,
  useRef,
} from "react";

import {
  motion,
  AnimatePresence,
  useReducedMotion,
} from "framer-motion";

import {
  Landmark,
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  Star,
  Headphones,
  Layers,
  Clock,
  MapPin,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Image as ImageIcon,
  AlertTriangle,
  Save,
  Eye,
  BookOpen,
  Sparkles,
  Filter,
  LayoutGrid,
  List,
  ArrowUpRight,
  CreditCard,
} from "lucide-react";

import { Link } from "react-router-dom";
import toast from "react-hot-toast";

import adminApi from "./adminApi";
import "./ManageExhibits.css";

// ========================================
// Default Categories
// ========================================

const DEFAULT_CATEGORIES = [
  "Ancient History",
  "Modern Art",
  "Indian Heritage",
  "Natural History",
  "Science & Technology",
  "World Culture",
  "Sculpture",
  "Astronomy",
];

// ========================================
// Initial Form
// ========================================

const INITIAL_FORM = {
  title: "",
  code: "",
  subtitle: "",
  category: "",
  era: "",
  location: "",
  duration: 5,
  image: "",
  description: "",
  story: "",
  audioText: "",
  highlights: "",
  featured: false,
  price: 0,
  isPaid: false,
};

const PAGE_SIZE = 8;

const formatPrice = (price) =>
  `₹${Number(price || 0).toFixed(2)}`;

// ========================================
// Image Preview
// ========================================

function ExhibitPreview({
  src,
  alt,
  className = "",
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  return (
    <div className={`mex-image ${className}`}>
      {src && !failed ? (
        <img
          src={src}
          alt={alt || "Museum exhibit"}
          loading="lazy"
          onError={() => setFailed(true)}
        />
      ) : (
        <div className="mex-image-fallback">
          <Landmark size={32} strokeWidth={1.4} />
        </div>
      )}
    </div>
  );
}

// ========================================
// Reusable Dialog
// ========================================

function Modal({
  title,
  subtitle,
  onClose,
  busy,
  children,
  small = false,
}) {
  const dialogRef = useRef(null);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const previousFocus = document.activeElement;
    const previousOverflow =
      document.body.style.overflow;

    document.body.style.overflow = "hidden";
    dialogRef.current?.focus();

    return () => {
      document.body.style.overflow =
        previousOverflow;

      previousFocus?.focus();
    };
  }, []);

  function handleKeyDown(event) {
    if (event.key === "Escape" && !busy) {
      onClose();
    }

    if (event.key === "Tab") {
      const elements =
        dialogRef.current?.querySelectorAll(
          'button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), a[href]'
        );

      if (!elements?.length) return;

      const first = elements[0];
      const last = elements[elements.length - 1];

      if (
        event.shiftKey &&
        (
          document.activeElement === first ||
          document.activeElement === dialogRef.current
        )
      ) {
        event.preventDefault();
        last.focus();
      } else if (
        !event.shiftKey &&
        document.activeElement === last
      ) {
        event.preventDefault();
        first.focus();
      }
    }
  }

  return (
    <motion.div
      className="mex-modal-overlay"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onMouseDown={(event) => {
        if (
          event.target === event.currentTarget &&
          !busy
        ) {
          onClose();
        }
      }}
    >
      <motion.div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onKeyDown={handleKeyDown}
        className={`mex-modal ${
          small ? "mex-modal-small" : ""
        }`}
        initial={
          reduceMotion
            ? false
            : { opacity: 0, scale: 0.95, y: 25 }
        }
        animate={{
          opacity: 1,
          scale: 1,
          y: 0,
        }}
        exit={
          reduceMotion
            ? { opacity: 0 }
            : {
                opacity: 0,
                scale: 0.95,
                y: 25,
              }
        }
      >
        <div className="mex-modal-header">
          <div>
            <h2>{title}</h2>
            <p>{subtitle}</p>
          </div>

          <button
            type="button"
            className="mex-icon-button"
            aria-label="Close dialog"
            disabled={busy}
            onClick={onClose}
          >
            <X size={22} />
          </button>
        </div>

        {children}
      </motion.div>
    </motion.div>
  );
}

// ========================================
// Main Component
// ========================================

export default function ManageExhibits() {
  const [items, setItems] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");

  const [featuredFilter, setFeaturedFilter] =
    useState("All");

  const [sort, setSort] = useState("newest");
  const [view, setView] = useState("table");
  const [page, setPage] = useState(1);

  const [reloadKey, setReloadKey] = useState(0);

  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState(null);

  const [deleteTarget, setDeleteTarget] =
    useState(null);

  const [form, setForm] = useState(INITIAL_FORM);

  const reduceMotion = useReducedMotion();

  // ========================================
  // Load Exhibits
  // ========================================

  useEffect(() => {
    const controller = new AbortController();

    async function loadExhibits() {
      setLoading(true);
      setError("");

      try {
        const { data } = await adminApi.get(
          "/exhibits",
          {
            signal: controller.signal,
          }
        );

        if (!Array.isArray(data)) {
          throw new Error(
            "Unexpected exhibit response"
          );
        }

        if (!controller.signal.aborted) {
          setItems(data);
        }
      } catch (err) {
        if (controller.signal.aborted) return;

        setError(
          err.response?.data?.message ||
            "Unable to load exhibits."
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadExhibits();

    return () => controller.abort();
  }, [reloadKey]);

  // ========================================
  // Dynamic Categories
  // ========================================

  const categories = useMemo(() => {
    return [
      ...new Set(
        items
          .map((item) => item.category)
          .filter(Boolean)
      ),
    ].sort();
  }, [items]);

  const formCategories = useMemo(() => {
    return [
      ...new Set([
        ...DEFAULT_CATEGORIES,
        ...categories,
      ]),
    ].sort();
  }, [categories]);

  // ========================================
  // Collection Statistics
  // ========================================

  const featuredCount = items.filter(
    (item) => item.featured
  ).length;

  const audioCount = items.filter(
    (item) =>
      item.audioText?.trim() || item.audio
  ).length;

  const paidCount = items.filter(
    (item) =>
      item.isPaid &&
      Number(item.price) > 0
  ).length;

  const statistics = [
    {
      title: "Total Exhibits",
      value: items.length,
      icon: Landmark,
      color: "#101C2C",
      background: "#F1E8D6",
    },
    {
      title: "Categories",
      value: categories.length,
      icon: Layers,
      color: "#34465A",
      background: "#E8EDF1",
    },
    {
      title: "Featured Exhibits",
      value: featuredCount,
      icon: Star,
      color: "#d97706",
      background: "#fff7ed",
    },
    {
      title: "Paid Exhibits",
      value: paidCount,
      icon: CreditCard,
      color: "#6d28d9",
      background: "#f3e8ff",
    },
  ];

  // ========================================
  // Search, Filter and Sort
  // ========================================

  const filteredItems = useMemo(() => {
    const query = search.trim().toLowerCase();

    const result = items.filter((item) => {
      const searchable = [
        item.title,
        item.code,
        item.subtitle,
        item.category,
        item.description,
        item.era,
        item.location,
        ...(item.highlights || []),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      const matchesSearch =
        searchable.includes(query);

      const matchesCategory =
        category === "All" ||
        item.category === category;

      const matchesFeatured =
        featuredFilter === "All" ||
        (
          featuredFilter === "Featured" &&
          item.featured
        ) ||
        (
          featuredFilter === "Standard" &&
          !item.featured
        );

      return (
        matchesSearch &&
        matchesCategory &&
        matchesFeatured
      );
    });

    return result.sort((a, b) => {
      switch (sort) {
        case "name-asc":
          return (a.title || "").localeCompare(
            b.title || ""
          );

        case "name-desc":
          return (b.title || "").localeCompare(
            a.title || ""
          );

        case "code":
          return (a.code || "").localeCompare(
            b.code || ""
          );

        case "duration":
          return (
            (a.duration || 0) -
            (b.duration || 0)
          );

        case "featured":
          return (
            Number(Boolean(b.featured)) -
              Number(Boolean(a.featured)) ||
            (a.title || "").localeCompare(
              b.title || ""
            )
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
    items,
    search,
    category,
    featuredFilter,
    sort,
  ]);

  // ========================================
  // Pagination
  // ========================================

  const totalPages = Math.max(
    1,
    Math.ceil(filteredItems.length / PAGE_SIZE)
  );

  const currentPage = Math.min(
    page,
    totalPages
  );

  const startIndex =
    (currentPage - 1) * PAGE_SIZE;

  const visibleItems = filteredItems.slice(
    startIndex,
    startIndex + PAGE_SIZE
  );

  useEffect(() => {
    setPage(1);
  }, [search, category, featuredFilter, sort]);

  useEffect(() => {
    setPage((previous) =>
      Math.min(previous, totalPages)
    );
  }, [totalPages]);

  // ========================================
  // Reset Filters
  // ========================================

  function resetFilters() {
    setSearch("");
    setCategory("All");
    setFeaturedFilter("All");
    setSort("newest");
    setPage(1);
  }

  // ========================================
  // Open Add/Edit Form
  // ========================================

  function openForm(item = null) {
    setEditing(item);

    if (item) {
      setForm({
        title: item.title || "",
        code: item.code || "",
        subtitle: item.subtitle || "",
        category: item.category || "",
        era: item.era || "",
        location: item.location || "",
        duration: item.duration ?? 5,
        image: item.image || "",
        description: item.description || "",
        story: item.story || "",
        audioText: item.audioText || "",

        highlights: Array.isArray(item.highlights)
          ? item.highlights.join("\n")
          : "",

        featured: Boolean(item.featured),
        price: item.price ?? 0,
        isPaid: Boolean(item.isPaid),
      });
    } else {
      setForm({ ...INITIAL_FORM });
    }

    setModal(true);
  }

  function updateField(name, value) {
    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  // ========================================
  // Save Exhibit
  // ========================================

  async function saveExhibit(event) {
    event.preventDefault();

    if (saving) return;

    if (
      !form.title.trim() ||
      !form.code.trim()
    ) {
      toast.error(
        "Exhibit title and code are required."
      );
      return;
    }

    if (!form.description.trim()) {
      toast.error(
        "Please enter a description."
      );
      return;
    }

    const duration = Number(form.duration);

    if (
      !Number.isFinite(duration) ||
      duration < 1
    ) {
      toast.error(
        "Enter a valid visit duration."
      );
      return;
    }

    const price = Number(form.price);

    if (
      !Number.isFinite(price) ||
      price < 0 ||
      Math.round(price * 100) !== price * 100
    ) {
      toast.error(
        "Enter a valid price with up to 2 decimal places."
      );
      return;
    }

    if (form.isPaid && price <= 0) {
      toast.error(
        "Enter a price greater than ₹0 for a paid exhibit."
      );
      return;
    }

    const payload = {
      ...form,

      title: form.title.trim(),
      code: form.code.trim().toUpperCase(),
      category: form.category.trim(),

      duration,
      image: form.image.trim(),

      highlights: form.highlights
        .split("\n")
        .map((item) => item.trim())
        .filter(Boolean),

      featured: Boolean(form.featured),
      price,
      isPaid: Boolean(form.isPaid),
    };

    setSaving(true);

    try {
      if (editing) {
        await adminApi.put(
          `/exhibits/${editing._id}`,
          payload
        );

        toast.success(
          "Exhibit updated successfully"
        );
      } else {
        await adminApi.post(
          "/exhibits",
          payload
        );

        toast.success(
          "Exhibit added successfully"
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
          "Unable to save exhibit"
      );
    } finally {
      setSaving(false);
    }
  }

  // ========================================
  // Delete Exhibit
  // ========================================

  async function deleteExhibit() {
    if (!deleteTarget || deleting) return;

    setDeleting(true);

    try {
      await adminApi.delete(
        `/exhibits/${deleteTarget._id}`
      );

      toast.success(
        "Exhibit deleted successfully"
      );

      setDeleteTarget(null);

      setReloadKey(
        (previous) => previous + 1
      );
    } catch (err) {
      toast.error(
        err.response?.data?.message ||
          "Unable to delete exhibit"
      );
    } finally {
      setDeleting(false);
    }
  }

  // ========================================
  // Price Badge
  // ========================================

  function renderPrice(item) {
    const paid =
      Boolean(item.isPaid) &&
      Number(item.price) > 0;

    return (
      <span
        className={`mex-price ${
          paid ? "paid" : "free"
        }`}
      >
        {paid
          ? formatPrice(item.price)
          : "Free"}
      </span>
    );
  }

  // ========================================
  // Exhibit Actions
  // ========================================

  function renderActions(item) {
    return (
      <div className="mex-actions">
        <Link
          to={`/exhibit/${item._id}`}
          className="mex-action mex-view"
          title="View exhibit"
          aria-label={`View ${item.title}`}
        >
          <Eye size={17} />
        </Link>

        <button
          type="button"
          className="mex-action mex-edit"
          title="Edit exhibit"
          aria-label={`Edit ${item.title}`}
          onClick={() => openForm(item)}
        >
          <Pencil size={17} />
        </button>

        <button
          type="button"
          className="mex-action mex-delete"
          title="Delete exhibit"
          aria-label={`Delete ${item.title}`}
          onClick={() => setDeleteTarget(item)}
        >
          <Trash2 size={17} />
        </button>
      </div>
    );
  }

  // ========================================
  // Page Interface
  // ========================================

  return (
    <motion.div
      className="mex-page"
      initial={
        reduceMotion
          ? false
          : { opacity: 0, y: 15 }
      }
      animate={{ opacity: 1, y: 0 }}
    >
      {/* Page Heading */}

      <div className="mex-heading">
        <div>
          <span className="mex-eyebrow">
            <Landmark size={15} />
            COLLECTION MANAGEMENT
          </span>

          <h1>Manage Exhibits</h1>

          <p>
            Organize, preserve and enrich your
            digital museum collection.
          </p>
        </div>

        <div className="mex-heading-actions">
          <button
            className="mex-secondary"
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
                loading ? "mex-spin" : ""
              }
            />
            Refresh
          </button>

          <button
            className="mex-primary"
            onClick={() => openForm()}
          >
            <Plus size={19} />
            Add Exhibit
          </button>
        </div>
      </div>

      {/* Collection Banner */}

      <section className="mex-banner">
        <div>
          <span>
            <Sparkles size={15} />
            DIGITAL COLLECTION
          </span>

          <h2>
            Every artifact has a story.
          </h2>

          <p>
            Create meaningful exhibit experiences
            with historical information, images,
            interesting facts and audio narration.
          </p>
        </div>

        <motion.div
          className="mex-banner-art"
          animate={
            reduceMotion
              ? {}
              : { y: [0, -8, 0] }
          }
          transition={{
            duration: 4,
            repeat: reduceMotion ? 0 : Infinity,
          }}
        >
          <Landmark
            size={100}
            strokeWidth={1}
          />
        </motion.div>
      </section>

      {/* Statistics */}

      <div className="mex-stat-grid">
        {statistics.map((stat, index) => {
          const Icon = stat.icon;

          return (
            <motion.article
              className="mex-stat"
              key={stat.title}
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
                  : index * 0.08,
              }}
              whileHover={
                reduceMotion ? {} : { y: -4 }
              }
            >
              <div className="mex-stat-top">
                <div
                  className="mex-stat-icon"
                  style={{
                    color: stat.color,
                    background: stat.background,
                  }}
                >
                  <Icon size={24} />
                </div>

                <ArrowUpRight size={17} />
              </div>

              <p>{stat.title}</p>

              <h2>
                {loading && !items.length
                  ? "—"
                  : stat.value}
              </h2>

              <small>Collection overview</small>
            </motion.article>
          );
        })}
      </div>

      {/* Main Management Panel */}

      <section className="mex-panel">
        <div className="mex-panel-heading">
          <div>
            <h2>Exhibit Collection</h2>

            <p>
              Search and manage your museum
              artifacts.
            </p>
          </div>

          <div className="mex-view-switch">
            <button
              className={
                view === "table" ? "active" : ""
              }
              aria-label="Table view"
              aria-pressed={view === "table"}
              onClick={() => setView("table")}
            >
              <List size={19} />
            </button>

            <button
              className={
                view === "grid" ? "active" : ""
              }
              aria-label="Grid view"
              aria-pressed={view === "grid"}
              onClick={() => setView("grid")}
            >
              <LayoutGrid size={18} />
            </button>
          </div>
        </div>

        {/* Search and Filters */}

        <div className="mex-toolbar">
          <div className="mex-search">
            <Search size={19} />

            <input
              aria-label="Search exhibits"
              placeholder="Search exhibits..."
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
            aria-label="Filter by category"
            value={category}
            onChange={(event) =>
              setCategory(event.target.value)
            }
          >
            <option value="All">
              All categories
            </option>

            {categories.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter featured exhibits"
            value={featuredFilter}
            onChange={(event) =>
              setFeaturedFilter(event.target.value)
            }
          >
            <option value="All">
              All exhibits
            </option>

            <option value="Featured">
              Featured only
            </option>

            <option value="Standard">
              Standard only
            </option>
          </select>

          <select
            aria-label="Sort exhibits"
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

            <option value="name-asc">
              Name A–Z
            </option>

            <option value="name-desc">
              Name Z–A
            </option>

            <option value="code">
              Exhibit code
            </option>

            <option value="duration">
              Shortest duration
            </option>

            <option value="featured">
              Featured first
            </option>
          </select>

          <button
            className="mex-secondary"
            onClick={resetFilters}
          >
            <Filter size={15} />
            Reset
          </button>
        </div>

        <div
          className="mex-results"
          aria-live="polite"
        >
          {filteredItems.length} exhibits found
        </div>

        {/* Loading State */}

        {loading ? (
          <div
            className="mex-loading"
            role="status"
          >
            {[1, 2, 3, 4, 5].map((item) => (
              <div
                className="mex-skeleton"
                key={item}
              />
            ))}

            <p>Loading museum collection...</p>
          </div>
        ) : error ? (
          <div
            className="mex-empty"
            role="alert"
          >
            <AlertTriangle size={45} />

            <h3>Unable to load exhibits</h3>

            <p>{error}</p>

            <button
              className="mex-primary"
              onClick={() =>
                setReloadKey(
                  (previous) => previous + 1
                )
              }
            >
              <RefreshCw size={17} />
              Try again
            </button>
          </div>
        ) : !visibleItems.length ? (
          <div className="mex-empty">
            <Landmark
              size={55}
              strokeWidth={1}
            />

            <h3>No exhibits found</h3>

            <p>
              Try changing your filters or add
              a new exhibit to your collection.
            </p>

            <button
              className="mex-primary"
              onClick={
                items.length
                  ? resetFilters
                  : () => openForm()
              }
            >
              {items.length
                ? "Clear filters"
                : "Add your first exhibit"}
            </button>
          </div>
        ) : view === "table" ? (
          /* Table View */

          <div className="mex-table-wrapper">
            <table className="mex-table">
              <thead>
                <tr>
                  <th>Exhibit</th>
                  <th>Code</th>
                  <th>Category</th>
                  <th>Location</th>
                  <th>Duration</th>
                  <th>Price</th>
                  <th>Audio</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {visibleItems.map(
                  (item, index) => (
                    <motion.tr
                      key={item._id}
                      initial={
                        reduceMotion
                          ? false
                          : { opacity: 0, y: 7 }
                      }
                      animate={{
                        opacity: 1,
                        y: 0,
                      }}
                      transition={{
                        delay: reduceMotion
                          ? 0
                          : index * 0.035,
                      }}
                    >
                      <td>
                        <div className="mex-table-exhibit">
                          <ExhibitPreview
                            src={item.image}
                            alt={item.title}
                          />

                          <div>
                            <strong>
                              {item.title}
                            </strong>

                            {item.featured ? (
                              <span className="mex-featured">
                                <Star
                                  size={12}
                                  fill="currentColor"
                                />
                                Featured
                              </span>
                            ) : (
                              <small>
                                Standard exhibit
                              </small>
                            )}
                          </div>
                        </div>
                      </td>

                      <td>
                        <span className="mex-code">
                          {item.code}
                        </span>
                      </td>

                      <td>
                        {item.category || "—"}
                      </td>

                      <td>
                        {item.location || "—"}
                      </td>

                      <td>
                        <span className="mex-inline">
                          <Clock size={14} />
                          {item.duration ?? 5} min
                        </span>
                      </td>

                      <td>
                        {renderPrice(item)}
                      </td>

                      <td>
                        <span
                          className={
                            (
                              item.audioText?.trim() ||
                              item.audio
                            )
                              ? "mex-audio available"
                              : "mex-audio unavailable"
                          }
                        >
                          <Headphones size={13} />

                          {(
                            item.audioText?.trim() ||
                            item.audio
                          )
                            ? "Available"
                            : "Missing"}
                        </span>
                      </td>

                      <td>
                        {renderActions(item)}
                      </td>
                    </motion.tr>
                  )
                )}
              </tbody>
            </table>
          </div>
        ) : (
          /* Grid View */

          <div className="mex-card-grid">
            {visibleItems.map(
              (item, index) => (
                <motion.article
                  className="mex-card"
                  key={item._id}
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
                    reduceMotion ? {} : { y: -4 }
                  }
                >
                  <div className="mex-card-image">
                    <ExhibitPreview
                      src={item.image}
                      alt={item.title}
                    />

                    {item.featured && (
                      <span className="mex-card-badge">
                        <Star size={13} />
                        Featured
                      </span>
                    )}
                  </div>

                  <div className="mex-card-body">
                    <div className="mex-card-meta">
                      <span className="mex-code">
                        {item.code}
                      </span>

                      <span>
                        {item.category}
                      </span>
                    </div>

                    <h3>{item.title}</h3>

                    <p>
                      {item.description ||
                        "No description available."}
                    </p>

                    <div className="mex-card-details">
                      <span>
                        <MapPin size={15} />
                        {item.location || "Not set"}
                      </span>

                      <span>
                        <Clock size={15} />
                        {item.duration ?? 5} min
                      </span>
                    </div>

                    <div className="mex-card-price">
                      {renderPrice(item)}
                    </div>

                    <div className="mex-card-footer">
                      <span
                        className={
                          (
                            item.audioText?.trim() ||
                            item.audio
                          )
                            ? "mex-audio available"
                            : "mex-audio unavailable"
                        }
                      >
                        <Headphones size={14} />

                        {(
                          item.audioText?.trim() ||
                          item.audio
                        )
                          ? "Audio ready"
                          : "No audio"}
                      </span>

                      {renderActions(item)}
                    </div>
                  </div>
                </motion.article>
              )
            )}
          </div>
        )}

        {/* Pagination */}

        {!loading &&
          !error &&
          filteredItems.length > 0 && (
            <div className="mex-pagination">
              <p>
                Showing {startIndex + 1}–
                {Math.min(
                  startIndex + PAGE_SIZE,
                  filteredItems.length
                )}{" "}
                of {filteredItems.length} exhibits
              </p>

              <div className="mex-page-buttons">
                <button
                  aria-label="Previous page"
                  disabled={currentPage === 1}
                  onClick={() =>
                    setPage(currentPage - 1)
                  }
                >
                  <ChevronLeft size={18} />
                </button>

                {Array.from(
                  { length: totalPages },
                  (_, index) => index + 1
                )
                  .filter(
                    (number) =>
                      number === 1 ||
                      number === totalPages ||
                      Math.abs(
                        number - currentPage
                      ) <= 1
                  )
                  .map((number) => (
                    <button
                      key={number}
                      className={
                        currentPage === number
                          ? "active"
                          : ""
                      }
                      aria-current={
                        currentPage === number
                          ? "page"
                          : undefined
                      }
                      onClick={() =>
                        setPage(number)
                      }
                    >
                      {number}
                    </button>
                  ))}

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

      {/* Collection Tips */}

      <section className="mex-tips">
        <div className="mex-tip-icon">
          <BookOpen size={25} />
        </div>

        <div>
          <h3>
            Create better exhibit experiences
          </h3>

          <p>
            Use unique exhibit codes, clear
            photographs, accurate historical
            descriptions and audio narration to
            make your collection more accessible
            and informative.
          </p>
        </div>
      </section>

      {/* Add/Edit Modal */}

      <AnimatePresence>
        {modal && (
          <Modal
            title={
              editing
                ? "Edit Exhibit"
                : "Add New Exhibit"
            }
            subtitle={
              editing
                ? "Update your exhibit information."
                : "Create a new museum experience."
            }
            busy={saving}
            onClose={() => setModal(false)}
          >
            <form
              className="mex-form"
              aria-busy={saving}
              onSubmit={saveExhibit}
            >
              <div className="mex-form-content">
                {/* Basic Information */}

                <div className="mex-form-section">
                  <h3>
                    <Landmark size={19} />
                    Basic Information
                  </h3>

                  <div className="mex-form-grid">
                    <label>
                      Exhibit Title *

                      <input
                        required
                        value={form.title}
                        placeholder="Egyptian Sarcophagus"
                        onChange={(event) =>
                          updateField(
                            "title",
                            event.target.value
                          )
                        }
                      />
                    </label>

                    <label>
                      Exhibit Code *

                      <input
                        required
                        value={form.code}
                        placeholder="MP-125"
                        onChange={(event) =>
                          updateField(
                            "code",
                            event.target.value.toUpperCase()
                          )
                        }
                      />
                    </label>

                    <label className="mex-full">
                      Subtitle

                      <input
                        value={form.subtitle}
                        placeholder="A journey into ancient Egypt"
                        onChange={(event) =>
                          updateField(
                            "subtitle",
                            event.target.value
                          )
                        }
                      />
                    </label>

                    <label>
                      Category

                      <input
                        list="mex-category-list"
                        value={form.category}
                        placeholder="Select or enter category"
                        onChange={(event) =>
                          updateField(
                            "category",
                            event.target.value
                          )
                        }
                      />

                      <datalist id="mex-category-list">
                        {formCategories.map(
                          (item) => (
                            <option
                              key={item}
                              value={item}
                            />
                          )
                        )}
                      </datalist>
                    </label>

                    <label>
                      Historical Period

                      <input
                        value={form.era}
                        placeholder="Ancient Egypt"
                        onChange={(event) =>
                          updateField(
                            "era",
                            event.target.value
                          )
                        }
                      />
                    </label>

                    <label>
                      Museum Location

                      <input
                        value={form.location}
                        placeholder="Gallery A"
                        onChange={(event) =>
                          updateField(
                            "location",
                            event.target.value
                          )
                        }
                      />
                    </label>

                    <label>
                      Visit Duration (minutes)

                      <input
                        type="number"
                        min="1"
                        step="1"
                        required
                        value={form.duration}
                        onChange={(event) =>
                          updateField(
                            "duration",
                            event.target.value
                          )
                        }
                      />
                    </label>

                    <label>
                      Exhibit Price (₹)

                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={form.price}
                        placeholder="0.00"
                        onChange={(event) =>
                          updateField(
                            "price",
                            event.target.value
                          )
                        }
                      />

                      <small>
                        Enter the visitor access price.
                      </small>
                    </label>
                  </div>
                </div>

                {/* Exhibit Image */}

                <div className="mex-form-section">
                  <h3>
                    <ImageIcon size={19} />
                    Exhibit Image
                  </h3>

                  <label>
                    Image URL or Local Path

                    <input
                      type="text"
                      value={form.image}
                      placeholder="/images/exhibit.jpg"
                      onChange={(event) =>
                        updateField(
                          "image",
                          event.target.value
                        )
                      }
                    />

                    <small>
                      Supports external image URLs
                      and local public image paths.
                    </small>
                  </label>

                  <div className="mex-form-preview">
                    <ExhibitPreview
                      src={form.image}
                      alt={form.title}
                    />

                    <span>Live image preview</span>
                  </div>
                </div>

                {/* Historical Information */}

                <div className="mex-form-section">
                  <h3>
                    <BookOpen size={19} />
                    Historical Information
                  </h3>

                  <label>
                    Description *

                    <textarea
                      required
                      rows={4}
                      value={form.description}
                      placeholder="Write a short introduction..."
                      onChange={(event) =>
                        updateField(
                          "description",
                          event.target.value
                        )
                      }
                    />
                  </label>

                  <label>
                    Detailed Historical Story

                    <textarea
                      rows={6}
                      value={form.story}
                      placeholder="Explain the history, origin and cultural significance..."
                      onChange={(event) =>
                        updateField(
                          "story",
                          event.target.value
                        )
                      }
                    />
                  </label>

                  <label>
                    Interesting Facts / Highlights

                    <textarea
                      rows={5}
                      value={form.highlights}
                      placeholder="Enter one interesting fact per line"
                      onChange={(event) =>
                        updateField(
                          "highlights",
                          event.target.value
                        )
                      }
                    />

                    <small>
                      Each line will become a
                      separate highlight.
                    </small>
                  </label>
                </div>

                {/* Audio Guide */}

                <div className="mex-form-section">
                  <h3>
                    <Headphones size={19} />
                    Audio Guide
                  </h3>

                  <label>
                    Audio Narration Text

                    <textarea
                      rows={6}
                      value={form.audioText}
                      placeholder="Welcome to this exhibit. Today we will explore..."
                      onChange={(event) =>
                        updateField(
                          "audioText",
                          event.target.value
                        )
                      }
                    />

                    <small>
                      {
                        form.audioText
                          .trim()
                          .split(/\s+/)
                          .filter(Boolean).length
                      }{" "}
                      words · Used by the exhibit
                      text-to-speech guide.
                    </small>
                  </label>
                </div>

                {/* Paid Exhibit Setting */}

                <div className="mex-feature-setting">
                  <div className="mex-feature-icon">
                    <CreditCard size={25} />
                  </div>

                  <div>
                    <h4>Paid Exhibit</h4>

                    <p>
                      Enable this if visitors must pay
                      to access this exhibit.
                    </p>
                  </div>

                  <label className="mex-toggle">
                    <input
                      type="checkbox"
                      aria-label="Paid exhibit"
                      checked={Boolean(form.isPaid)}
                      onChange={(event) =>
                        updateField(
                          "isPaid",
                          event.target.checked
                        )
                      }
                    />

                    <span />
                  </label>
                </div>

                {/* Featured Setting */}

                <div className="mex-feature-setting">
                  <div className="mex-feature-icon">
                    <Star size={25} />
                  </div>

                  <div>
                    <h4>Featured Exhibit</h4>

                    <p>
                      Highlight this exhibit in
                      featured collections.
                    </p>
                  </div>

                  <label className="mex-toggle">
                    <input
                      type="checkbox"
                      aria-label="Featured exhibit"
                      checked={form.featured}
                      onChange={(event) =>
                        updateField(
                          "featured",
                          event.target.checked
                        )
                      }
                    />

                    <span />
                  </label>
                </div>
              </div>

              {/* Modal Footer */}

              <div className="mex-modal-footer">
                <button
                  type="button"
                  className="mex-secondary"
                  disabled={saving}
                  onClick={() => setModal(false)}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="mex-primary"
                  disabled={saving}
                >
                  {saving ? (
                    <RefreshCw
                      size={17}
                      className="mex-spin"
                    />
                  ) : (
                    <Save size={17} />
                  )}

                  {saving
                    ? "Saving..."
                    : editing
                    ? "Update Exhibit"
                    : "Create Exhibit"}
                </button>
              </div>
            </form>
          </Modal>
        )}
      </AnimatePresence>

      {/* Delete Confirmation */}

      <AnimatePresence>
        {deleteTarget && (
          <Modal
            title="Delete Exhibit"
            subtitle="This action cannot be undone."
            small
            busy={deleting}
            onClose={() => setDeleteTarget(null)}
          >
            <div className="mex-delete-content">
              <div className="mex-delete-warning-icon">
                <AlertTriangle size={34} />
              </div>

              <h3>
                Delete {deleteTarget.title}?
              </h3>

              <p>
                Exhibit code: {deleteTarget.code}
              </p>

              <div className="mex-delete-warning">
                Deleting this exhibit will also
                remove its associated feedback
                and remove it from visitor
                favorites and saved tours.
              </div>
            </div>

            <div className="mex-modal-footer">
              <button
                className="mex-secondary"
                disabled={deleting}
                onClick={() =>
                  setDeleteTarget(null)
                }
              >
                Cancel
              </button>

              <button
                className="mex-danger"
                disabled={deleting}
                onClick={deleteExhibit}
              >
                <Trash2 size={17} />

                {deleting
                  ? "Deleting..."
                  : "Delete Permanently"}
              </button>
            </div>
          </Modal>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
