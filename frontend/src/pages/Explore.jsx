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
  Search,
  SlidersHorizontal,
  LayoutGrid,
  List,
  Landmark,
  Palette,
  Globe,
  Telescope,
  Cpu,
  Gem,
  Leaf,
  Sparkles,
  Clock,
  Layers,
  X,
  RefreshCw,
  SearchX,
  ArrowUpRight,
  BookOpen,
  Compass,
  Headphones,
} from "lucide-react";

import { Link, useNavigate } from "react-router-dom";

import { api, useApp } from "../context/AppContext";
import ExhibitCard from "../components/ExhibitCard";

import "./Explore.css";

// ========================================
// Category Configuration
// ========================================

const categoryIcons = {
  All: Layers,
  Art: Palette,
  History: Landmark,
  Science: Telescope,
  Technology: Cpu,
  Nature: Leaf,
  "Ancient History": Landmark,
  "Modern Art": Palette,
  "Indian Heritage": Gem,
  "Natural History": Leaf,
  "Science & Technology": Cpu,
  "World Culture": Globe,
  Sculpture: Landmark,
  Astronomy: Telescope,
};

// ========================================
// Collection Descriptions
// ========================================

const collectionDescriptions = {
  All:
    "Discover remarkable objects, fascinating stories and cultural treasures from across the world.",

  "Ancient History":
    "Journey through ancient civilizations and discover the traditions that shaped humanity.",

  "Modern Art":
    "Explore creativity, imagination and artistic expression through modern masterpieces.",

  "Indian Heritage":
    "Discover India's rich cultural traditions, craftsmanship and historical achievements.",

  "Natural History":
    "Travel through Earth's remarkable history and discover the wonders of the natural world.",

  "Science & Technology":
    "Explore the inventions and discoveries that transformed human civilization.",

  "World Culture":
    "Experience artistic traditions and cultural stories from communities around the world.",

  Sculpture:
    "Discover the extraordinary craftsmanship behind historical and contemporary sculptures.",

  Astronomy:
    "Journey beyond Earth and explore humanity's understanding of the universe.",
};

// ========================================
// Animation Configuration
// ========================================

const containerVariants = {
  hidden: {},

  visible: {
    transition: {
      staggerChildren: 0.06,
    },
  },
};

const cardVariants = {
  hidden: {
    opacity: 0,
    y: 25,
    scale: 0.97,
  },

  visible: {
    opacity: 1,
    y: 0,
    scale: 1,

    transition: {
      duration: 0.4,
    },
  },
};

// ========================================
// Main Explore Component
// ========================================

