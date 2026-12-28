
import React, {
  useState,
  useEffect,
  useMemo,
} from "react";

import { Link, useNavigate } from "react-router-dom";

import {
  motion,
  AnimatePresence,
  useReducedMotion,
} from "framer-motion";

import {
  Route,
  Compass,
  Clock3,
  Landmark,
  ArrowUpRight,
  ArrowUp,
  ArrowDown,
  Trash2,
  Plus,
  Check,
  CheckCircle,
  MapPin,
  Sparkles,
  BookOpen,
  Palette,
  Telescope,
  Globe,
  Save,
  Play,
  RotateCcw,
  Lightbulb,
  Layers,
  Footprints,
  CreditCard,
} from "lucide-react";

import {
  api,
  useApp,
} from "../context/AppContext";

import ExhibitImage from "../components/ExhibitImage";

import "./Tours.css";

// ========================================
// Recommended Tour Themes
// ========================================

const tourThemes = [
  {
    name: "Journey Through History",
    description:
      "Travel through ancient civilizations and discover the stories that shaped humanity.",
    categories: [
      "Ancient History",
      "History",
      "Archaeology",
    ],
    icon: Landmark,
    color: "#806332",
    background: "#F2EBDD",
    level: "Beginner friendly",
  },
  {
    name: "The Art of Expression",
    description:
      "Explore artistic movements, creative masterpieces and remarkable sculptures.",
    categories: [
      "Modern Art",
      "Art",
      "Sculpture",
    ],
    icon: Palette,
    color: "#805C42",
    background: "#F2E7DC",
    level: "Creative exploration",
  },
  {
    name: "Discover the Universe",
    description:
      "Discover scientific innovations, astronomical wonders and human achievements.",
    categories: [
      "Science & Technology",
      "Science",
      "Astronomy",
      "Technology",
    ],
    icon: Telescope,
    color: "#34465A",
    background: "#E6EBEF",
    level: "Curious minds",
  },
  {
    name: "Cultures Around the World",
    description:
      "Experience diverse traditions, cultural heritage and extraordinary craftsmanship.",
    categories: [
      "Indian Heritage",
      "World Culture",
      "Culture",
      "Heritage",
    ],
    icon: Globe,
    color: "#536B58",
    background: "#E5ECE4",
    level: "Cultural discovery",
  },
];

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
      duration: 0.45,
    },
  },
};

const stagger = {
  hidden: {},

  visible: {
    transition: {
      staggerChildren: 0.1,
    },
  },
};

function getDuration(exhibits) {
  return exhibits.reduce(
    (total, exhibit) =>
      total + (Number(exhibit?.duration) || 0),
    0
  );
}

// ========================================
// Main Tours Page
// ========================================

