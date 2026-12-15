import React, {
  useState,
  useMemo,
  useEffect,
} from "react";

import { Link } from "react-router-dom";

import {
  motion,
  AnimatePresence,
  useReducedMotion,
} from "framer-motion";

import {
  Heart,
  ArrowUpRight,
  Search,
  Landmark,
  Clock3,
  Layers,
  Route,
  LayoutGrid,
  List,
  Sparkles,
  Compass,
  BookOpen,
  Lightbulb,
  CheckCircle,
  X,
  SlidersHorizontal,
} from "lucide-react";

import {
  api,
  useApp,
} from "../context/AppContext";

import ExhibitCard from "../components/ExhibitCard";

import "./Favorites.css";

// ========================================
// Animation Configuration
// ========================================

const reveal = {
  hidden: {
    opacity: 0,
    y: 25,
  },

  visible: {
    opacity: 1,
    y: 0,

    transition: {
      duration: 0.4,
    },
  },
};

const stagger = {
  hidden: {},

  visible: {
    transition: {
      staggerChildren: 0.08,
    },
  },
};

// ========================================
// Favorites Page
// ========================================

export default function Favorites() {
  const reduceMotion = useReducedMotion();
  const {
    favorites,
    user,
    builder,
    setBuilder,
    setNotice,
  } = useApp();

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [sort, setSort] = useState("default");
  const [view, setView] = useState("grid");

  const [allExhibits, setAllExhibits] =
    useState([]);

  const [loading, setLoading] = useState(true);

  const [loadError, setLoadError] =
    useState(false);

  const savedExhibits = useMemo(
    () => (favorites || []).filter(Boolean),
    [favorites]
  );

  // ========================================
  // Load Exhibits for Recommendations
  // ========================================

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }

    const controller = new AbortController();

    async function loadExhibits() {
      try {
        setLoading(true);
        setLoadError(false);

        const response = await api.get(
          "/exhibits",
          {
            signal: controller.signal,
          }
        );

        if (controller.signal.aborted) return;

        const data = response.data;

        setAllExhibits(
          Array.isArray(data)
            ? data
            : Array.isArray(data?.exhibits)
            ? data.exhibits
            : []
        );

      } catch {
        if (!controller.signal.aborted) {
          setLoadError(true);
        }

      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadExhibits();

    return () => controller.abort();

  }, [user?.id, user?.role]);

  // ========================================
  // Collection Categories
  // ========================================

  const categories = useMemo(() => {
    return [
      "All",

      ...new Set(
        savedExhibits
          .map((item) => item.category)
          .filter(Boolean)
      ),
    ];
  }, [savedExhibits]);

  useEffect(() => {
    if (!categories.includes(category)) {
      setCategory("All");
    }
  }, [categories, category]);

  // ========================================
  // Collection Statistics
  // ========================================

  const totalDuration = savedExhibits.reduce(
    (total, item) =>
      total + (Number(item.duration) || 0),
    0
  );

  const categoryCount = categories.length - 1;

  const addedToTour = savedExhibits.filter(
    (item) =>
      (builder || []).some(
        (exhibit) => exhibit._id === item._id
      )
  ).length;

  const stats = [
    {
      icon: Heart,
      value: savedExhibits.length,
      label: "Saved exhibits",
    },
    {
      icon: Layers,
      value: categoryCount,
      label: "Collections",
    },
    {
      icon: Clock3,
      value: `${totalDuration} min`,
      label: "Discovery time",
    },
    {
      icon: Route,
      value: addedToTour,
      label: "Added to tour",
    },
  ];

  // ========================================
  // Search, Filter and Sorting
  // ========================================

  const filteredFavorites = useMemo(() => {
    const query = search.trim().toLowerCase();

    let result = savedExhibits.filter((item) => {
      const searchableText = [
        item.title,
        item.subtitle,
        item.category,
        item.era,
        item.location,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      const matchesSearch =
        searchableText.includes(query);

      const matchesCategory =
        category === "All" ||
        item.category === category;

      return matchesSearch && matchesCategory;
    });

    if (sort === "name-asc") {
      result.sort((a, b) =>
        String(a.title || "").localeCompare(
          String(b.title || "")
        )
      );
    }

    if (sort === "name-desc") {
      result.sort((a, b) =>
        String(b.title || "").localeCompare(
          String(a.title || "")
        )
      );
    }

    if (sort === "duration-asc") {
      result.sort(
        (a, b) =>
          (Number(a.duration) || 0) -
          (Number(b.duration) || 0)
      );
    }

    if (sort === "duration-desc") {
      result.sort(
        (a, b) =>
          (Number(b.duration) || 0) -
          (Number(a.duration) || 0)
      );
    }

    return result;

  }, [savedExhibits, search, category, sort]);

  // ========================================
  // Category Distribution
  // ========================================

  const distribution = useMemo(() => {
    const counts = Object.create(null);

    savedExhibits.forEach((item) => {
      const name = item.category || "Other";

      counts[name] = (counts[name] || 0) + 1;
    });

    return Object.entries(counts)
      .map(([name, count]) => ({
        name,
        count,

        percentage: Math.round(
          (count / savedExhibits.length) * 100
        ),
      }))
      .sort((a, b) => b.count - a.count);

  }, [savedExhibits]);

  // ========================================
  // Personalized Recommendations
  // ========================================

  const recommendations = useMemo(() => {
    const favoriteIds = new Set(
      savedExhibits.map((item) => item._id)
    );

    const preferredCategories = new Set(
      savedExhibits
        .map((item) => item.category)
        .filter(Boolean)
    );

    const available = allExhibits.filter(
      (item) =>
        item &&
        item._id &&
        !favoriteIds.has(item._id)
    );

    const matching = available.filter(
      (item) =>
        preferredCategories.has(item.category)
    );

    const others = available.filter(
      (item) =>
        !preferredCategories.has(item.category)
    );

    return [...matching, ...others].slice(0, 3);

  }, [savedExhibits, allExhibits]);

  // ========================================
  // Add Favorites to Tour Builder
  // ========================================

  function addFavoritesToTour() {
    const currentBuilder = builder || [];

    const existingIds = new Set(
      currentBuilder.map((item) => item._id)
    );

    const newExhibits = savedExhibits.filter(
      (item) => !existingIds.has(item._id)
    );

    if (!newExhibits.length) {
      setNotice(
        "All your favorites are already in your tour."
      );

      return;
    }

    setBuilder((previous) => {
      const ids = new Set(
        previous.map((item) => item._id)
      );

      return [
        ...previous,
        ...newExhibits.filter(
          (item) => !ids.has(item._id)
        ),
      ];
    });

    setNotice(
      `${newExhibits.length} favorite exhibits added to your tour!`
    );
  }

  // ========================================
  // Reset Filters
  // ========================================

  function resetFilters() {
    setSearch("");
    setCategory("All");
    setSort("default");
  }

  const hasFilters =
    search.trim() !== "" ||
    category !== "All" ||
    sort !== "default";

  return (
    <div className="shell page-pad mp-favorites-page">

      {/* ========================================
          Hero Section
      ======================================== */}

      <motion.section
        className="mp-fav-hero"
        variants={stagger}
        initial="hidden"
        animate="visible"
      >

        <div className="mp-fav-hero-content">

          <motion.div
            className="mp-fav-eyebrow"
            variants={reveal}
          >
            <Heart size={17} />

            YOUR PERSONAL COLLECTION
          </motion.div>

          <motion.h1 variants={reveal}>
            Things you <em>love.</em>
          </motion.h1>

          <motion.p variants={reveal}>
            Every exhibit has a story. Keep the
            ones that inspire you close, revisit
            your discoveries and create a museum
            experience that is uniquely yours.
          </motion.p>

          <motion.div
            className="mp-fav-hero-actions"
            variants={reveal}
          >

            <Link
              to="/"
              className="btn btn-dark"
            >
              <Compass size={18} />

              Discover more

              <ArrowUpRight size={17} />
            </Link>

            <Link
              to="/tours"
              className="btn btn-secondary"
            >
              <Route size={18} />

              My tours
            </Link>

          </motion.div>

        </div>

        <motion.div
          className="mp-fav-hero-art"
          animate={{
            y: reduceMotion ? 0 : [0, -10, 0],
          }}
          transition={{
            duration: 4,
            repeat: reduceMotion ? 0 : Infinity,
            ease: "easeInOut",
          }}
          aria-hidden="true"
        >

          <div className="mp-fav-orbit orbit-one" />

          <div className="mp-fav-orbit orbit-two" />

          <div className="mp-fav-main-heart">

            <motion.div
              animate={{
                scale: reduceMotion ? 1 : [1, 1.1, 1],
              }}
              transition={{
                duration: 2.5,
                repeat: reduceMotion ? 0 : Infinity,
              }}
            >
              <Heart
                size={78}
                strokeWidth={1.4}
                fill="#D9C59A"
              />
            </motion.div>

          </div>

          <div className="mp-fav-floating first">
            <Landmark size={24} />
          </div>

          <div className="mp-fav-floating second">
            <Sparkles size={24} />
          </div>

          <div className="mp-fav-floating third">
            <BookOpen size={24} />
          </div>

        </motion.div>

      </motion.section>

      {/* ========================================
          Statistics
      ======================================== */}

      <motion.div
        className="mp-fav-stats"
        variants={stagger}
        initial="hidden"
        animate="visible"
      >

        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <motion.div
              className="mp-fav-stat"
              key={stat.label}
              variants={reveal}
              whileHover={reduceMotion ? undefined : { y: -5 }}
            >

              <div className="mp-fav-stat-icon">
                <Icon size={24} />
              </div>

              <div>
                <strong>{stat.value}</strong>

                <span>{stat.label}</span>
              </div>

            </motion.div>
          );
        })}

      </motion.div>

      {/* ========================================
          Favorite Collection
      ======================================== */}

      <section className="mp-fav-section">

        <div className="mp-fav-section-heading">

          <div>

            <div className="mp-fav-eyebrow">
              <Heart size={16} />

              SAVED DISCOVERIES
            </div>

            <h2>
              Your favorite <em>exhibits.</em>
            </h2>

            <p>
              A personal collection of stories,
              artifacts and unforgettable discoveries.
            </p>

          </div>

          {savedExhibits.length > 0 && (

            <button
              type="button"
              className="mp-fav-tour-button"
              onClick={addFavoritesToTour}
            >
              <Route size={18} />

              Add all to tour
            </button>

          )}

        </div>

        {savedExhibits.length > 0 ? (

          <>

            {/* Search and Filter Toolbar */}

            <div className="mp-fav-toolbar">

              <div className="mp-fav-search">

                <Search size={19} />

                <input
                  type="search"
                  value={search}
                  onChange={(e) =>
                    setSearch(e.target.value)
                  }
                  placeholder="Search your favorites..."
                  aria-label="Search favorites"
                />

                {search && (

                  <button
                    type="button"
                    onClick={() => setSearch("")}
                    aria-label="Clear search"
                  >
                    <X size={17} />
                  </button>

                )}

              </div>

              <div className="mp-fav-sort">

                <SlidersHorizontal size={17} />

                <select
                  value={sort}
                  onChange={(e) =>
                    setSort(e.target.value)
                  }
                  aria-label="Sort favorites"
                >

                  <option value="default">
                    Default order
                  </option>

                  <option value="name-asc">
                    Name: A to Z
                  </option>

                  <option value="name-desc">
                    Name: Z to A
                  </option>

                  <option value="duration-asc">
                    Shortest duration
                  </option>

                  <option value="duration-desc">
                    Longest duration
                  </option>

                </select>

              </div>

              <div className="mp-fav-view">

                <button
                  type="button"
                  className={
                    view === "grid" ? "active" : ""
                  }
                  onClick={() => setView("grid")}
                  title="Grid view"
                  aria-label="Grid view"
                  aria-pressed={view === "grid"}
                >
                  <LayoutGrid size={19} />
                </button>

                <button
                  type="button"
                  className={
                    view === "list" ? "active" : ""
                  }
                  onClick={() => setView("list")}
                  title="List view"
                  aria-label="List view"
                  aria-pressed={view === "list"}
                >
                  <List size={21} />
                </button>

              </div>

            </div>

            {/* Category Filters */}

            <div className="mp-fav-categories">

              {categories.map((item) => (

                <motion.button
                  key={item}
                  type="button"
                  whileTap={reduceMotion ? undefined : { scale: 0.95 }}
                  className={
                    category === item
                      ? "active"
                      : ""
                  }
                  aria-pressed={category === item}
                  onClick={() => setCategory(item)}
                >

                  {item}

                  <span>
                    {item === "All"
                      ? savedExhibits.length
                      : savedExhibits.filter(
                          (exhibit) =>
                            exhibit.category === item
                        ).length}
                  </span>

                </motion.button>

              ))}

            </div>

            <div className="mp-fav-results">

              <span>
                Showing {filteredFavorites.length} of{" "}
                {savedExhibits.length} exhibits
              </span>

              {hasFilters && (

                <button
                  type="button"
                  onClick={resetFilters}
                >
                  <X size={14} />

                  Reset filters
                </button>

              )}

            </div>

            {/* Favorite Cards */}

            {filteredFavorites.length > 0 ? (

              <motion.div
                layout
                className={
                  "mp-fav-grid " +
                  (view === "list"
                    ? "mp-fav-list"
                    : "")
                }
              >

                <AnimatePresence>

                  {filteredFavorites.map(
                    (item, index) => (

                      <motion.div
                        layout
                        key={item._id}
                        className="mp-fav-card-wrapper"
                        initial={{
                          opacity: 0,
                          y: 20,
                        }}
                        animate={{
                          opacity: 1,
                          y: 0,
                        }}
                        exit={{
                          opacity: 0,
                          scale: 0.9,
                        }}
                        transition={{
                          duration: 0.3,
                          delay: Math.min(
                            index * 0.04,
                            0.3
                          ),
                        }}
                      >

                        <ExhibitCard item={item} />

                      </motion.div>

                    )
                  )}

                </AnimatePresence>

              </motion.div>

            ) : (

              <div className="mp-fav-empty">

                <div className="mp-fav-empty-icon">
                  <Search size={42} />
                </div>

                <h3>No matching exhibits</h3>

                <p>
                  Try another search term or
                  select a different category.
                </p>

                <button
                  type="button"
                  className="mp-fav-tour-button"
                  onClick={resetFilters}
                >
                  Reset filters
                </button>

              </div>

            )}

          </>

        ) : (

          /* Empty Favorites State */

          <motion.div
            className="mp-fav-empty"
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
          >

            <motion.div
              className="mp-fav-empty-icon"
              animate={{
                scale: reduceMotion ? 1 : [1, 1.08, 1],
              }}
              transition={{
                duration: 3,
                repeat: reduceMotion ? 0 : Infinity,
              }}
            >
              <Heart size={48} />
            </motion.div>

            <h2>
              Nothing saved <em>just yet.</em>
            </h2>

            <p>
              {user
                ? "Discover something wonderful and tap the heart icon to add it to your personal collection."
                : "Sign in to start collecting your favorite museum exhibits."}
            </p>

            <Link
              to={user ? "/" : "/login"}
              className="btn btn-dark"
            >
              {user
                ? "Explore exhibits"
                : "Sign in"}

              <ArrowUpRight size={18} />
            </Link>

          </motion.div>

        )}

      </section>

      {/* ========================================
          Collection Insights
      ======================================== */}

      {savedExhibits.length > 0 && (

        <section className="mp-fav-section">

          <div className="mp-fav-eyebrow">
            <Layers size={17} />

            YOUR COLLECTION INSIGHTS
          </div>

          <h2>
            Discover your <em>interests.</em>
          </h2>

          <p className="mp-fav-muted">
            Understand the collections and stories
            that inspire you most.
          </p>

          <div className="mp-fav-insights-grid">

            <motion.div
              className="mp-fav-insight-card"
              variants={reveal}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
            >

              <h3>Collection breakdown</h3>

              <p>
                Distribution of your saved exhibits
                across museum categories.
              </p>

              {distribution.map((item) => (

                <div
                  className="mp-fav-distribution"
                  key={item.name}
                >

                  <div className="mp-fav-distribution-label">

                    <span>{item.name}</span>

                    <strong>
                      {item.count} · {item.percentage}%
                    </strong>

                  </div>

                  <div
                    className="mp-fav-progress-track"
                    role="progressbar"
                    aria-label={item.name}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={item.percentage}
                  >

                    <motion.div
                      initial={{ width: 0 }}
                      whileInView={{
                        width: `${item.percentage}%`,
                      }}
                      viewport={{ once: true }}
                      transition={{
                        duration: 0.8,
                      }}
                    />

                  </div>

                </div>

              ))}

            </motion.div>

            <motion.div
              className="mp-fav-interest-card"
              variants={reveal}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
            >

              <div className="mp-fav-interest-icon">
                <Sparkles size={30} />
              </div>

              <span>YOUR TOP INTEREST</span>

              <h3>
                {distribution[0]?.name || "Museum discovery"}
              </h3>

              <p>
                This collection currently has the
                highest number of exhibits in your
                favorites.
              </p>

              <div className="mp-fav-interest-stat">

                <strong>
                  {distribution[0]?.count || 0}
                </strong>

                <span>Saved exhibits</span>

              </div>

              <Link to="/">
                Discover more exhibits

                <ArrowUpRight size={17} />
              </Link>

            </motion.div>

          </div>

        </section>

      )}

      {/* ========================================
          Recommended Exhibits
      ======================================== */}

      {user && (

        <section className="mp-fav-section">

          <div className="mp-fav-section-heading">

            <div>

              <div className="mp-fav-eyebrow">
                <Sparkles size={17} />

                DISCOVER SOMETHING NEW
              </div>

              <h2>
                You might <em>also love.</em>
              </h2>

              <p>
                {savedExhibits.length
                  ? "Explore more exhibits inspired by your favorite collections."
                  : "Discover fascinating exhibits to begin your personal collection."}
              </p>

            </div>

            <Link
              to="/"
              className="mp-fav-text-link"
            >
              View all exhibits

              <ArrowUpRight size={18} />
            </Link>

          </div>

          {loading ? (

            <div className="mp-fav-grid">

              {[1, 2, 3].map((item) => (

                <div
                  key={item}
                  className="mp-fav-skeleton"
                >

                  <div />

                  <span />

                  <span />

                </div>

              ))}

            </div>

          ) : loadError ? (

            <p className="mp-fav-muted">
              Recommendations could not be loaded.
              Browse the Explore page to discover
              more exhibits.
            </p>

          ) : recommendations.length > 0 ? (

            <motion.div
              className="mp-fav-grid"
              variants={stagger}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
            >

              {recommendations.map((item) => (

                <motion.div
                  key={item._id}
                  variants={reveal}
                  className="mp-fav-card-wrapper"
                >

                  <ExhibitCard item={item} />

                </motion.div>

              ))}

            </motion.div>

          ) : (

            <div className="mp-fav-empty compact">

              <CheckCircle size={36} />

              <h3>You're a curious explorer!</h3>

              <p>
                There are no additional exhibits
                available to recommend right now.
              </p>

            </div>

          )}

        </section>

      )}

      {/* ========================================
          Visitor Tips
      ======================================== */}

      <section className="mp-fav-section">

        <div className="mp-fav-eyebrow">
          <Lightbulb size={17} />

          MAKE THE MOST OF YOUR COLLECTION
        </div>

        <h2>
          Collect memories, <em>not just exhibits.</em>
        </h2>

        <motion.div
          className="mp-fav-tips-grid"
          variants={stagger}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
        >

          {[
            {
              icon: Heart,
              title: "Save what inspires you",
              description:
                "Tap the heart icon whenever an exhibit catches your attention.",
            },
            {
              icon: Route,
              title: "Build a personal journey",
              description:
                "Turn your favorite exhibits into a personalized museum tour.",
            },
            {
              icon: BookOpen,
              title: "Revisit and learn",
              description:
                "Return to saved exhibits to discover historical details and listen to available audio guides.",
            },
          ].map((tip) => {
            const Icon = tip.icon;

            return (
              <motion.div
                className="mp-fav-tip"
                key={tip.title}
                variants={reveal}
                whileHover={reduceMotion ? undefined : { y: -5 }}
              >

                <div className="mp-fav-tip-icon">
                  <Icon size={27} />
                </div>

                <h3>{tip.title}</h3>

                <p>{tip.description}</p>

              </motion.div>
            );
          })}

        </motion.div>

      </section>

      {/* ========================================
          Bottom Banner
      ======================================== */}

      <motion.section
        className="mp-fav-banner"
        variants={reveal}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true }}
      >

        <Heart
          size={65}
          strokeWidth={1}
        />

        <div>

          <h2>
            Curiosity is worth collecting.
          </h2>

          <p>
            Keep discovering, keep learning and
            make every museum visit memorable.
          </p>

        </div>

        <Link to="/">
          Explore collection

          <ArrowUpRight size={18} />
        </Link>

      </motion.section>

    </div>
  );
}