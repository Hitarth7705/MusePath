import React, {
  useEffect,
  useState,
  useRef,
  useMemo,
} from "react";

import {
  Link,
  useParams,
  useNavigate,
} from "react-router-dom";

import {
  motion,
  AnimatePresence,
} from "framer-motion";

import {
  ArrowLeft,
  ArrowUpRight,
  Heart,
  Plus,
  Check,
  Clock3,
  MapPin,
  Headphones,
  Play,
  Pause,
  Square,
  Volume2,
  Send,
  Landmark,
  BookOpen,
  Sparkles,
  Star,
  Copy,
  CheckCircle,
  MessageSquare,
  Compass,
  History,
  Lightbulb,
  Hash,
  RefreshCw,
} from "lucide-react";

import {
  api,
  useApp,
} from "../context/AppContext";

import ExhibitCard from "../components/ExhibitCard";
import ExhibitImage from "../components/ExhibitImage";

import "./Exhibit.css";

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
      duration: 0.5,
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

// ========================================
// Main Exhibit Page
// ========================================

export default function Exhibit() {
  const { id } = useParams();
  const navigate = useNavigate();
  const visitorAction = (action) => {
    if (!user) { navigate("/login"); return; }
    if (user.role !== "visitor") { setNotice("This feature is available to visitor accounts."); return; }
    action();
  };

  const {
    user,
    favorites,
    toggleFavorite,
    builder,
    toggleBuilder,
    setNotice,
  } = useApp();

  const [item, setItem] = useState(null);
  const [related, setRelated] = useState([]);
  const [feedback, setFeedback] = useState([]);

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [feedbackError, setFeedbackError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [reload, setReload] = useState(0);

  const [audioStatus, setAudioStatus] =
    useState("idle");

  const [audioSpeed, setAudioSpeed] =
    useState(0.9);

  const [volume, setVolume] =
    useState(1);

  const [showTranscript, setShowTranscript] =
    useState(false);

  const [copied, setCopied] =
    useState(false);

 const utterance = useRef(null);
const recordedAudioRef = useRef(null);
const copyTimer = useRef(null);
const activeId = useRef(id);

  // ========================================
  // Load Exhibit Details
  // ========================================

  useEffect(() => {
    activeId.current = id;

    const controller = new AbortController();
    const previousAudio = recordedAudioRef.current;

    setLoading(true);
    setError("");
    setItem(null);
    setRelated([]);
    setFeedback([]);
    setFeedbackError("");
    setComment("");
    setRating(5);
    setSubmitting(false);
    setAudioStatus("idle");
    setShowTranscript(false);
    setCopied(false);

    window.scrollTo({
      top: 0,
      behavior: "instant",
    });

    async function loadExhibit() {
      try {
        const response = await api.get(
          "/exhibits/" + id,
          {
            signal: controller.signal,
          }
        );

        if (controller.signal.aborted) return;

        const currentExhibit = response.data;

        setItem(currentExhibit);
        setLoading(false);

        // Load related exhibits
        api.get("/exhibits", {
          signal: controller.signal,
        })
          .then((response) => {
            if (controller.signal.aborted) return;

            const exhibits = Array.isArray(
              response.data
            )
              ? response.data
              : [];

            const matches = exhibits
              .filter(
                (exhibit) =>
                  exhibit._id !== id &&
                  exhibit.category ===
                    currentExhibit.category
              )
              .slice(0, 3);

            setRelated(matches);
          })
          .catch(() => {});

      } catch (err) {
        if (controller.signal.aborted) return;

        setError(
          err.response?.status === 404
            ? "This exhibit could not be found."
            : "Unable to load the exhibit. Please check your backend connection."
        );

      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadExhibit();

    // Load visitor feedback
    api.get("/visitor/feedback/" + id, {
      signal: controller.signal,
    })
      .then((response) => {
        if (!controller.signal.aborted) {
          setFeedback(
            Array.isArray(response.data)
              ? response.data
              : []
          );
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setFeedbackError(
            "Unable to load visitor reviews."
          );
        }
      });

    return () => {
      controller.abort();
      previousAudio?.pause();
      recordedAudioRef.current?.pause();
      activeId.current = null;

      utterance.current = null;

      window.speechSynthesis?.cancel();

      clearTimeout(copyTimer.current);
    };

  }, [id, reload]);

  // ========================================
  // Calculate Visitor Rating Statistics
  // ========================================

  const ratingStats = useMemo(() => {
    const validReviews = feedback.filter(
      (review) =>
        Number(review.rating) >= 1 &&
        Number(review.rating) <= 5
    );

    const total = validReviews.length;

    const average = total
      ? validReviews.reduce(
          (sum, review) =>
            sum + Number(review.rating),
          0
        ) / total
      : 0;

    const distribution = [5, 4, 3, 2, 1].map(
      (star) => {
        const count = validReviews.filter(
          (review) =>
            Number(review.rating) === star
        ).length;

        return {
          star,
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
      distribution,
    };

  }, [feedback]);

  // ========================================
  // Audio Guide
  // ========================================

  const narration =
    item?.audioText ||
    item?.story ||
    item?.description ||
    "";

  function stopAudio() {
    utterance.current = null;

    window.speechSynthesis?.cancel();

    setAudioStatus("idle");
  }

  function playAudio() {
     recordedAudioRef.current?.pause();
    if (!("speechSynthesis" in window)) {
      setNotice(
        "Speech playback is not supported by this browser."
      );

      return;
    }

    if (!narration.trim()) {
      setNotice(
        "Audio narration is not available for this exhibit."
      );

      return;
    }

    if (audioStatus === "playing") {
      window.speechSynthesis.pause();
      setAudioStatus("paused");
      return;
    }

    if (audioStatus === "paused") {
      window.speechSynthesis.resume();
      setAudioStatus("playing");
      return;
    }

    utterance.current = null;

    window.speechSynthesis.cancel();

    const speech =
      new SpeechSynthesisUtterance(narration);

    speech.rate = audioSpeed;
    speech.volume = volume;
    speech.lang = "en-US";

    speech.onend = () => {
      if (utterance.current === speech) {
        utterance.current = null;
        setAudioStatus("idle");
      }
    };

    speech.onerror = () => {
      if (utterance.current === speech) {
        utterance.current = null;
        setAudioStatus("idle");

        setNotice(
          "Audio playback could not be completed."
        );
      }
    };

    utterance.current = speech;

    window.speechSynthesis.speak(speech);

    setAudioStatus("playing");
  }

  function changeSpeed(value) {
    stopAudio();
    setAudioSpeed(Number(value));
  }

  function changeVolume(value) {
    stopAudio();
    setVolume(Number(value));
  }

  // ========================================
  // Copy Exhibit Code
  // ========================================

  async function copyCode() {
    if (!item?.code) return;

    try {
      await navigator.clipboard.writeText(
        item.code
      );

      setCopied(true);

      clearTimeout(copyTimer.current);

      copyTimer.current = setTimeout(
        () => setCopied(false),
        2000
      );

    } catch {
      setNotice(
        "Unable to copy automatically. Please copy the displayed code manually."
      );
    }
  }

  // ========================================
  // Submit Visitor Feedback
  // ========================================

  async function submit(e) {
    e.preventDefault();

    if (!user) {
      navigate("/login");
      return;
    }

    if (user.role !== "visitor") {
      setNotice("Only visitors can leave feedback.");
      return;
    }

    if (!comment.trim()) {
      setNotice("Please enter your feedback.");
      return;
    }

    if (submitting) return;

    const submittedId = id;

    try {
      setSubmitting(true);

      const response = await api.post(
        "/visitor/feedback/" + id,
        {
          rating,
          comment: comment.trim(),
        }
      );

      if (activeId.current !== submittedId) return;

      setFeedback((previous) => [
        response.data,
        ...previous,
      ]);

      setComment("");
      setRating(5);

      setNotice(
        "Thanks for sharing your thoughts!"
      );

    } catch (err) {
      if (activeId.current !== submittedId) return;

      setNotice(
        err.response?.data?.message ||
          "Could not submit feedback."
      );

    } finally {
      if (activeId.current === submittedId) {
        setSubmitting(false);
      }
    }
  }

  // ========================================
  // Loading State
  // ========================================

  if (loading) {
    return (
      <div className="shell page-pad mp-exhibit-loading">

        <div className="mp-detail-spinner" />

        <h2>Discovering your exhibit...</h2>

        <p>
          Preparing its history, stories and
          visitor experiences.
        </p>

      </div>
    );
  }

  // ========================================
  // Error State
  // ========================================

  if (error || !item) {
    return (
      <div className="shell page-pad mp-exhibit-loading">

        <Landmark size={65} />

        <h2>Exhibit unavailable</h2>

        <p>
          {error || "Exhibit not found."}
        </p>

        <div className="mp-error-actions">

          <button
            className="btn btn-dark"
            onClick={() =>
              setReload((previous) => previous + 1)
            }
          >
            <RefreshCw size={17} />
            Try again
          </button>

          <Link
            to="/"
            className="btn btn-secondary"
          >
            Back to collection
          </Link>

        </div>

      </div>
    );
  }

  const saved = (favorites || []).some(
    (exhibit) => exhibit._id === id
  );

  const added = (builder || []).some(
    (exhibit) => exhibit._id === id
  );

  const highlights = Array.isArray(item.highlights)
    ? item.highlights
    : [];

  const details = [
    {
      icon: Landmark,
      label: "Collection",
      value: item.category,
    },
    {
      icon: History,
      label: "Historical period",
      value: item.era,
    },
    {
      icon: MapPin,
      label: "Gallery location",
      value: item.location,
    },
    {
      icon: Clock3,
      label: "Estimated visit",
      value: item.duration
        ? `${item.duration} minutes`
        : "Not specified",
    },
  ];

  return (
    <div className="mp-exhibit-page">

      {/* ========================================
          Exhibit Hero Banner
      ======================================== */}

      <section className="mp-detail-hero">

        <div className="mp-detail-hero-image">

          <ExhibitImage
            src={item.image}
            alt={item.title}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
            }}
          />

        </div>

        <div className="mp-detail-hero-overlay" />

        <motion.div
          className="shell mp-detail-hero-content"
          initial="hidden"
          animate="visible"
          variants={stagger}
        >

          <motion.div variants={reveal}>

            <Link
              to="/"
              className="mp-detail-back"
            >
              <ArrowLeft size={17} />

              Back to collection
            </Link>

          </motion.div>

          <motion.div
            className="mp-detail-badges"
            variants={reveal}
          >

            <span>
              <Landmark size={14} />
              {item.category}
            </span>

            {item.era && (
              <span>
                <History size={14} />
                {item.era}
              </span>
            )}

            {item.featured && (
              <span>
                <Sparkles size={14} />
                Featured exhibit
              </span>
            )}

          </motion.div>

          <motion.h1 variants={reveal}>
            {item.title}
          </motion.h1>

          <motion.p variants={reveal}>
            {item.subtitle || item.description}
          </motion.p>

          <motion.div
            className="mp-hero-meta"
            variants={reveal}
          >

            {item.duration && (
              <span>
                <Clock3 size={17} />
                {item.duration} min experience
              </span>
            )}

            {(narration || item.audio) && (
              <span>
                <Headphones size={17} />
                Audio narration available
              </span>
            )}

            <span>
              <Star size={17} />

              {ratingStats.total
                ? `${ratingStats.average.toFixed(1)} / 5`
                : "Not yet rated"}
            </span>

          </motion.div>

        </motion.div>

      </section>

      {/* ========================================
          Main Content
      ======================================== */}

      <div className="shell mp-detail-layout">

        <div className="mp-detail-main">

          {/* Historical Story */}

          <motion.section
            className="mp-detail-section"
            variants={reveal}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
          >

            <div className="mp-detail-eyebrow">
              <BookOpen size={17} />

              BEHIND THE EXHIBIT
            </div>

            <h2>
              A story to <em>remember.</em>
            </h2>

            <p className="mp-detail-lead">
              {item.description}
            </p>

            <div className="mp-story-content">
              {item.story ||
                "More historical information will be available soon."}
            </div>

          </motion.section>

          {/* Exhibit Overview */}

          <motion.section
            className="mp-detail-section"
            variants={reveal}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
          >

            <div className="mp-detail-eyebrow">
              <Compass size={17} />

              KNOW THE EXHIBIT
            </div>

            <h2>Exhibit at a glance</h2>

            <div className="mp-overview-grid">

              {details.map((detail) => {
                const Icon = detail.icon;

                return (
                  <motion.div
                    key={detail.label}
                    className="mp-overview-card"
                    whileHover={{ y: -4 }}
                  >

                    <div className="mp-overview-icon">
                      <Icon size={23} />
                    </div>

                    <div>
                      <small>
                        {detail.label}
                      </small>

                      <strong>
                        {detail.value ||
                          "Not specified"}
                      </strong>
                    </div>

                  </motion.div>
                );
              })}

            </div>

          </motion.section>

          {/* Exhibit Highlights */}

          {highlights.length > 0 && (

            <motion.section
              className="mp-detail-section"
              variants={stagger}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
            >

              <div className="mp-detail-eyebrow">
                <Lightbulb size={17} />

                DISCOVER THE DETAILS
              </div>

              <h2>What to look for</h2>

              <p className="mp-detail-muted">
                Pay attention to these important
                details during your visit.
              </p>

              <div className="mp-highlight-grid">

                {highlights.map((highlight, index) => (

                  <motion.div
                    key={`${highlight}-${index}`}
                    className="mp-highlight-card"
                    variants={reveal}
                    whileHover={{ x: 4 }}
                  >

                    <span className="mp-highlight-number">
                      {String(index + 1).padStart(2, "0")}
                    </span>

                    <div>
                      <strong>{highlight}</strong>

                      <small>
                        Exhibit highlight
                      </small>
                    </div>

                    <Sparkles size={18} />

                  </motion.div>

                ))}

              </div>

            </motion.section>

          )}

          {/* Visitor Learning Tips */}

          <motion.section
            className="mp-discovery-box"
            variants={reveal}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
          >

            <div className="mp-discovery-icon">
              <Lightbulb size={30} />
            </div>

            <div>

              <h3>Make your discovery meaningful</h3>

              <p>
                Take a moment to observe the exhibit
                closely. Consider its historical
                context, craftsmanship and cultural
                significance.
              </p>

              <p>
                Listen to the narration, explore
                the highlights and share something
                interesting you learned during
                your visit.
              </p>

            </div>

          </motion.section>

          {/* ========================================
              Visitor Feedback
          ======================================== */}

          <motion.section
            className="mp-detail-section mp-feedback-section"
            variants={reveal}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
          >

            <div className="mp-detail-eyebrow">
              <MessageSquare size={17} />

              VISITOR EXPERIENCES
            </div>

            <h2>
              Visitor <em>voices.</em>
            </h2>

            <p className="mp-detail-muted">
              Discover what other visitors think
              about this exhibit.
            </p>

            {/* Rating Summary */}

            <div className="mp-rating-summary">

              <div className="mp-rating-average">

                <strong>
                  {ratingStats.total
                    ? ratingStats.average.toFixed(1)
                    : "—"}
                </strong>

                <div className="mp-rating-stars">

                  {[1, 2, 3, 4, 5].map((star) => (

                    <Star
                      key={star}
                      size={18}
                      fill={
                        star <=
                        Math.round(ratingStats.average)
                          ? "currentColor"
                          : "none"
                      }
                    />

                  ))}

                </div>

                <small>
                  {ratingStats.total} visitor ratings
                </small>

              </div>

              <div className="mp-rating-distribution">

                {ratingStats.distribution.map((row) => (

                  <div
                    className="mp-rating-bar-row"
                    key={row.star}
                  >

                    <span>
                      {row.star} ★
                    </span>

                    <div className="mp-rating-track">

                      <motion.div
                        initial={{ width: 0 }}
                        whileInView={{
                          width: `${row.percentage}%`,
                        }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.7 }}
                      />

                    </div>

                    <small>{row.count}</small>

                  </div>

                ))}

              </div>

            </div>

            {/* Feedback Form */}

            {user?.role === "visitor" ? (
            <form
              className="mp-feedback-form"
              onSubmit={submit}
            >

              <h3>Share your experience</h3>

              <label>
                How would you rate this exhibit?
              </label>

              <div className="mp-rating-picker">

                {[1, 2, 3, 4, 5].map((star) => (

                  <motion.button
                    key={star}
                    type="button"
                    whileHover={{ scale: 1.15 }}
                    whileTap={{ scale: 0.9 }}
                    aria-label={`Rate ${star} out of 5`}
                    aria-pressed={rating === star}
                    className={
                      star <= rating ? "selected" : ""
                    }
                    onClick={() => setRating(star)}
                  >

                    <Star
                      size={30}
                      fill={
                        star <= rating
                          ? "currentColor"
                          : "none"
                      }
                    />

                  </motion.button>

                ))}

                <span>
                  {rating === 5
                    ? "Excellent"
                    : rating === 4
                    ? "Very good"
                    : rating === 3
                    ? "Good"
                    : rating === 2
                    ? "Fair"
                    : "Poor"}
                </span>

              </div>

              <textarea
                aria-label="Your exhibit feedback"
                required
                maxLength={1000}
                value={comment}
                onChange={(e) =>
                  setComment(e.target.value)
                }
                placeholder="What did you discover? Share your thoughts about this exhibit..."
              />

              <div className="mp-feedback-footer">

                <small>
                  {comment.length}/1000 characters
                </small>

                <button
                  type="submit"
                  className="btn btn-dark"
                  disabled={submitting}
                >

                  {submitting
                    ? "Submitting..."
                    : "Post feedback"}

                  <Send size={16} />

                </button>

              </div>

            </form>
            ) : (
              <div className="mp-feedback-form mp-review-signin">
                <h3>Share your experience</h3>
                <p>{user ? "Feedback is available to visitor accounts." : "Sign in to rate this exhibit and share your discoveries."}</p>
                {!user && <Link className="mp-detail-action primary" to="/login">Sign in to review <ArrowUpRight size={16} /></Link>}
              </div>
            )}

            {/* Visitor Reviews */}

            <div className="mp-visitor-reviews">

              <h3>
                Visitor reviews ({feedback.length})
              </h3>

              {feedbackError && (
                <p className="mp-detail-muted">
                  {feedbackError}
                </p>
              )}

              <AnimatePresence>

                {feedback.map((review) => (

                  <motion.div
                    key={review._id}
                    className="mp-review-card"
                    initial={{
                      opacity: 0,
                      y: 15,
                    }}
                    animate={{
                      opacity: 1,
                      y: 0,
                    }}
                    layout
                  >

                    <div className="mp-review-header">

                      <div className="mp-review-avatar">

                        {(review.name || "Visitor")
                          .charAt(0)
                          .toUpperCase()}

                      </div>

                      <div className="mp-review-person">

                        <strong>
                          {review.name || "Visitor"}
                        </strong>

                        {review.createdAt && (
                          <small>
                            {new Date(
                              review.createdAt
                            ).toLocaleDateString()}
                          </small>
                        )}

                      </div>

                      <div className="mp-rating-stars">

                        {[1, 2, 3, 4, 5].map((star) => (

                          <Star
                            key={star}
                            size={15}
                            fill={
                              star <= review.rating
                                ? "currentColor"
                                : "none"
                            }
                          />

                        ))}

                      </div>

                    </div>

                    <p>{review.comment}</p>

                  </motion.div>

                ))}

              </AnimatePresence>

              {!feedback.length && !feedbackError && (

                <div className="mp-no-reviews">

                  <MessageSquare size={35} />

                  <h4>No reviews yet</h4>

                  <p>
                    Be the first visitor to share
                    your experience.
                  </p>

                </div>

              )}

            </div>

          </motion.section>

        </div>

        {/* ========================================
            Exhibit Sidebar
        ======================================== */}

        <aside className="mp-detail-sidebar">

          <motion.div
            className="mp-sidebar-card"
            initial={{
              opacity: 0,
              x: 20,
            }}
            animate={{
              opacity: 1,
              x: 0,
            }}
          >

            <div className="mp-detail-eyebrow">
              EXHIBIT INFORMATION
            </div>

            <h3>Plan your discovery</h3>

            {details.map((detail) => {
              const Icon = detail.icon;

              return (
                <div
                  className="mp-sidebar-detail"
                  key={detail.label}
                >

                  <Icon size={20} />

                  <div>

                    <small>{detail.label}</small>

                    <strong>
                      {detail.value ||
                        "Not specified"}
                    </strong>

                  </div>

                </div>
              );
            })}

            <div className="mp-exhibit-code-box">

              <Hash size={20} />

              <div>

                <small>EXHIBIT CODE</small>

                <strong>
                  {item.code || "Unavailable"}
                </strong>

              </div>

              <button
                type="button"
                onClick={copyCode}
                disabled={!item.code}
                title="Copy exhibit code"
                aria-label="Copy exhibit code"
              >

                {copied
                  ? <CheckCircle size={18} />
                  : <Copy size={18} />}

              </button>

            </div>

            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              className="mp-detail-action primary"
              onClick={() => visitorAction(() => toggleBuilder(item))}
              aria-pressed={added}
              disabled={Boolean(user && user.role !== "visitor")}
            >

              {added
                ? <Check size={19} />
                : <Plus size={19} />}

              {added
                ? "Remove from my tour"
                : "Add to my tour"}

            </motion.button>

            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              className={
                "mp-detail-action secondary " +
                (saved ? "saved" : "")
              }
              onClick={() => visitorAction(() => toggleFavorite(id))}
              aria-pressed={saved}
              disabled={Boolean(user && user.role !== "visitor")}
            >

              <Heart
                size={19}
                fill={
                  saved ? "currentColor" : "none"
                }
              />

              {saved
                ? "Saved to favorites"
                : "Save to favorites"}

            </motion.button>

          </motion.div>

          {/* ========================================
              Enhanced Audio Player
          ======================================== */}

          <motion.div
            className="mp-audio-card"
            initial={{
              opacity: 0,
              y: 20,
            }}
            animate={{
              opacity: 1,
              y: 0,
            }}
            transition={{ delay: 0.2 }}
          >

            <div className="mp-audio-icon">
              <Headphones size={32} />
            </div>

            <span className="mp-audio-eyebrow">
              AUDIO EXPERIENCE
            </span>

            <h3>Listen to the story</h3>

            <p>
              Experience the exhibit through
              narrated storytelling.
            </p>

            {/* Animated Audio Wave */}

            <div
              className={
                "mp-audio-wave " +
                (audioStatus === "playing"
                  ? "playing"
                  : "")
              }
              aria-hidden="true"
            >

              {Array.from(
                { length: 22 },
                (_, index) => (

                  <span
                    key={index}
                    style={{
                      height:
                        12 + ((index * 17) % 34),
                      animationDelay:
                        `${index * 0.06}s`,
                    }}
                  />

                )
              )}

            </div>

            <div className="mp-audio-status">

              {audioStatus === "playing"
                ? "Now playing narration"
                : audioStatus === "paused"
                ? "Narration paused"
                : narration
                ? "Ready to listen"
                : "Narration unavailable"}

            </div>

            <div className="mp-audio-controls">

              <motion.button
                type="button"
                className="mp-audio-play"
                whileTap={{ scale: 0.9 }}
                onClick={playAudio}
                disabled={!narration}
                aria-label={
                  audioStatus === "playing"
                    ? "Pause narration"
                    : "Play narration"
                }
              >

                {audioStatus === "playing"
                  ? <Pause size={24} />
                  : <Play size={24} />}

              </motion.button>

              <button
                type="button"
                className="mp-audio-stop"
                onClick={stopAudio}
                disabled={audioStatus === "idle"}
                aria-label="Stop narration"
              >

                <Square size={17} />

              </button>

            </div>

            <div className="mp-audio-setting">

              <label htmlFor="audio-speed">
                Playback speed
              </label>

              <select
                id="audio-speed"
                value={audioSpeed}
                onChange={(e) =>
                  changeSpeed(e.target.value)
                }
              >

                <option value={0.75}>0.75x</option>
                <option value={0.9}>0.9x</option>
                <option value={1}>1x</option>
                <option value={1.25}>1.25x</option>
                <option value={1.5}>1.5x</option>

              </select>

            </div>

            <div className="mp-volume-control">

              <Volume2 size={18} />

              <input
                type="range"
                min="0"
                max="1"
                step="0.1"
                value={volume}
                aria-label="Narration volume"
                onChange={(e) =>
                  changeVolume(e.target.value)
                }
              />

              <small>
                {Math.round(volume * 100)}%
              </small>

            </div>

            <button
              type="button"
              className="mp-transcript-button"
              disabled={!narration}
              aria-expanded={showTranscript}
              onClick={() =>
                setShowTranscript((previous) => !previous)
              }
            >

              <BookOpen size={16} />

              {showTranscript
                ? "Hide transcript"
                : "Read transcript"}

            </button>

            <AnimatePresence>

              {showTranscript && (

                <motion.div
                  className="mp-audio-transcript"
                  initial={{
                    opacity: 0,
                    height: 0,
                  }}
                  animate={{
                    opacity: 1,
                    height: "auto",
                  }}
                  exit={{
                    opacity: 0,
                    height: 0,
                  }}
                >

                  <p>{narration}</p>

                </motion.div>

              )}

            </AnimatePresence>

            
<small className="mp-audio-note">
  Powered by your browser's speech
  synthesis. Changing speed or volume
  restarts playback.
</small>

{/* Recorded Audio Guide - NEW */}

{item.audio && (
  <motion.div
    className="mp-external-audio"
    initial={{ opacity: 0, y: 10 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.4 }}
  >
    <h3>Recorded Audio Guide</h3>

    <p>
      Listen to the recorded narration
      for this museum exhibit.
    </p>

    <audio
      ref={recordedAudioRef}
      controls
      preload="none"
      src={item.audio}
      onPlay={stopAudio}
    />
  </motion.div>
)}

</motion.div>

{/* Visitor Tips */}


          <div className="mp-sidebar-card">

            <div className="mp-detail-eyebrow">
              VISITOR TIPS
            </div>

            <h3>Enjoy your museum visit</h3>

            <div className="mp-visit-tip">
              <CheckCircle size={18} />

              Take time to observe important details.
            </div>

            <div className="mp-visit-tip">
              <CheckCircle size={18} />

              Use headphones for the audio guide.
            </div>

            <div className="mp-visit-tip">
              <CheckCircle size={18} />

              Save exhibits you want to revisit.
            </div>

            <div className="mp-visit-tip">
              <CheckCircle size={18} />

              Follow museum photography guidelines.
            </div>

            <Link
              to={user?.role === "visitor" ? "/tours" : user ? "/admin/dashboard" : "/login"}
              className="mp-sidebar-link"
            >

              {user?.role === "visitor" ? "Explore my tours" : user ? "Admin dashboard" : "Sign in to plan a tour"}

              <ArrowUpRight size={17} />

            </Link>

          </div>

        </aside>

      </div>

      {/* ========================================
          Related Exhibits
      ======================================== */}

      {related.length > 0 && (

        <motion.section
          className="shell mp-related-section"
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          variants={stagger}
        >

          <div className="mp-related-header">

            <div>

              <div className="mp-detail-eyebrow">
                <Sparkles size={17} />

                CONTINUE YOUR DISCOVERY
              </div>

              <h2>
                You may also <em>like.</em>
              </h2>

              <p>
                Explore more exhibits from the{" "}
                {item.category} collection.
              </p>

            </div>

            <Link
              to="/"
              className="btn btn-secondary"
            >

              View collection

              <ArrowUpRight size={17} />

            </Link>

          </div>

          <div className="mp-related-grid">

            {related.map((exhibit) => (

              <motion.div
                key={exhibit._id}
                variants={reveal}
              >

                <ExhibitCard item={exhibit} />

              </motion.div>

            ))}

          </div>

        </motion.section>

      )}

    </div>
  );
}