export default function Tours() {
  const reduceMotion = useReducedMotion();
  const navigate = useNavigate();

  const {
    user,
    builder,
    setBuilder,
    tours,
    refresh,
    setNotice,
  } = useApp();

  const [name, setName] = useState(
    "My museum journey"
  );

  const [saving, setSaving] = useState(false);
  const [exhibits, setExhibits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  const [activeTour, setActiveTour] =
    useState(null);

  const [completedStops, setCompletedStops] =
    useState([]);

  const [deletingId, setDeletingId] =
    useState(null);

  const currentBuilder = builder || [];
  const savedTours = tours || [];

  const duration = getDuration(currentBuilder);

  // ========================================
  // Tour Payment Calculations
  // ========================================

  const paidExhibits = currentBuilder.filter(
    (item) =>
      Boolean(item.isPaid) &&
      Number.isFinite(Number(item.price)) &&
      Number(item.price) > 0
  );

  const freeExhibits = currentBuilder.filter(
    (item) =>
      !item.isPaid ||
      !Number.isFinite(Number(item.price)) ||
      Number(item.price) <= 0
  );

  const paidCount = paidExhibits.length;
  const freeCount = freeExhibits.length;

  const totalAmount = paidExhibits.reduce(
    (total, item) =>
      total + Number(item.price || 0),
    0
  );

  // ========================================
  // Proceed to Payment
  // ========================================

  function proceedToPayment() {
    if (!currentBuilder.length) {
      setNotice(
        "Add exhibits to your tour first."
      );
      return;
    }

    if (paidCount === 0) {
      setNotice(
        "Your tour contains no paid exhibits."
      );
      return;
    }

    const exhibitIds = currentBuilder
      .filter((item) => item?._id)
      .map((item) => String(item._id));

    if (!exhibitIds.length) {
      setNotice(
        "Unable to identify the selected exhibits. Please try again."
      );
      return;
    }

    navigate("/payment", {
      state: {
        exhibitIds,
      },
    });
  }

  // ========================================
  // Load Available Exhibits
  // ========================================

  useEffect(() => {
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

        const responseData = response.data;

        const allExhibits = Array.isArray(responseData)
          ? responseData
          : responseData.exhibits ||
            responseData.items ||
            [];

        setExhibits(allExhibits);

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

  }, []);

  // ========================================
  // Collection Statistics
  // ========================================

  const collections = useMemo(() => {
    return [
      ...new Set(
        currentBuilder
          .map((item) => item.category)
          .filter(Boolean)
      ),
    ];
  }, [currentBuilder]);

  const savedDuration = savedTours.reduce(
    (total, tour) =>
      total +
      getDuration(
        (tour.exhibits || []).filter(Boolean)
      ),
    0
  );

  // ========================================
  // Recommended Tours
  // ========================================

  const recommendedTours = useMemo(() => {
    return tourThemes.map((theme) => {
      const matches = exhibits
        .filter((item) =>
          theme.categories.some(
            (category) =>
              category.toLowerCase() ===
              String(item.category || "")
                .trim()
                .toLowerCase()
          )
        )
        .slice(0, 5);

      return {
        ...theme,
        exhibits: matches,
        duration: getDuration(matches),
      };
    });
  }, [exhibits]);

  // ========================================
  // Load Recommended Tour
  // ========================================

  function loadRecommendedTour(tour) {
    if (saving) return;

    if (!tour.exhibits.length) {
      setNotice(
        "No matching exhibits are available yet."
      );

      return;
    }

    if (
      currentBuilder.length &&
      !window.confirm(
        "Replace your current tour builder with this recommended tour?"
      )
    ) {
      return;
    }

    setBuilder([...tour.exhibits]);
    setName(tour.name);

    setNotice(
      "Recommended tour added to your builder!"
    );

    document
      .getElementById("mp-tour-builder")
      ?.scrollIntoView({
        behavior: reduceMotion ? "auto" : "smooth",
        block: "start",
      });
  }

  // ========================================
  // Save Tour
  // ========================================

  async function saveTour() {
    if (!user) {
      setNotice("Sign in to save your tour.");
      return;
    }

    if (!name.trim()) {
      setNotice("Please enter a tour name.");
      return;
    }

    if (!currentBuilder.length) {
      setNotice(
        "Add some exhibits to your tour first."
      );

      return;
    }

    if (saving) return;

    setSaving(true);

    try {
      await api.post("/visitor/tours", {
        name: name.trim(),
        exhibits: currentBuilder.map(
          (item) => item._id
        ),
      });

      setBuilder([]);
      setName("My museum journey");

      try {
        await refresh();

        setNotice(
          "Your tour has been saved successfully!"
        );

      } catch {
        setNotice(
          "Tour saved. Refresh the page to update your saved tours."
        );
      }

    } catch (error) {
      setNotice(
        error.response?.data?.message ||
          "Unable to save your tour."
      );

    } finally {
      setSaving(false);
    }
  }

  // ========================================
  // Reorder Tour Exhibits
  // ========================================

  function moveExhibit(index, direction) {
    if (saving) return;

    const next = [...currentBuilder];
    const target = index + direction;

    if (
      target < 0 ||
      target >= next.length
    ) {
      return;
    }

    [next[index], next[target]] = [
      next[target],
      next[index],
    ];

    setBuilder(next);
  }

  function removeExhibit(id) {
    if (saving) return;

    setBuilder(
      currentBuilder.filter(
        (item) => item._id !== id
      )
    );
  }

  function clearBuilder() {
    if (saving) return;

    if (
      !window.confirm(
        "Remove all exhibits from your tour builder?"
      )
    ) {
      return;
    }

    setBuilder([]);

    setNotice("Tour builder cleared.");
  }

  // ========================================
  // Delete Saved Tour
  // ========================================

  async function deleteTour(id) {
    if (deletingId) return;

    if (
      !window.confirm(
        "Are you sure you want to delete this tour?"
      )
    ) {
      return;
    }

    setDeletingId(id);

    try {
      await api.delete(
        "/visitor/tours/" + id
      );

      if (activeTour?._id === id) {
        setActiveTour(null);
        setCompletedStops([]);
      }

      await refresh();

      setNotice("Tour deleted successfully.");

    } catch {
      setNotice("Unable to update saved tours.");

    } finally {
      setDeletingId(null);
    }
  }

  // ========================================
  // Interactive Tour Progress
  // ========================================

  function startTour(tour) {
    const availableStops = (
      tour.exhibits || []
    ).filter(
      (item) => item && item._id
    );

    if (!availableStops.length) {
      setNotice(
        "This tour has no available exhibits."
      );

      return;
    }

    setActiveTour({
      ...tour,
      exhibits: availableStops,
    });

    setCompletedStops([]);

    setNotice("Your museum journey has started!");

    setTimeout(() => {
      document
        .getElementById("mp-active-tour")
        ?.scrollIntoView({
          behavior: reduceMotion ? "auto" : "smooth",
        });
    }, 100);
  }

  function toggleCompleted(id) {
    setCompletedStops((previous) =>
      previous.includes(id)
        ? previous.filter(
            (item) => item !== id
          )
        : [...previous, id]
    );
  }

  const activeStops =
    activeTour?.exhibits || [];

  const progress = activeStops.length
    ? Math.round(
        (completedStops.length /
          activeStops.length) *
          100
      )
    : 0;

  const nextStop = activeStops.find(
    (item) =>
      !completedStops.includes(item._id)
  );

  // ========================================
  // Dashboard Statistics
  // ========================================

  const stats = [
    {
      icon: Route,
      value: savedTours.length,
      label: "Saved tours",
    },
    {
      icon: Landmark,
      value: currentBuilder.length,
      label: "Current stops",
    },
    {
      icon: Clock3,
      value: `${duration} min`,
      label: "Estimated visit",
    },
    {
      icon: Layers,
      value: collections.length,
      label: "Collections",
    },
  ];

  return (
    <div className="shell page-pad mp-tours-page">

      {/* ========================================
          Hero Section
      ======================================== */}

      <motion.section
        className="mp-tours-hero"
        variants={stagger}
        initial="hidden"
        animate="visible"
      >

        <div className="mp-tours-hero-content">

          <motion.div
            className="mp-tour-eyebrow"
            variants={reveal}
          >
            <Compass size={17} />

            YOUR OWN PATH
          </motion.div>

          <motion.h1 variants={reveal}>
            Make your <em>own journey.</em>
          </motion.h1>

          <motion.p variants={reveal}>
            Every museum visit tells a different
            story. Create your personalized route,
            discover extraordinary exhibits and
            explore at your own pace.
          </motion.p>

          <motion.div
            className="mp-tour-hero-actions"
            variants={reveal}
          >

            <Link
              to="/"
              className="btn btn-dark"
            >
              <Plus size={18} />

              Discover exhibits
            </Link>

            <a
              href="#mp-recommended-tours"
              className="btn btn-secondary"
            >
              Recommended tours

              <ArrowUpRight size={17} />
            </a>

          </motion.div>

        </div>

        <motion.div
          className="mp-tour-hero-art"
          animate={{
            y: reduceMotion ? 0 : [0, -12, 0],
            rotate: reduceMotion ? 0 : [0, 4, 0],
          }}
          transition={{
            duration: 5,
            repeat: reduceMotion ? 0 : Infinity,
            ease: "easeInOut",
          }}
          aria-hidden="true"
        >

          <div className="mp-tour-orbit orbit-one" />

          <div className="mp-tour-orbit orbit-two" />

          <div className="mp-tour-compass">
            <Compass
              size={105}
              strokeWidth={1}
            />
          </div>

          <div className="mp-tour-floating-icon first">
            <Landmark size={25} />
          </div>

          <div className="mp-tour-floating-icon second">
            <MapPin size={25} />
          </div>

          <div className="mp-tour-floating-icon third">
            <Footprints size={25} />
          </div>

        </motion.div>

      </motion.section>

      {/* ========================================
          Statistics Cards
      ======================================== */}

      <motion.div
        className="mp-tour-stats"
        variants={stagger}
        initial="hidden"
        animate="visible"
      >

        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <motion.div
              className="mp-tour-stat"
              key={stat.label}
              variants={reveal}
              whileHover={{ y: -5 }}
            >

              <div className="mp-tour-stat-icon">
                <Icon size={23} />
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
          Recommended Tours
      ======================================== */}

      <section
        id="mp-recommended-tours"
        className="mp-tour-section"
      >

        <div className="mp-tour-eyebrow">
          <Sparkles size={17} />

          CURATED EXPERIENCES
        </div>

        <h2>
          Find your next <em>adventure.</em>
        </h2>

        <p className="mp-tour-muted">
          Choose a themed journey or use it as
          inspiration for your own museum route.
        </p>

        {loading && (
          <p className="mp-tour-muted">
            Preparing recommended tours...
          </p>
        )}

        {loadError && (
          <p className="mp-tour-muted">
            Recommended exhibits could not be loaded.
            You can still manage your existing tours.
          </p>
        )}

        <motion.div
          className="mp-recommended-grid"
          variants={stagger}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
        >

          {recommendedTours.map((tour) => {
            const Icon = tour.icon;

            return (
              <motion.article
                key={tour.name}
                className="mp-recommended-card"
                variants={reveal}
                whileHover={{ y: -7 }}
              >

                <div
                  className="mp-recommended-icon"
                  style={{
                    background: tour.background,
                    color: tour.color,
                  }}
                >
                  <Icon size={32} />
                </div>

                <span className="mp-tour-level">
                  {tour.level}
                </span>

                <h3>{tour.name}</h3>

                <p>{tour.description}</p>

                <div className="mp-recommended-meta">

                  <span>
                    <Landmark size={15} />

                    {tour.exhibits.length} exhibits
                  </span>

                  <span>
                    <Clock3 size={15} />

                    {tour.duration} min
                  </span>

                </div>

                <button
                  type="button"
                  className="mp-recommended-button"
                  disabled={
                    saving ||
                    loading ||
                    !tour.exhibits.length
                  }
                  onClick={() =>
                    loadRecommendedTour(tour)
                  }
                >

                  {loading
                    ? "Loading..."
                    : tour.exhibits.length
                    ? "Use this tour"
                    : "Coming soon"}

                  <ArrowUpRight size={17} />

                </button>

              </motion.article>
            );
          })}

        </motion.div>

      </section>

      {/* ========================================
          Custom Tour Builder
      ======================================== */}

      <section
        id="mp-tour-builder"
        className="mp-tour-section"
      >

        <div className="mp-tour-eyebrow">
          <Route size={17} />

          PERSONALIZE YOUR EXPERIENCE
        </div>

        <h2>
          Build your <em>perfect tour.</em>
        </h2>

        <p className="mp-tour-muted">
          Arrange your favorite exhibits in the
          order you want to visit them.
        </p>

        <div className="mp-builder-layout">

          <motion.div
            className="mp-builder-card"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >

            <div className="mp-builder-header">

              <div>
                <h3>Your tour builder</h3>

                <p>
                  {currentBuilder.length} stops
                  · {duration} minutes
                </p>
              </div>

              {currentBuilder.length > 0 && (

                <button
                  type="button"
                  className="mp-clear-button"
                  onClick={clearBuilder}
                  disabled={saving}
                >
                  <Trash2 size={16} />

                  Clear all
                </button>

              )}

            </div>

            <label
              htmlFor="mp-tour-name"
              className="mp-tour-label"
            >
              NAME YOUR TOUR
            </label>

            <input
              id="mp-tour-name"
              className="mp-tour-input"
              value={name}
              maxLength={80}
              disabled={saving}
              onChange={(e) =>
                setName(e.target.value)
              }
              placeholder="My museum journey"
            />

            <div className="mp-builder-items">

              <AnimatePresence initial={false}>

                {currentBuilder.map(
                  (item, index) => {

                    const itemIsPaid =
                      Boolean(item.isPaid) &&
                      Number(item.price) > 0;

                    return (
                      <motion.div
                        key={item._id}
                        className="mp-builder-item"
                        layout
                        initial={{
                          opacity: 0,
                          x: -20,
                        }}
                        animate={{
                          opacity: 1,
                          x: 0,
                        }}
                        exit={{
                          opacity: 0,
                          x: 20,
                        }}
                      >

                        <span className="mp-stop-number">
                          {String(index + 1)
                            .padStart(2, "0")}
                        </span>

                        <div className="mp-builder-image">

                          <ExhibitImage
                            src={item.image}
                            alt={item.title}
                            style={{
                              width: "100%",
                              height: "100%",
                              minHeight: 0,
                              objectFit: "cover",
                            }}
                          />

                        </div>

                        <div className="mp-builder-info">

                          <Link
                            to={
                              "/exhibit/" + item._id
                            }
                          >
                            {item.title}
                          </Link>

                          <span>
                            {item.category}
                          </span>

                          <small>
                            <MapPin size={13} />

                            {item.location ||
                              "Gallery"}

                            <Clock3 size={13} />

                            {item.duration || 0} min
                          </small>

                          <span
                            className={`mp-builder-price ${
                              itemIsPaid ? "paid" : "free"
                            }`}
                          >
                            {itemIsPaid
                              ? `₹${Number(item.price).toFixed(2)}`
                              : "Free"}
                          </span>

                        </div>

                        <div className="mp-builder-controls">

                          <button
                            type="button"
                            title="Move up"
                            aria-label="Move exhibit up"
                            disabled={
                              saving || index === 0
                            }
                            onClick={() =>
                              moveExhibit(index, -1)
                            }
                          >
                            <ArrowUp size={17} />
                          </button>

                          <button
                            type="button"
                            title="Move down"
                            aria-label="Move exhibit down"
                            disabled={
                              saving ||
                              index ===
                                currentBuilder.length - 1
                            }
                            onClick={() =>
                              moveExhibit(index, 1)
                            }
                          >
                            <ArrowDown size={17} />
                          </button>

                          <button
                            type="button"
                            className="remove"
                            title="Remove exhibit"
                            aria-label="Remove exhibit"
                            disabled={saving}
                            onClick={() =>
                              removeExhibit(item._id)
                            }
                          >
                            <Trash2 size={17} />
                          </button>

                        </div>

                      </motion.div>
                    );
                  }
                )}

              </AnimatePresence>

            </div>

            {!currentBuilder.length && (

              <div className="mp-builder-empty">

                <motion.div
                  className="mp-builder-empty-icon"
                  animate={{
                    y: reduceMotion ? 0 : [0, -7, 0],
                  }}
                  transition={{
                    duration: 3,
                    repeat: reduceMotion ? 0 : Infinity,
                  }}
                >
                  <Compass size={52} />
                </motion.div>

                <h3>
                  Your adventure begins here.
                </h3>

                <p>
                  Discover exhibits and add them
                  to create your personalized
                  museum experience.
                </p>

                <Link
                  to="/"
                  className="btn btn-secondary"
                >
                  Browse exhibits

                  <ArrowUpRight size={17} />
                </Link>

              </div>

            )}

            <motion.button
              type="button"
              className="mp-save-tour"
              whileTap={{ scale: 0.98 }}
              disabled={
                saving ||
                !currentBuilder.length ||
                !name.trim()
              }
              onClick={saveTour}
            >

              <Save size={19} />

              {saving
                ? "Saving your journey..."
                : "Save my tour"}

              <ArrowUpRight size={18} />

            </motion.button>

          </motion.div>

          {/* Tour Summary */}

          <aside className="mp-tour-summary">

            <div className="mp-summary-card">

              <div className="mp-tour-eyebrow">
                TOUR SUMMARY
              </div>

              <h3>Your museum journey</h3>

              <div className="mp-summary-row">
                <Landmark size={19} />

                <span>Total exhibits</span>

                <strong>
                  {currentBuilder.length}
                </strong>
              </div>

              <div className="mp-summary-row">
                <Clock3 size={19} />

                <span>Estimated duration</span>

                <strong>{duration} min</strong>
              </div>

              <div className="mp-summary-row">
                <Layers size={19} />

                <span>Collections</span>

                <strong>
                  {collections.length}
                </strong>
              </div>

              <div className="mp-summary-row">
                <Compass size={19} />

                <span>Tour type</span>

                <strong>Self-guided</strong>
              </div>

              {/* Payment Summary */}

              <div className="mp-tour-payment-summary">

                <div className="mp-summary-row">
                  <CreditCard size={19} />

                  <span>Paid exhibits</span>

                  <strong>{paidCount}</strong>
                </div>

                <div className="mp-summary-row">
                  <CheckCircle size={19} />

                  <span>Free exhibits</span>

                  <strong>{freeCount}</strong>
                </div>

                <div className="mp-tour-payment-total">

                  <span>Total tour amount</span>

                  <strong>
                    ₹{totalAmount.toFixed(2)}
                  </strong>

                  <small>
                    Based on the current prices of
                    your selected exhibits.
                  </small>

                </div>

                <button
                  type="button"
                  className="mp-save-tour mp-proceed-payment"
                  disabled={
                    paidCount === 0 ||
                    saving
                  }
                  onClick={proceedToPayment}
                >

                  <CreditCard size={19} />

                  Proceed to Payment

                  <ArrowUpRight size={18} />

                </button>

                {paidCount === 0 &&
                  currentBuilder.length > 0 && (
                    <p className="mp-tour-payment-note">
                      Add at least one paid exhibit
                      to proceed to checkout.
                    </p>
                  )}

              </div>

              {collections.length > 0 && (

                <div className="mp-summary-collections">

                  <h4>Included collections</h4>

                  {collections.map(
                    (category) => (

                      <span key={category}>
                        {category}
                      </span>

                    )
                  )}

                </div>

              )}

              <div className="mp-duration-box">

                <Clock3 size={23} />

                <div>
                  <strong>
                    {duration === 0
                      ? "Plan your visit"
                      : duration <= 20
                      ? "Quick discovery"
                      : duration <= 45
                      ? "Relaxed exploration"
                      : "Extended museum visit"}
                  </strong>

                  <p>
                    Estimated viewing time,
                    excluding walking and breaks.
                  </p>
                </div>

              </div>

            </div>

            <div className="mp-tour-tips">

              <Lightbulb size={30} />

              <h3>Make every stop count.</h3>

              <p>
                A little preparation makes your
                museum experience more enjoyable.
              </p>

              {[
                "Start with exhibits that interest you most.",
                "Allow extra time for audio guides.",
                "Take short breaks between galleries.",
                "Save interesting exhibits to favorites.",
                "Leave room for unexpected discoveries.",
              ].map((tip) => (

                <div
                  key={tip}
                  className="mp-tour-tip-row"
                >
                  <CheckCircle size={17} />

                  <span>{tip}</span>
                </div>

              ))}

            </div>

          </aside>

        </div>

      </section>

      {/* ========================================
          Active Tour Progress
      ======================================== */}

      <AnimatePresence>

        {activeTour && (

          <motion.section
            id="mp-active-tour"
            className="mp-active-tour"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
          >

            <div className="mp-tour-eyebrow">
              <Footprints size={17} />

              YOUR ACTIVE JOURNEY
            </div>

            <div className="mp-active-header">

              <div>

                <h2>{activeTour.name}</h2>

                <p>
                  {completedStops.length} of{" "}
                  {activeStops.length} stops completed
                </p>

              </div>

              <strong className="mp-progress-value">
                {progress}%
              </strong>

            </div>

            <div
              className="mp-progress-track"
              role="progressbar"
              aria-label="Tour completion"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progress}
            >

              <motion.div
                animate={{
                  width: `${progress}%`,
                }}
                transition={{
                  duration: 0.5,
                }}
              />

            </div>

            <div className="mp-active-stops">

              {activeStops.map(
                (item, index) => {

                  const completed =
                    completedStops.includes(
                      item._id
                    );

                  return (
                    <div
                      key={item._id}
                      className={
                        "mp-active-stop " +
                        (completed
                          ? "completed"
                          : "")
                      }
                    >

                      <button
                        type="button"
                        className="mp-stop-check"
                        aria-label={
                          completed
                            ? `Mark ${item.title} incomplete`
                            : `Mark ${item.title} complete`
                        }
                        aria-pressed={completed}
                        onClick={() =>
                          toggleCompleted(item._id)
                        }
                      >

                        {completed
                          ? <Check size={19} />
                          : index + 1}

                      </button>

                      <div>

                        <Link
                          to={
                            "/exhibit/" + item._id
                          }
                        >
                          {item.title}
                        </Link>

                        <small>
                          {item.location} ·{" "}
                          {item.duration || 0} min
                        </small>

                      </div>

                      <span>
                        {completed
                          ? "Completed"
                          : "Pending"}
                      </span>

                    </div>
                  );
                }
              )}

            </div>

            {progress === 100 && (

              <motion.div
                className="mp-tour-completed"
                initial={{ scale: 0.9 }}
                animate={{ scale: 1 }}
              >

                <CheckCircle size={38} />

                <h3>Journey completed!</h3>

                <p>
                  Congratulations! You have
                  completed every stop in your tour.
                </p>

              </motion.div>

            )}

            <div className="mp-active-actions">

              {nextStop && (

                <Link
                  to={
                    "/exhibit/" + nextStop._id
                  }
                  className="btn btn-dark"
                >
                  <Play size={17} />

                  Visit next exhibit
                </Link>

              )}

              <button
                type="button"
                className="btn btn-secondary"
                onClick={() =>
                  setCompletedStops([])
                }
              >
                <RotateCcw size={17} />

                Reset progress
              </button>

              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setActiveTour(null);
                  setCompletedStops([]);
                }}
              >
                End tour
              </button>

            </div>

          </motion.section>

        )}

      </AnimatePresence>

      {/* ========================================
          Saved Tours
      ======================================== */}

      <section className="mp-tour-section">

        <div className="mp-tour-eyebrow">
          <BookOpen size={17} />

          YOUR PERSONAL COLLECTION
        </div>

        <h2>
          Your saved <em>tours.</em>
        </h2>

        <p className="mp-tour-muted">
          Revisit your personalized museum
          experiences whenever you want.
        </p>

        {savedTours.length > 0 && (

          <div className="mp-saved-summary">

            <span>
              <Route size={18} />

              {savedTours.length} saved journeys
            </span>

            <span>
              <Clock3 size={18} />

              {savedDuration} minutes of discovery
            </span>

          </div>

        )}

        {!user ? (

          <div className="mp-saved-empty">

            <Route size={45} />

            <h3>Sign in to save your journeys</h3>

            <Link
              to="/login"
              className="btn btn-dark"
            >
              Sign in
            </Link>

          </div>

        ) : !savedTours.length ? (

          <div className="mp-saved-empty">

            <Route size={45} />

            <h3>No saved tours yet</h3>

            <p>
              Build your first tour and save it
              to begin your museum adventure.
            </p>

            <a
              href="#mp-tour-builder"
              className="btn btn-secondary"
            >
              Create a tour

              <ArrowUpRight size={17} />
            </a>

          </div>

        ) : (

          <motion.div
            className="mp-saved-grid"
            variants={stagger}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
          >

            {savedTours.map((tour) => {
              const stops = (
                tour.exhibits || []
              ).filter(Boolean);

              return (
                <motion.article
                  className="mp-saved-card"
                  key={tour._id}
                  variants={reveal}
                  whileHover={{ y: -5 }}
                >

                  <div className="mp-saved-cover">

                    <ExhibitImage
                      src={stops[0]?.image}
                      alt={tour.name}
                      style={{
                        width: "100%",
                        height: "100%",
                        minHeight: 0,
                        objectFit: "cover",
                      }}
                    />

                    <span>
                      <Route size={14} />

                      PERSONAL ROUTE
                    </span>

                  </div>

                  <div className="mp-saved-content">

                    <div className="mp-saved-title">

                      <h3>{tour.name}</h3>

                      <button
                        type="button"
                        aria-label="Delete tour"
                        title="Delete tour"
                        disabled={
                          deletingId !== null
                        }
                        onClick={() =>
                          deleteTour(tour._id)
                        }
                      >
                        <Trash2 size={18} />
                      </button>

                    </div>

                    <div className="mp-saved-meta">

                      <span>
                        <Landmark size={15} />

                        {stops.length} stops
                      </span>

                      <span>
                        <Clock3 size={15} />

                        {getDuration(stops)} min
                      </span>

                    </div>

                    <div className="mp-saved-stops">

                      {stops.map(
                        (item, index) => (

                          <Link
                            key={
                              item._id || index
                            }
                            to={
                              "/exhibit/" + item._id
                            }
                          >

                            <span>
                              {String(index + 1)
                                .padStart(2, "0")}
                            </span>

                            {item.title}

                            <ArrowUpRight size={14} />

                          </Link>

                        )
                      )}

                    </div>

                    <button
                      type="button"
                      className="mp-start-tour"
                      disabled={!stops.length}
                      onClick={() =>
                        startTour(tour)
                      }
                    >
                      <Play size={17} />

                      Start journey
                    </button>

                  </div>

                </motion.article>
              );
            })}

          </motion.div>

        )}

      </section>

      {/* ========================================
          Bottom Banner
      ======================================== */}

      <motion.section
        className="mp-tour-bottom-banner"
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
      >

        <Compass size={65} strokeWidth={1} />

        <div>

          <h2>
            Every journey begins with curiosity.
          </h2>

          <p>
            Discover something extraordinary
            with every museum visit.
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
