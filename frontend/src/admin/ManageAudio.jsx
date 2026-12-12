
import React, {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  motion,
  AnimatePresence,
  useReducedMotion,
} from "framer-motion";

import {
  Headphones,
  Save,
  Play,
  Pause,
  Square,
  Volume2,
  Search,
  RefreshCw,
  Landmark,
  Mic,
  MicOff,
  Clock,
  CheckCircle,
  AlertTriangle,
  Sparkles,
  FileText,
  Music,
  BookOpen,
  Layers,
  X,
  RotateCcw,
  Lightbulb,
} from "lucide-react";

import toast from "react-hot-toast";
import adminApi from "./adminApi";
import "./ManageAudio.css";

// ========================================
// Helper Functions
// ========================================

function wordCount(text) {
  return String(text || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
}

function estimateDuration(text, rate = 1) {
  return Math.ceil(
    (wordCount(text) / (150 * rate)) * 60
  );
}

function formatDuration(seconds) {
  const minutes = Math.floor(seconds / 60);
  const remaining = seconds % 60;

  return `${minutes}:${String(remaining).padStart(
    2,
    "0"
  )}`;
}

function hasAudio(exhibit) {
  return Boolean(
    exhibit.audioText?.trim() ||
    exhibit.audio?.trim()
  );
}

function validAudioURL(value) {
  if (!value.trim()) return true;

  try {
    const url = new URL(value);

    return ["http:", "https:"].includes(
      url.protocol
    );
  } catch {
    return false;
  }
}

// ========================================
// Animated Sound Wave
// ========================================

function SoundWave({ playing }) {
  return (
    <div
      className={`ma-wave ${
        playing ? "playing" : ""
      }`}
      aria-hidden="true"
    >
      {Array.from({ length: 32 }, (_, index) => (
        <span
          key={index}
          style={{
            height: `${
              8 +
              Math.abs(Math.sin(index * 1.7)) * 27
            }px`,
            animationDelay: `${index * 0.045}s`,
          }}
        />
      ))}
    </div>
  );
}

// ========================================
// Main Component
// ========================================

export default function ManageAudio() {
  const [exhibits, setExhibits] = useState([]);
  const [drafts, setDrafts] = useState({});
  const [saving, setSaving] = useState({});

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [status, setStatus] = useState("all");
  const [sort, setSort] = useState("name");

  const [voices, setVoices] = useState([]);
  const [voiceURI, setVoiceURI] = useState("");
  const [rate, setRate] = useState(1);
  const [volume, setVolume] = useState(1);

  const [activeId, setActiveId] = useState(null);
  const [playback, setPlayback] = useState("idle");

  const utteranceRef = useRef(null);
  const playbackSession = useRef(0);
  const activeAudioRef = useRef(null);
  const savingIds = useRef(new Set());

  const reduceMotion = useReducedMotion();

  const speechSupported =
    typeof window !== "undefined" &&
    "speechSynthesis" in window &&
    "SpeechSynthesisUtterance" in window;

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
          { signal: controller.signal }
        );

        if (controller.signal.aborted) return;

        if (!Array.isArray(data)) {
          throw new Error(
            "Invalid exhibit response"
          );
        }

        setExhibits(data);

        const initialDrafts = {};

        data.forEach((item) => {
          initialDrafts[item._id] = {
            audioText: item.audioText || "",
            audio: item.audio || "",
          };
        });

        setDrafts(initialDrafts);
      } catch (err) {
        if (controller.signal.aborted) return;

        setError(
          err.response?.data?.message ||
            "Unable to load audio guides."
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
  // Load Browser Voices
  // ========================================

  useEffect(() => {
    if (!speechSupported) return;

    const synthesis = window.speechSynthesis;

    function loadVoices() {
      const available = synthesis.getVoices();

      setVoices(available);

      setVoiceURI((current) => {
        if (
          available.some(
            (voice) => voice.voiceURI === current
          )
        ) {
          return current;
        }

        const preferred =
          available.find(
            (voice) => voice.lang === "en-IN"
          ) ||
          available.find(
            (voice) => voice.lang === "en-GB"
          ) ||
          available.find(
            (voice) => voice.lang.startsWith("en")
          ) ||
          available[0];

        return preferred?.voiceURI || "";
      });
    }

    loadVoices();

    synthesis.addEventListener(
      "voiceschanged",
      loadVoices
    );

    return () => {
      synthesis.removeEventListener(
        "voiceschanged",
        loadVoices
      );

      playbackSession.current += 1;
      synthesis.cancel();
    };
  }, [speechSupported]);

  // ========================================
  // Stop Playback
  // ========================================

  function stopSpeech() {
    playbackSession.current += 1;

    if (speechSupported) {
      window.speechSynthesis.cancel();
    }

    utteranceRef.current = null;

    setActiveId(null);
    setPlayback("idle");
  }

  function stopAllPlayback() {
    stopSpeech();

    activeAudioRef.current?.pause();
    activeAudioRef.current = null;
  }

  useEffect(() => {
    return () => {
      activeAudioRef.current?.pause();
    };
  }, []);

  // ========================================
  // Statistics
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

  const readyCount =
    exhibits.filter(hasAudio).length;

  const missingCount =
    exhibits.length - readyCount;

  const scriptCount = exhibits.filter(
    (item) => item.audioText?.trim()
  ).length;

  const fileCount = exhibits.filter(
    (item) => item.audio?.trim()
  ).length;

  const coverage = exhibits.length
    ? Math.round(
        (readyCount / exhibits.length) * 100
      )
    : 0;

  const totalSeconds = exhibits.reduce(
    (total, item) =>
      total + estimateDuration(item.audioText),
    0
  );

  const stats = [
    {
      label: "Total Exhibits",
      value: exhibits.length,
      icon: Landmark,
      color: "#7c3aed",
      description: "Museum collection",
    },
    {
      label: "Audio Configured",
      value: readyCount,
      icon: Headphones,
      color: "#059669",
      description: "Saved script or audio URL",
    },
    {
      label: "Missing Audio",
      value: missingCount,
      icon: MicOff,
      color: "#d97706",
      description: "Requires an audio guide",
    },
    {
      label: "Audio Coverage",
      value: `${coverage}%`,
      icon: CheckCircle,
      color: "#2563eb",
      description: "Collection coverage",
    },
  ];

  // ========================================
  // Search, Filters and Sorting
  // ========================================

  const filteredExhibits = useMemo(() => {
    const query = search.trim().toLowerCase();

    return exhibits
      .filter((item) => {
        const searchable = [
          item.title,
          item.code,
          item.category,
          item.location,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();

        const matchesSearch =
          searchable.includes(query);

        const matchesCategory =
          category === "all" ||
          item.category === category;

        const matchesStatus =
          status === "all" ||
          (status === "ready" &&
            hasAudio(item)) ||
          (status === "missing" &&
            !hasAudio(item)) ||
          (status === "script" &&
            Boolean(item.audioText?.trim())) ||
          (status === "file" &&
            Boolean(item.audio?.trim()));

        return (
          matchesSearch &&
          matchesCategory &&
          matchesStatus
        );
      })
      .sort((a, b) => {
        switch (sort) {
          case "name-desc":
            return (b.title || "").localeCompare(
              a.title || ""
            );

          case "longest":
            return (
              wordCount(b.audioText) -
              wordCount(a.audioText)
            );

          case "shortest":
            return (
              wordCount(a.audioText) -
              wordCount(b.audioText)
            );

          case "missing":
            return (
              Number(hasAudio(a)) -
              Number(hasAudio(b))
            );

          default:
            return (a.title || "").localeCompare(
              b.title || ""
            );
        }
      });
  }, [exhibits, search, category, status, sort]);

  // ========================================
  // Draft Management
  // ========================================

  function updateDraft(id, field, value) {
    setDrafts((previous) => ({
      ...previous,
      [id]: {
        ...previous[id],
        [field]: value,
      },
    }));
  }

  function isDirty(exhibit) {
    const draft = drafts[exhibit._id];

    if (!draft) return false;

    return (
      draft.audioText !==
        (exhibit.audioText || "") ||
      draft.audio !== (exhibit.audio || "")
    );
  }

  const unsavedCount =
    exhibits.filter(isDirty).length;

  function resetDraft(exhibit) {
    if (activeId === exhibit._id) {
      stopSpeech();
    }

    setDrafts((previous) => ({
      ...previous,
      [exhibit._id]: {
        audioText: exhibit.audioText || "",
        audio: exhibit.audio || "",
      },
    }));
  }

  function useExhibitStory(exhibit) {
    const text =
      exhibit.story ||
      exhibit.description ||
      "";

    if (!text.trim()) {
      toast.error(
        "This exhibit has no story or description."
      );
      return;
    }

    if (
      drafts[exhibit._id]?.audioText?.trim() &&
      !window.confirm(
        "Replace the current narration draft?"
      )
    ) {
      return;
    }

    updateDraft(
      exhibit._id,
      "audioText",
      text.slice(0, 20000)
    );

    toast.success(
      "Exhibit story copied into narration"
    );
  }

  function refreshExhibits() {
    if (savingIds.current.size) return;

    if (
      unsavedCount &&
      !window.confirm(
        "Discard unsaved audio changes?"
      )
    ) {
      return;
    }

    stopAllPlayback();
    setReloadKey((value) => value + 1);
  }

  // ========================================
  // Save Audio Guide
  // ========================================

  async function saveAudio(exhibit) {
    const id = exhibit._id;

    if (savingIds.current.has(id)) return;

    const draft = drafts[id];

    if (!draft) return;

    const payload = {
      audioText: draft.audioText.trim(),
      audio: draft.audio.trim(),
    };

    if (payload.audioText.length > 20000) {
      toast.error(
        "Narration cannot exceed 20,000 characters."
      );
      return;
    }

    if (!validAudioURL(payload.audio)) {
      toast.error(
        "Enter a valid HTTP or HTTPS audio URL."
      );
      return;
    }

    savingIds.current.add(id);

    setSaving((previous) => ({
      ...previous,
      [id]: true,
    }));

    try {
      const { data } = await adminApi.put(
        `/exhibits/${id}`,
        payload
      );

      const updated = data.exhibit;

      if (
        !updated ||
        updated._id !== id ||
        (updated.audioText || "") !==
          payload.audioText ||
        (updated.audio || "") !== payload.audio
      ) {
        throw new Error(
          "Audio fields were not saved. Check the backend model and allowed fields."
        );
      }

      setExhibits((previous) =>
        previous.map((item) =>
          item._id === id ? updated : item
        )
      );

      setDrafts((previous) => ({
        ...previous,
        [id]: {
          audioText: updated.audioText || "",
          audio: updated.audio || "",
        },
      }));

      toast.success("Audio guide saved");
    } catch (err) {
      toast.error(
        err.response?.data?.message ||
          err.message ||
          "Unable to save audio guide"
      );
    } finally {
      savingIds.current.delete(id);

      setSaving((previous) => ({
        ...previous,
        [id]: false,
      }));
    }
  }

  // ========================================
  // Text-to-Speech Preview
  // ========================================

  function playNarration(exhibit) {
    if (!speechSupported) {
      toast.error(
        "Text-to-speech is unavailable in this browser."
      );
      return;
    }

    const text =
      drafts[exhibit._id]?.audioText?.trim();

    if (!text) {
      toast.error(
        "Enter a narration script first."
      );
      return;
    }

    stopAllPlayback();

    const session = ++playbackSession.current;

    const utterance =
      new SpeechSynthesisUtterance(text);

    const selectedVoice = voices.find(
      (voice) => voice.voiceURI === voiceURI
    );

    if (selectedVoice) {
      utterance.voice = selectedVoice;
      utterance.lang = selectedVoice.lang;
    } else {
      utterance.lang = "en-IN";
    }

    utterance.rate = rate;
    utterance.volume = volume;
    utterance.pitch = 1;

    utterance.onend = () => {
      if (session !== playbackSession.current) {
        return;
      }

      utteranceRef.current = null;
      setActiveId(null);
      setPlayback("idle");
    };

    utterance.onerror = (event) => {
      if (session !== playbackSession.current) {
        return;
      }

      utteranceRef.current = null;
      setActiveId(null);
      setPlayback("idle");

      if (
        !["canceled", "interrupted"].includes(
          event.error
        )
      ) {
        toast.error(
          "Narration playback failed."
        );
      }
    };

    utteranceRef.current = utterance;

    setActiveId(exhibit._id);
    setPlayback("playing");

    try {
      window.speechSynthesis.speak(utterance);
    } catch {
      stopSpeech();
      toast.error("Unable to start narration.");
    }
  }

  function togglePlayback(exhibit) {
    if (
      activeId === exhibit._id &&
      playback === "playing"
    ) {
      window.speechSynthesis.pause();
      setPlayback("paused");
      return;
    }

    if (
      activeId === exhibit._id &&
      playback === "paused"
    ) {
      window.speechSynthesis.resume();
      setPlayback("playing");
      return;
    }

    playNarration(exhibit);
  }

  function handleAudioPlay(event) {
    const element = event.currentTarget;

    stopSpeech();

    if (
      activeAudioRef.current &&
      activeAudioRef.current !== element
    ) {
      activeAudioRef.current.pause();
    }

    activeAudioRef.current = element;

    element.playbackRate = rate;
    element.volume = volume;
  }

  function changeRate(value) {
    stopSpeech();
    setRate(value);

    if (activeAudioRef.current) {
      activeAudioRef.current.playbackRate =
        value;
    }
  }

  function changeVolume(value) {
    stopSpeech();
    setVolume(value);

    if (activeAudioRef.current) {
      activeAudioRef.current.volume = value;
    }
  }

  // Stop narration when its card is filtered out.

  useEffect(() => {
    if (
      activeId &&
      !filteredExhibits.some(
        (item) => item._id === activeId
      )
    ) {
      stopSpeech();
    }
  }, [filteredExhibits, activeId]);

  // Warn before browser reload or closing tab.

  useEffect(() => {
    if (!unsavedCount) return;

    function warn(event) {
      event.preventDefault();
      event.returnValue = "";
    }

    window.addEventListener(
      "beforeunload",
      warn
    );

    return () =>
      window.removeEventListener(
        "beforeunload",
        warn
      );
  }, [unsavedCount]);

  // ========================================
  // Page Interface
  // ========================================

  return (
    <motion.div
      className="ma-page"
      initial={
        reduceMotion
          ? false
          : { opacity: 0, y: 15 }
      }
      animate={{ opacity: 1, y: 0 }}
    >
      {/* Page Heading */}

      <header className="ma-heading">
        <div>
          <span className="ma-eyebrow">
            <Headphones size={15} />
            IMMERSIVE MUSEUM EXPERIENCES
          </span>

          <h1>Audio Guide Management</h1>

          <p>
            Create engaging audio experiences
            for every museum exhibit.
          </p>
        </div>

        <button
          className="ma-secondary"
          onClick={refreshExhibits}
          disabled={
            loading ||
            Object.values(saving).some(Boolean)
          }
        >
          <RefreshCw
            size={17}
            className={loading ? "ma-spin" : ""}
          />

          Refresh Library
        </button>
      </header>

      {/* Hero Banner */}

      <section className="ma-banner">
        <div className="ma-banner-content">
          <span>
            <Sparkles size={15} />
            LISTEN. LEARN. DISCOVER.
          </span>

          <h2>Every artifact has a voice.</h2>

          <p>
            Transform historical descriptions
            into immersive audio journeys.
            Help visitors discover the stories,
            culture and significance behind
            every museum artifact.
          </p>

          <div className="ma-banner-tags">
            <span>
              <Mic size={15} />
              Text-to-Speech
            </span>

            <span>
              <Music size={15} />
              Audio Files
            </span>

            <span>
              <BookOpen size={15} />
              Digital Narration
            </span>
          </div>
        </div>

        <motion.div
          className="ma-banner-art"
          animate={
            reduceMotion
              ? {}
              : { y: [0, -10, 0] }
          }
          transition={{
            duration: 4,
            repeat: Infinity,
          }}
        >
          <Headphones
            size={95}
            strokeWidth={1.2}
          />

          <SoundWave playing={!reduceMotion} />
        </motion.div>
      </section>

      {/* Statistics */}

      <section className="ma-stats">
        {stats.map((stat, index) => {
          const Icon = stat.icon;

          return (
            <motion.article
              className="ma-stat"
              key={stat.label}
              initial={
                reduceMotion
                  ? false
                  : { opacity: 0, y: 20 }
              }
              animate={{ opacity: 1, y: 0 }}
              transition={{
                delay: reduceMotion
                  ? 0
                  : index * 0.08,
              }}
              whileHover={
                reduceMotion ? {} : { y: -5 }
              }
            >
              <div
                className="ma-stat-icon"
                style={{
                  color: stat.color,
                  background: `${stat.color}15`,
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

      {/* Audio Collection Summary */}

      {!loading && !error && (
        <section className="ma-summary">
          <div className="ma-summary-top">
            <div>
              <h2>Audio Collection Overview</h2>

              <p>
                Track the availability of saved
                museum audio guides.
              </p>
            </div>

            <strong>{coverage}%</strong>
          </div>

          <div
            className="ma-progress"
            role="progressbar"
            aria-label="Audio guide coverage"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={coverage}
          >
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${coverage}%` }}
              transition={{
                duration: reduceMotion ? 0 : 0.7,
              }}
            />
          </div>

          <div className="ma-summary-grid">
            <div>
              <FileText size={21} />
              <strong>{scriptCount}</strong>
              <span>Narration Scripts</span>
            </div>

            <div>
              <Music size={21} />
              <strong>{fileCount}</strong>
              <span>Audio File URLs</span>
            </div>

            <div>
              <Clock size={21} />

              <strong>
                {Math.round(totalSeconds / 60)} min
              </strong>

              <span>Estimated Narration</span>
            </div>

            <div>
              <Layers size={21} />
              <strong>{categories.length}</strong>
              <span>Collections</span>
            </div>
          </div>
        </section>
      )}

      {/* Playback Settings */}

      <section className="ma-settings">
        <div className="ma-section-heading">
          <div>
            <h2>Audio Preview Settings</h2>

            <p>
              Customize narration playback
              for administrator previews.
            </p>
          </div>

          <Headphones size={25} />
        </div>

        {!speechSupported && (
          <div className="ma-warning">
            <AlertTriangle size={18} />

            Text-to-speech is not supported by
            this browser. You can still edit
            scripts and preview audio files.
          </div>
        )}

        <div className="ma-settings-grid">
          <label className="ma-field">
            <span>
              <Mic size={16} />
              Narration Voice
            </span>

            <select
              value={voiceURI}
              disabled={!speechSupported}
              onChange={(event) => {
                stopSpeech();
                setVoiceURI(event.target.value);
              }}
            >
              <option value="">
                Browser default
              </option>

              {voices.map((voice) => (
                <option
                  key={voice.voiceURI}
                  value={voice.voiceURI}
                >
                  {voice.name} ({voice.lang})
                </option>
              ))}
            </select>
          </label>

          <label className="ma-field">
            <span>
              <Clock size={16} />
              Playback Speed
            </span>

            <select
              value={rate}
              onChange={(event) =>
                changeRate(
                  Number(event.target.value)
                )
              }
            >
              <option value={0.75}>
                0.75× — Slow
              </option>

              <option value={1}>
                1.0× — Normal
              </option>

              <option value={1.25}>
                1.25× — Fast
              </option>

              <option value={1.5}>
                1.5× — Faster
              </option>
            </select>
          </label>

          <label className="ma-field">
            <span>
              <Volume2 size={16} />
              Volume — {Math.round(volume * 100)}%
            </span>

            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={volume}
              onChange={(event) =>
                changeVolume(
                  Number(event.target.value)
                )
              }
            />
          </label>
        </div>

        <p className="ma-settings-note">
          Changing voice, speed or volume stops
          the current spoken narration.
          Press Play to preview the new settings.
        </p>
      </section>

      {/* Audio Library */}

      <section className="ma-library">
        <div className="ma-section-heading">
          <div>
            <h2>Exhibit Audio Library</h2>

            <p>
              Edit narration scripts and manage
              exhibit audio resources.
            </p>
          </div>

          <span className="ma-count">
            {filteredExhibits.length} exhibits
          </span>
        </div>

        {/* Search Toolbar */}

        <div className="ma-toolbar">
          <div className="ma-search">
            <Search size={18} />

            <input
              aria-label="Search audio guides"
              placeholder="Search exhibits or codes..."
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
            aria-label="Filter category"
            value={category}
            onChange={(event) =>
              setCategory(event.target.value)
            }
          >
            <option value="all">
              All categories
            </option>

            {categories.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter audio status"
            value={status}
            onChange={(event) =>
              setStatus(event.target.value)
            }
          >
            <option value="all">
              All audio statuses
            </option>

            <option value="ready">
              Audio configured
            </option>

            <option value="missing">
              Missing audio
            </option>

            <option value="script">
              Narration script
            </option>

            <option value="file">
              Audio file URL
            </option>
          </select>

          <select
            aria-label="Sort exhibits"
            value={sort}
            onChange={(event) =>
              setSort(event.target.value)
            }
          >
            <option value="name">
              Name A–Z
            </option>

            <option value="name-desc">
              Name Z–A
            </option>

            <option value="longest">
              Longest narration
            </option>

            <option value="shortest">
              Shortest narration
            </option>

            <option value="missing">
              Missing audio first
            </option>
          </select>

          <button
            className="ma-secondary"
            onClick={() => {
              setSearch("");
              setCategory("all");
              setStatus("all");
              setSort("name");
            }}
          >
            Reset
          </button>
        </div>

        {unsavedCount > 0 && (
          <div className="ma-warning">
            <AlertTriangle size={17} />

            {unsavedCount} exhibit(s) have
            unsaved audio changes.
          </div>
        )}

        {/* Loading State */}

        {loading ? (
          <div className="ma-grid">
            {[1, 2, 3, 4].map((item) => (
              <div
                className="ma-skeleton"
                key={item}
              />
            ))}
          </div>
        ) : error ? (
          <div className="ma-empty" role="alert">
            <AlertTriangle size={48} />

            <h3>Unable to load audio guides</h3>

            <p>{error}</p>

            <button
              className="ma-primary"
              onClick={refreshExhibits}
            >
              Try Again
            </button>
          </div>
        ) : !filteredExhibits.length ? (
          <div className="ma-empty">
            <Headphones
              size={60}
              strokeWidth={1}
            />

            <h3>No exhibits found</h3>

            <p>
              Add museum exhibits or change
              your search and filters.
            </p>
          </div>
        ) : (
          <div className="ma-grid">
            <AnimatePresence mode="popLayout">
              {filteredExhibits.map(
                (exhibit, index) => {
                  const id = exhibit._id;

                  const draft = drafts[id] || {
                    audioText: "",
                    audio: "",
                  };

                  const dirty = isDirty(exhibit);

                  const playing =
                    activeId === id &&
                    playback === "playing";

                  const paused =
                    activeId === id &&
                    playback === "paused";

                  const duration =
                    estimateDuration(
                      draft.audioText,
                      rate
                    );

                  const busy = Boolean(saving[id]);

                  return (
                    <motion.article
                      className={`ma-card ${
                        playing ? "active" : ""
                      }`}
                      key={id}
                      layout={!reduceMotion}
                      initial={
                        reduceMotion
                          ? false
                          : {
                              opacity: 0,
                              y: 15,
                            }
                      }
                      animate={{
                        opacity: 1,
                        y: 0,
                      }}
                      exit={{
                        opacity: 0,
                        scale: 0.97,
                      }}
                      transition={{
                        delay: reduceMotion
                          ? 0
                          : Math.min(
                              index * 0.05,
                              0.35
                            ),
                      }}
                    >
                      {/* Exhibit Heading */}

                      <div className="ma-card-header">
                        <div className="ma-card-icon">
                          <Headphones size={27} />
                        </div>

                        <div className="ma-card-title">
                          <span className="ma-code">
                            {exhibit.code}
                          </span>

                          <h3>{exhibit.title}</h3>

                          <p>
                            {exhibit.category ||
                              "Museum Collection"}
                          </p>
                        </div>

                        <span
                          className={`ma-status ${
                            hasAudio(exhibit)
                              ? "ready"
                              : "missing"
                          }`}
                        >
                          {hasAudio(exhibit) ? (
                            <CheckCircle size={13} />
                          ) : (
                            <MicOff size={13} />
                          )}

                          {hasAudio(exhibit)
                            ? "Configured"
                            : "Missing"}
                        </span>
                      </div>

                      {/* Narration Script */}

                      <div className="ma-script">
                        <div className="ma-script-heading">
                          <label
                            htmlFor={`script-${id}`}
                          >
                            <FileText size={16} />
                            Narration Script
                          </label>

                          <button
                            className="ma-text-button"
                            disabled={busy}
                            onClick={() =>
                              useExhibitStory(
                                exhibit
                              )
                            }
                          >
                            <BookOpen size={14} />
                            Use Story
                          </button>
                        </div>

                        <textarea
                          id={`script-${id}`}
                          value={draft.audioText}
                          maxLength={20000}
                          disabled={busy}
                          placeholder="Write an engaging audio narration for this exhibit..."
                          onChange={(event) => {
                            if (activeId === id) {
                              stopSpeech();
                            }

                            updateDraft(
                              id,
                              "audioText",
                              event.target.value
                            );
                          }}
                        />

                        <div className="ma-script-meta">
                          <span>
                            {wordCount(
                              draft.audioText
                            )}{" "}
                            words
                          </span>

                          <span>
                            <Clock size={13} />

                            ~{formatDuration(
                              duration
                            )}
                          </span>

                          <span>
                            {draft.audioText.length}
                            /20000
                          </span>
                        </div>
                      </div>

                      {/* Text-to-Speech Player */}

                      <div className="ma-player">
                        <div className="ma-player-top">
                          <span>
                            <Mic size={15} />
                            Narration Preview
                          </span>

                          <small>
                            {playing
                              ? "Playing"
                              : paused
                              ? "Paused"
                              : "Ready"}
                          </small>
                        </div>

                        <div className="ma-controls">
                          <button
                            className="ma-play"
                            disabled={
                              !speechSupported ||
                              !draft.audioText.trim()
                            }
                            aria-label={
                              playing
                                ? "Pause narration"
                                : paused
                                ? "Resume narration"
                                : "Play narration"
                            }
                            onClick={() =>
                              togglePlayback(
                                exhibit
                              )
                            }
                          >
                            {playing ? (
                              <Pause
                                size={21}
                                fill="currentColor"
                              />
                            ) : (
                              <Play
                                size={21}
                                fill="currentColor"
                              />
                            )}
                          </button>

                          <SoundWave
                            playing={playing}
                          />

                          <button
                            className="ma-stop"
                            disabled={activeId !== id}
                            aria-label="Stop narration"
                            onClick={stopSpeech}
                          >
                            <Square
                              size={16}
                              fill="currentColor"
                            />
                          </button>
                        </div>

                        <div className="ma-player-meta">
                          <span>
                            Browser Text-to-Speech
                          </span>

                          <span>{rate}× speed</span>
                        </div>
                      </div>

                      {/* Audio File URL */}

                      <div className="ma-file">
                        <label
                          htmlFor={`audio-${id}`}
                        >
                          <Music size={16} />
                          External Audio URL
                          <small>Optional</small>
                        </label>

                        <input
                          id={`audio-${id}`}
                          type="url"
                          value={draft.audio}
                          disabled={busy}
                          placeholder="https://example.com/guide.mp3"
                          onChange={(event) =>
                            updateDraft(
                              id,
                              "audio",
                              event.target.value
                            )
                          }
                        />

                        {draft.audio.trim() &&
                          validAudioURL(
                            draft.audio
                          ) && (
                            <audio
                              key={draft.audio}
                              controls
                              preload="none"
                              src={draft.audio.trim()}
                              onPlay={handleAudioPlay}
                              onError={() =>
                                toast.error(
                                  "Unable to play this audio URL."
                                )
                              }
                            />
                          )}

                        <p>
                          Use a direct link to
                          an accessible audio file.
                        </p>
                      </div>

                      {/* Save Actions */}

                      <div className="ma-card-footer">
                        <span
                          className={`ma-save-state ${
                            dirty ? "dirty" : ""
                          }`}
                        >
                          {dirty ? (
                            <>
                              <AlertTriangle size={14} />
                              Unsaved changes
                            </>
                          ) : (
                            <>
                              <CheckCircle size={14} />
                              No unsaved changes
                            </>
                          )}
                        </span>

                        <div>
                          <button
                            className="ma-secondary"
                            disabled={!dirty || busy}
                            onClick={() =>
                              resetDraft(exhibit)
                            }
                          >
                            <RotateCcw size={15} />
                            Reset
                          </button>

                          <button
                            className="ma-primary"
                            disabled={!dirty || busy}
                            onClick={() =>
                              saveAudio(exhibit)
                            }
                          >
                            {busy ? (
                              <RefreshCw
                                size={16}
                                className="ma-spin"
                              />
                            ) : (
                              <Save size={16} />
                            )}

                            {busy
                              ? "Saving..."
                              : "Save Audio"}
                          </button>
                        </div>
                      </div>
                    </motion.article>
                  );
                }
              )}
            </AnimatePresence>
          </div>
        )}
      </section>

      {/* Audio Creation Guide */}

      <section className="ma-guide">
        <div className="ma-section-heading">
          <div>
            <h2>Create Better Audio Guides</h2>

            <p>
              Make museum narration informative,
              accessible and engaging.
            </p>
          </div>
        </div>

        <div className="ma-guide-grid">
          {[
            {
              icon: BookOpen,
              title: "Tell a Story",
              description:
                "Introduce the artifact, explain its history and highlight interesting cultural facts.",
            },
            {
              icon: Clock,
              title: "Keep It Concise",
              description:
                "Aim for a focused narration of approximately one to three minutes.",
            },
            {
              icon: Mic,
              title: "Preview the Narration",
              description:
                "Listen to the script and check pronunciation, clarity and pacing.",
            },
            {
              icon: Headphones,
              title: "Improve Accessibility",
              description:
                "Provide readable transcripts and use clear language for different audiences.",
            },
          ].map((item, index) => {
            const Icon = item.icon;

            return (
              <motion.article
                key={item.title}
                className="ma-guide-card"
                initial={
                  reduceMotion
                    ? false
                    : { opacity: 0, y: 20 }
                }
                whileInView={{
                  opacity: 1,
                  y: 0,
                }}
                viewport={{ once: true }}
                transition={{
                  delay: reduceMotion
                    ? 0
                    : index * 0.1,
                }}
              >
                <div>
                  <Icon size={25} />
                </div>

                <h3>{item.title}</h3>

                <p>{item.description}</p>
              </motion.article>
            );
          })}
        </div>
      </section>

      <section className="ma-bottom-tip">
        <Lightbulb size={30} />

        <div>
          <h3>Did you know?</h3>

          <p>
            MusePath can read narration scripts
            using browser speech synthesis.
            This allows audio guides to work
            without generating and storing a
            separate MP3 file for every exhibit.
          </p>
        </div>
      </section>
    </motion.div>
  );
}