export default function Explore() {
  const { user } = useApp();
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();

  const [items, setItems] = useState([]);

  // Paid exhibit booking selection
  const [selectedExhibits, setSelectedExhibits] = useState([]);

  const toggleExhibitSelection = (item) => {
    setSelectedExhibits((previous) =>
      previous.some((exhibit) => exhibit._id === item._id)
        ? previous.filter((exhibit) => exhibit._id !== item._id)
        : [...previous, item]
    );
  };

  // Exhibit prices are stored in rupees. Convert to paise for exact totals.
  const selectedTotal = selectedExhibits.reduce(
    (total, exhibit) => total + Math.round(Number(exhibit.price) * 100),
    0
  );

  const [q, setQ] = useState("");

  const [category, setCategory] =
    useState("All");

  const [sortBy, setSortBy] =
    useState("featured");

  const [viewMode, setViewMode] =
    useState("grid");

  const [featuredOnly, setFeaturedOnly] =
    useState(false);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  const [reloadKey, setReloadKey] =
    useState(0);

  // ========================================
  // Fetch Exhibits from MongoDB API
  // ========================================

  useEffect(() => {
    const controller = new AbortController();

    async function loadExhibits() {
      try {
        setLoading(true);
        setError("");

        const response = await api.get("/exhibits", {
          signal: controller.signal,
        });

        if (!controller.signal.aborted) {
          if (!Array.isArray(response.data)) {
            throw new Error("Invalid exhibit response");
          }

          setItems(response.data);
        }
      } catch (error) {
        if (
          controller.signal.aborted ||
          error.code === "ERR_CANCELED"
        ) {
          return;
        }

        console.error(
          "MusePath exhibit loading error:",
          error
        );

        setError(
          error.response?.data?.message ||
          error.message ||
          "Unable to load exhibits."
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadExhibits();

    return () => {
      controller.abort();
    };
  }, [reloadKey]);

  // ========================================
  // Dynamic Categories
  // ========================================

  const categories = useMemo(() => {
    return [
      "All",

      ...new Set(
        items
          .map((item) => item.category)
          .filter(Boolean)
          .sort((a, b) => a.localeCompare(b))
      ),
    ];
  }, [items]);

  // ========================================
  // Category Counts
  // ========================================

  const categoryCounts = useMemo(() => {
    const counts = {
      All: items.length,
    };

    items.forEach((item) => {
      if (item.category) {
        counts[item.category] =
          (counts[item.category] || 0) + 1;
      }
    });

    return counts;
  }, [items]);

  // ========================================
  // Collection Statistics
  // ========================================

  const stats = useMemo(() => {
    return {
      exhibits: items.length,

      categories: categories.length - 1,

      featured: items.filter(
        (item) => item.featured
      ).length,

      audioGuides: items.filter(
        (item) => item.audioText?.trim()
      ).length,
    };
  }, [items, categories]);

  // ========================================
  // Search, Filter and Sort
  // ========================================

  const filteredItems = useMemo(() => {
    let result = [...items];

    const keyword = q.trim().toLowerCase();

    if (keyword) {
      result = result.filter((item) => {
        const searchableText = [
          item.title,
          item.subtitle,
          item.code,
          item.category,
          item.era,
          item.location,
          item.description,
          item.story,
          ...(item.highlights || []),
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();

        return searchableText.includes(
          keyword
        );
      });
    }

    if (category !== "All") {
      result = result.filter(
        (item) =>
          item.category === category
      );
    }

    if (featuredOnly) {
      result = result.filter(
        (item) => item.featured
      );
    }

    switch (sortBy) {
      case "name-asc":
        result.sort((a, b) =>
          (a.title || "").localeCompare(
            b.title || ""
          )
        );
        break;

      case "name-desc":
        result.sort((a, b) =>
          (b.title || "").localeCompare(
            a.title || ""
          )
        );
        break;

      case "duration-asc":
        result.sort(
          (a, b) =>
            (a.duration || 0) -
            (b.duration || 0)
        );
        break;

      case "duration-desc":
        result.sort(
          (a, b) =>
            (b.duration || 0) -
            (a.duration || 0)
        );
        break;

      case "newest":
        result.sort(
          (a, b) =>
            new Date(b.createdAt || 0) -
            new Date(a.createdAt || 0)
        );
        break;

      case "featured":
      default:
        result.sort(
          (a, b) =>
            Number(Boolean(b.featured)) -
              Number(Boolean(a.featured)) ||
            (a.title || "").localeCompare(
              b.title || ""
            )
        );
        break;
    }

    return result;
  }, [
    items,
    q,
    category,
    featuredOnly,
    sortBy,
  ]);

  // ========================================
  // Reset All Filters
  // ========================================

  const resetFilters = () => {
    setQ("");
    setCategory("All");
    setFeaturedOnly(false);
    setSortBy("featured");
  };

  const hasFilters =
    q.trim() !== "" ||
    category !== "All" ||
    featuredOnly ||
    sortBy !== "featured";

  const statistics = [
    {
      icon: Landmark,
      label: "Museum Exhibits",
      value: stats.exhibits,
    },
    {
      icon: Layers,
      label: "Collections",
      value: stats.categories,
    },
    {
      icon: Sparkles,
      label: "Featured Exhibits",
      value: stats.featured,
    },
    {
      icon: Headphones,
      label: "Audio Guide Texts",
      value: stats.audioGuides,
    },
  ];

  return (
    <div className="page-pad shell mp-explore">

      {/* ========================================
          Page Header
      ======================================== */}

      <section className="mp-heritage-hero" aria-labelledby="mp-hero-title">
        <div className="mp-hero-photo" aria-hidden="true" />
        <div className="mp-hero-ring" aria-hidden="true" />
        <motion.div className="mp-hero-copy" variants={containerVariants} initial="hidden" animate="visible">
          <motion.p variants={cardVariants} className="mp-hero-kicker">ART / HISTORY / CULTURE</motion.p>
          <motion.h1 variants={cardVariants} id="mp-hero-title">Discover the past.<br/><em>Experience its story.</em></motion.h1>
          <motion.p variants={cardVariants}>A world of extraordinary objects, timeless masterpieces and remarkable human discoveries awaits.</motion.p>
          <motion.div variants={cardVariants} className="mp-hero-actions">
            <a href="#mp-collection" className="mp-hero-primary">Explore collection <ArrowUpRight size={18}/></a>
            <Link to={user ? "/scan" : "/login"} className="mp-hero-secondary">{user ? "Scan an exhibit" : "Sign in to scan"} <ArrowUpRight size={18}/></Link>
          </motion.div>
        </motion.div>
        <span className="mp-hero-index" aria-hidden="true">01 / DISCOVER</span>
      </section>

      {/* ========================================
          Collection Statistics
      ======================================== */}

      <motion.div
        className="mp-explore-stats"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >

        {statistics.map((stat) => {
          const Icon = stat.icon;

          return (
            <motion.div
              key={stat.label}
              className="mp-explore-stat"
              variants={cardVariants}
              whileHover={{ y: -5 }}
            >

              <div className="mp-stat-icon">
                <Icon size={25} />
              </div>

              <div>
                <strong>
                  {loading || error
                    ? "—"
                    : stat.value}
                </strong>

                <span>{stat.label}</span>
              </div>

            </motion.div>
          );
        })}

      </motion.div>

      {/* ========================================
          Collection Introduction
      ======================================== */}

      <motion.section
        className="mp-explore-intro"
        initial={{
          opacity: 0,
          scale: 0.98,
        }}
        animate={{
          opacity: 1,
          scale: 1,
        }}
      >

        <div className="mp-intro-content">

          <span className="mp-intro-label">
            <Compass size={16} />
            DISCOVER SOMETHING NEW
          </span>

          <h2>
            History, art and discovery
            <br />
            in one extraordinary collection.
          </h2>

          <p>
            Explore cultural treasures,
            scientific discoveries and artistic
            achievements. Every exhibit offers
            a unique story waiting to be
            discovered.
          </p>

          <Link
            to={user ? "/scan" : "/login"}
            className="mp-explore-cta"
          >
            {user ? "Scan an exhibit" : "Sign in to scan"}
            <ArrowUpRight size={17} />
          </Link>

        </div>

        <motion.div
          className="mp-intro-decoration"
          animate={{
            y: reduceMotion ? 0 : [0, -10, 0],
          }}
          transition={{
            duration: 5,
            repeat: reduceMotion ? 0 : Infinity,
            ease: "easeInOut",
          }}
          aria-hidden="true"
        >
          <Landmark
            size={130}
            strokeWidth={0.9}
          />
        </motion.div>

      </motion.section>

      {/* ========================================
          Search and Filter Panel
      ======================================== */}

      <section className="mp-filter-panel" id="mp-collection">

        <div className="mp-filter-heading">

          <div>
            <h2>Find your next discovery</h2>

            <p>
              Search and filter the museum
              collection.
            </p>
          </div>

          <SlidersHorizontal size={22} />

        </div>

        <div className="mp-search-row">

          <div className="mp-explore-search">

            <Search size={21} />

            <input
              type="search"
              aria-label="Search museum exhibits"
              placeholder="Search exhibits, stories, eras or codes..."
              value={q}
              onChange={(e) =>
                setQ(e.target.value)
              }
            />

            {q && (
              <button
                type="button"
                className="mp-clear-search"
                aria-label="Clear search"
                onClick={() => setQ("")}
              >
                <X size={18} />
              </button>
            )}

          </div>

          <select
            className="mp-sort-select"
            aria-label="Sort exhibits"
            value={sortBy}
            onChange={(e) =>
              setSortBy(e.target.value)
            }
          >
            <option value="featured">
              Featured first
            </option>

            <option value="name-asc">
              Name: A–Z
            </option>

            <option value="name-desc">
              Name: Z–A
            </option>

            <option value="duration-asc">
              Shortest duration
            </option>

            <option value="duration-desc">
              Longest duration
            </option>

            <option value="newest">
              Recently added
            </option>

          </select>

        </div>

        {/* Dynamic Category Buttons */}

        <div className="mp-category-heading">
          Browse by collection
        </div>

        <div className="mp-category-filters">

          {categories.map((item) => {
            const Icon =
              categoryIcons[item] ||
              Landmark;

            return (
              <motion.button
                key={item}
                type="button"
                whileTap={{ scale: 0.96 }}
                aria-pressed={
                  category === item
                }
                className={
                  category === item
                    ? "mp-category-button active"
                    : "mp-category-button"
                }
                onClick={() =>
                  setCategory(item)
                }
              >

                <Icon size={17} />

                <span>{item}</span>

                <span className="mp-category-count">
                  {categoryCounts[item] || 0}
                </span>

              </motion.button>
            );
          })}

        </div>

        <div className="mp-filter-bottom">

          <label className="mp-featured-toggle">

            <input
              type="checkbox"
              checked={featuredOnly}
              onChange={(e) =>
                setFeaturedOnly(
                  e.target.checked
                )
              }
            />

            <Sparkles size={17} />

            Featured exhibits only

          </label>

          {hasFilters && (
            <button
              type="button"
              className="mp-reset-button"
              onClick={resetFilters}
            >
              <RefreshCw size={15} />

              Reset filters
            </button>
          )}

        </div>

      </section>

      {/* ========================================
          Selected Collection Information
      ======================================== */}

      <AnimatePresence mode="wait">

        <motion.div
          key={category}
          className="mp-collection-info"
          initial={{
            opacity: 0,
            x: -15,
          }}
          animate={{
            opacity: 1,
            x: 0,
          }}
          exit={{
            opacity: 0,
            x: 15,
          }}
          transition={{
            duration: 0.25,
          }}
        >

          <BookOpen size={25} />

          <div>

            <h3>
              {category === "All"
                ? "All Museum Collections"
                : category}
            </h3>

            <p>
              {collectionDescriptions[
                category
              ] ||
                `Discover fascinating exhibits from our ${category} collection.`}
            </p>

          </div>

        </motion.div>

      </AnimatePresence>

      {/* ========================================
          Results and View Controls
      ======================================== */}

      <div className="mp-results-header" aria-live="polite">

        <div>

          <h2>
            {loading
              ? "Loading collection..."
              : error
              ? "Collection unavailable"
              : `${filteredItems.length} ${
                  filteredItems.length === 1
                    ? "exhibit"
                    : "exhibits"
                } to discover`}
          </h2>

          {!loading && !error && (
            <p>
              Showing {filteredItems.length} of{" "}
              {items.length} exhibits
            </p>
          )}

        </div>

        <div className="mp-view-switch">

          <button
            type="button"
            title="Grid view"
            aria-label="Grid view"
            aria-pressed={viewMode === "grid"}
            className={
              viewMode === "grid"
                ? "active"
                : ""
            }
            onClick={() =>
              setViewMode("grid")
            }
          >
            <LayoutGrid size={20} />
          </button>

          <button
            type="button"
            title="List view"
            aria-label="List view"
            aria-pressed={viewMode === "list"}
            className={
              viewMode === "list"
                ? "active"
                : ""
            }
            onClick={() =>
              setViewMode("list")
            }
          >
            <List size={22} />
          </button>

        </div>

      </div>

      {/* ========================================
          Loading Skeleton
      ======================================== */}

      {loading && (

        <div className="mp-explore-grid">

          {Array.from(
            { length: 6 },
            (_, index) => (
              <div
                key={index}
                className="mp-skeleton-card"
              >

                <div className="mp-skeleton-image" />

                <div className="mp-skeleton-body">

                  <div className="mp-skeleton-line short" />

                  <div className="mp-skeleton-line" />

                  <div className="mp-skeleton-line medium" />

                  <div className="mp-skeleton-line short" />

                </div>

              </div>
            )
          )}

        </div>

      )}

      {/* ========================================
          API Error State
      ======================================== */}

      {!loading && error && (

        <div className="mp-explore-empty">

          <div className="mp-empty-icon">
            <RefreshCw size={40} />
          </div>

          <h2>Unable to load collection</h2>

          <p>{error}</p>

          <button
            type="button"
            className="mp-primary-button"
            onClick={() =>
              setReloadKey((prev) => prev + 1)
            }
          >
            <RefreshCw size={17} />

            Try again
          </button>

        </div>

      )}

      {/* ========================================
          Exhibit Cards
      ======================================== */}

      {!loading &&
        !error &&
        filteredItems.length > 0 && (

          <motion.div
            className={
              viewMode === "grid"
                ? "mp-explore-grid"
                : "mp-explore-list"
            }
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            layout
          >

            <AnimatePresence>

              {filteredItems.map((item) => (

                <motion.div
                  key={item._id}
                  className="mp-exhibit-wrapper"
                  variants={cardVariants}
                  initial="hidden"
                  animate="visible"
                  exit={{
                    opacity: 0,
                    scale: 0.95,
                  }}
                  layout="position"
                >

                  <ExhibitCard item={item} />

                  {item.isPaid && Number(item.price) > 0 && (
                    <button
                      type="button"
                      className={`mp-book-exhibit ${
                        selectedExhibits.some(
                          (exhibit) => exhibit._id === item._id
                        )
                          ? "selected"
                          : ""
                      }`}
                      aria-pressed={selectedExhibits.some(
                        (exhibit) => exhibit._id === item._id
                      )}
                      onClick={() => toggleExhibitSelection(item)}
                    >
                      {selectedExhibits.some(
                        (exhibit) => exhibit._id === item._id
                      )
                        ? "✓ Selected"
                        : `Add to booking · ₹${Number(item.price).toFixed(2)}`}
                    </button>
                  )}

                </motion.div>

              ))}

            </AnimatePresence>

          </motion.div>

        )}

      {/* ========================================
          Empty Search Results
      ======================================== */}

      {!loading &&
        !error &&
        filteredItems.length === 0 && (

          <motion.div
            className="mp-explore-empty"
            initial={{
              opacity: 0,
              scale: 0.95,
            }}
            animate={{
              opacity: 1,
              scale: 1,
            }}
          >

            <div className="mp-empty-icon">
              <SearchX size={45} />
            </div>

            <h2>
              No exhibits found
            </h2>

            <p>
              {items.length === 0
                ? "The museum collection is currently empty."
                : "Try a different keyword or collection filter to discover more exhibits."}
            </p>

            {hasFilters && (
              <button
                type="button"
                className="mp-primary-button"
                onClick={resetFilters}
              >
                <RefreshCw size={17} />

                Clear all filters
              </button>
            )}

          </motion.div>

        )}

      {/* ========================================
          Visitor Tips
      ======================================== */}

      <section className="mp-explore-tips">

        <div className="mp-tips-heading">

          <span>
            <Sparkles size={15} />
            MAKE THE MOST OF YOUR VISIT
          </span>

          <h2>
            Discover more with MusePath
          </h2>

        </div>

        <div className="mp-tips-grid">

          <motion.div
            className="mp-tip-card"
            whileHover={{ y: -5 }}
          >

            <Clock size={28} />

            <h3>Take your time</h3>

            <p>
              Every exhibit includes an
              estimated viewing duration to
              help you plan your journey.
            </p>

          </motion.div>

          <motion.div
            className="mp-tip-card"
            whileHover={{ y: -5 }}
          >

            <Headphones size={28} />

            <h3>Listen to the stories</h3>

            <p>
              Discover additional historical
              information through available
              exhibit audio guides.
            </p>

          </motion.div>

          <motion.div
            className="mp-tip-card"
            whileHover={{ y: -5 }}
          >

            <Compass size={28} />

            <h3>Create your own tour</h3>

            <p>
              Add interesting exhibits to
              your tour builder and explore
              at your preferred pace.
            </p>

            <Link to={user?.role === "visitor" ? "/tours" : user?.role === "admin" ? "/admin/dashboard" : "/login"}>
              {user?.role === "visitor" ? "Open tour builder" : user?.role === "admin" ? "Admin dashboard" : "Sign in to build a tour"}
              <ArrowUpRight size={16} />
            </Link>

          </motion.div>

        </div>

      </section>

      {/* ========================================
          Selected Exhibits Booking Summary
      ======================================== */}

      {selectedExhibits.length > 0 && (
        <div className="mp-booking-bar">
          <div>
            <strong>
              {selectedExhibits.length}{" "}
              {selectedExhibits.length === 1 ? "exhibit" : "exhibits"} selected
            </strong>
            <span>
              Total: ₹{(selectedTotal / 100).toFixed(2)}
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              if (user?.role !== "visitor") {
                navigate("/login");
                return;
              }

              navigate("/payment", {
                state: {
                  exhibitIds: selectedExhibits.map((item) => item._id),
                },
              });
            }}
          >
            Continue to payment →
          </button>
        </div>
      )}

    </div>
  );
}
