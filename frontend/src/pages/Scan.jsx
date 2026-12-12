import React, {
  useEffect,
  useRef,
  useState,
} from "react";

import { Link, useNavigate } from "react-router-dom";

import {
  motion,
  AnimatePresence,
} from "framer-motion";

import {
  ScanLine,
  Camera,
  CameraOff,
  Keyboard,
  ArrowRight,
  ArrowUpRight,
  QrCode,
  ShieldCheck,
  ShieldAlert,
  Smartphone,
  CheckCircle2,
  AlertCircle,
  Clock3,
  History,
  Trash2,
  ChevronDown,
  Lightbulb,
  Landmark,
  Compass,
  Headphones,
  Loader2,
  Lock,
} from "lucide-react";

import { api, useApp } from "../context/AppContext";

import "./Scan.css";

// ========================================
// Demo Exhibit Codes
// ========================================

const demoCodes = [
  {
    code: "MP-101",
    title: "Egyptian Sarcophagus",
    category: "Ancient History",
  },
  {
    code: "MP-104",
    title: "Abstract Expressions",
    category: "Modern Art",
  },
  {
    code: "MP-107",
    title: "Indus Valley Seal",
    category: "Indian Heritage",
  },
  {
    code: "MP-110",
    title: "Dinosaur Fossils",
    category: "Natural History",
  },
  {
    code: "MP-113",
    title: "Early Telescope",
    category: "Science & Technology",
  },
  {
    code: "MP-122",
    title: "Lunar Exploration",
    category: "Astronomy",
  },
];

// ========================================
// Scanning Instructions
// ========================================

const instructions = [
  {
    icon: QrCode,
    title: "Find the QR code",
    description:
      "Look for the MusePath QR code displayed beside a museum exhibit.",
  },
  {
    icon: Camera,
    title: "Open your camera",
    description:
      "Allow camera access and position the QR code inside the scanning frame.",
  },
  {
    icon: ScanLine,
    title: "Scan the exhibit",
    description:
      "Hold your device steady until the scanner recognizes the exhibit code.",
  },
  {
    icon: Headphones,
    title: "Discover its story",
    description:
      "Explore historical information, interesting facts and available audio guides.",
  },
];

// ========================================
// Frequently Asked Questions
// ========================================

const faqs = [
  {
    question: "Why is my camera not opening?",
    answer:
      "Check whether MusePath has permission to access your camera. Camera scanning requires HTTPS or localhost. Make sure another application is not using your camera.",
  },
  {
    question: "Can I discover exhibits without a camera?",
    answer:
      "Yes. Enter the exhibit code manually in the search field. You will be taken to the same exhibit details page.",
  },
  {
    question: "Can I use MusePath on my smartphone?",
    answer:
      "Yes. MusePath supports mobile browsers. Open the website using a secure HTTPS connection and allow camera access.",
  },
  {
    question: "Why is my QR code not recognized?",
    answer:
      "Make sure the QR code is clearly visible, properly illuminated and belongs to an exhibit registered in MusePath.",
  },
  {
    question: "Does MusePath record my camera footage?",
    answer:
      "The scanner processes camera frames in your browser to recognize QR codes. This scanner does not upload or store camera recordings.",
  },
  {
    question: "Where is my scan history stored?",
    answer:
      "Recent successful exhibit lookups are stored locally in your browser for your account. You can clear this history whenever you want.",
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
      duration: 0.4,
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
// Read Local Scan History
// ========================================

function readHistory(key) {
  try {
    const data = JSON.parse(
      localStorage.getItem(key) || "[]"
    );

    return Array.isArray(data) ? data : [];

  } catch {
    return [];
  }
}

// ========================================
// Camera Error Messages
// ========================================

function getCameraError(error) {
  switch (error?.name) {
    case "NotAllowedError":
    case "PermissionDeniedError":
      return (
        "Camera permission was denied. Allow camera access " +
        "from your browser's site settings and try again."
      );

    case "NotFoundError":
    case "DevicesNotFoundError":
      return "No camera was detected on this device.";

    case "NotReadableError":
    case "TrackStartError":
      return (
        "Your camera may be in use by another application. " +
        "Close other camera applications and try again."
      );

    case "OverconstrainedError":
      return "The selected camera is unavailable.";

    case "SecurityError":
      return "Camera access is blocked by browser security settings.";

    default:
      return (
        "Unable to open the camera. Check camera permissions " +
        "or enter the exhibit code manually."
      );
  }
}

// ========================================
// Extract Exhibit Code
// ========================================

function extractCode(raw) {
  const value = String(raw || "").trim();

  if (!value) return "";

  try {
    const url = new URL(value);

    if (
      url.protocol !== "https:" &&
      url.protocol !== "http:"
    ) {
      return "";
    }

    const code =
      url.searchParams.get("code") ||
      url.pathname
        .split("/")
        .filter(Boolean)
        .pop();

    return String(code || "")
      .trim()
      .toUpperCase();

  } catch {
    return value.toUpperCase();
  }
}

// ========================================
// Scan Page
// ========================================

export default function Scan() {
  const navigate = useNavigate();

  const { user } = useApp();

  const historyKey =
    `musepath_scan_history_${user?.id || user?._id || "guest"}`;

  const [code, setCode] = useState("");

  const [error, setError] = useState("");

  const [scanning, setScanning] = useState(false);

  const [starting, setStarting] = useState(false);

  const [searching, setSearching] = useState(false);

  const [permission, setPermission] =
    useState("unknown");

  const [history, setHistory] = useState(
    () => readHistory(historyKey)
  );

  const [activeFaq, setActiveFaq] = useState(null);

  const videoRef = useRef(null);

  const controlsRef = useRef(null);

  const streamRef = useRef(null);

  const mountedRef = useRef(false);

  const lookupLock = useRef(false);

  const cameraSession = useRef(0);

  const requestRef = useRef(null);

  const secureContext = window.isSecureContext;

  const cameraSupported = Boolean(
    navigator.mediaDevices?.getUserMedia
  );

  // ========================================
  // Camera Cleanup
  // ========================================

  function releaseCamera() {
    cameraSession.current += 1;

    try {
      controlsRef.current?.stop();
    } catch {
      // Camera may already be stopped.
    }

    controlsRef.current = null;

    const stream =
      streamRef.current ||
      videoRef.current?.srcObject;

    if (stream?.getTracks) {
      stream.getTracks().forEach((track) => {
        track.stop();
      });
    }

    streamRef.current = null;

    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }

  function stopCamera() {
    releaseCamera();

    if (mountedRef.current) {
      setScanning(false);
      setStarting(false);
    }
  }

  // ========================================
  // Component Lifecycle
  // ========================================

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;

      requestRef.current?.abort();

      releaseCamera();
    };
  }, []);

  useEffect(() => {
    setHistory(readHistory(historyKey));
  }, [historyKey]);

  // ========================================
  // Check Browser Camera Permission
  // ========================================

  useEffect(() => {
    let active = true;

    let permissionStatus;

    async function checkPermission() {
      if (!secureContext) {
        setPermission("insecure");
        return;
      }

      if (!cameraSupported) {
        setPermission("unsupported");
        return;
      }

      if (!navigator.permissions?.query) {
        setPermission("unknown");
        return;
      }

      try {
        permissionStatus =
          await navigator.permissions.query({
            name: "camera",
          });

        if (!active) return;

        setPermission(permissionStatus.state);

        permissionStatus.onchange = () => {
          if (active) {
            setPermission(permissionStatus.state);
          }
        };

      } catch {
        if (active) {
          setPermission("unknown");
        }
      }
    }

    checkPermission();

    return () => {
      active = false;

      if (permissionStatus) {
        permissionStatus.onchange = null;
      }
    };

  }, [secureContext, cameraSupported]);

  // ========================================
  // Save Successful Scan
  // ========================================

  function saveHistory(item, exhibitCode) {
    const record = {
      id: item._id,
      code: item.code || exhibitCode,
      title: item.title,
      category: item.category,
      scannedAt: new Date().toISOString(),
    };

    const previous = readHistory(historyKey);

    const updated = [
      record,

      ...previous.filter(
        (entry) => entry.id !== item._id
      ),
    ].slice(0, 8);

    try {
      localStorage.setItem(
        historyKey,
        JSON.stringify(updated)
      );
    } catch {
      // Lookup still works if storage is unavailable.
    }

    setHistory(updated);
  }

  // ========================================
  // Clear Scan History
  // ========================================

  function clearHistory() {
    try {
      localStorage.removeItem(historyKey);
    } catch {
      // Storage may be unavailable.
    }

    setHistory([]);
  }

  // ========================================
  // Find Exhibit
  // ========================================

  /* async function lookup(raw) {
    if (lookupLock.current) return;

    const value = extractCode(raw);

    if (!value) {
      setError("Please enter a valid exhibit code.");
      return;
    }

    if (value.length > 100) {
      setError("The exhibit code is too long.");
      return;
    }

    lookupLock.current = true;

    setError("");
    setSearching(true);

    stopCamera();

    const controller = new AbortController();

    requestRef.current = controller;

    try {
      const response = await api.get(
        `/exhibits/code/${encodeURIComponent(value)}`,
        {
          signal: controller.signal,
        }
      );

      if (
        !mountedRef.current ||
        controller.signal.aborted
      ) {
        return;
      }

      const item = response.data;

      if (!item?._id) {
        throw new Error("Invalid exhibit response");
      }

      saveHistory(item, value);

      navigate(`/exhibit/${item._id}`);

    } catch (err) {
      if (
        controller.signal.aborted ||
        !mountedRef.current
      ) {
        return;
      }

      if (err.response?.status === 404) {
        setError(
          `No exhibit found for "${value}". Check the code and try again.`
        );

      } else if (err.response?.status === 401) {
        setError(
          "Your session has expired. Please sign in again."
        );

      } else if (!err.response) {
        setError(
          "Unable to connect to MusePath. Check your internet or backend connection."
        );

      } else {
        setError(
          err.response?.data?.message ||
          "Unable to find the exhibit. Please try again."
        );
      }

    } finally {
      lookupLock.current = false;

      if (mountedRef.current) {
        setSearching(false);
      }
    }
  } */
async function lookup(raw) {
  const value = String(raw || "").trim();

  if (!value) {
    setError("Enter an exhibit code.");
    return;
  }

  setError("");

  let extracted = value;
  let exhibitId = null;

  try {
    const url = new URL(value);

    const parts = url.pathname
      .split("/")
      .filter(Boolean);

    const queryCode =
      url.searchParams.get("code");

    const lastPart =
      parts[parts.length - 1];

    if (queryCode) {
      extracted = queryCode;
    } else if (
      parts[parts.length - 2] === "exhibit" &&
      /^[a-fA-F0-9]{24}$/.test(lastPart || "")
    ) {
      exhibitId = lastPart;
    } else {
      extracted = lastPart || value;
    }
  } catch {
    // The visitor entered a normal exhibit code.
  }

  try {
    const endpoint = exhibitId
      ? `/exhibits/${exhibitId}`
      : `/exhibits/code/${
          encodeURIComponent(
            extracted.toUpperCase()
          )
        }`;

    const { data } = await api.get(endpoint);

    navigate(`/exhibit/${data._id}`);
  } catch {
    setError(
      "Unable to find this exhibit. " +
      "Please check the QR code or enter " +
      "the exhibit code manually."
    );
  }
}
  // ========================================
  // Start QR Scanner
  // ========================================

  async function startCamera() {
    if (starting || scanning || searching) return;

    setError("");

    if (!secureContext) {
      setError(
        "Camera scanning requires HTTPS or localhost. " +
        "Open http://localhost:5173 on your development computer " +
        "or use the deployed HTTPS website."
      );

      return;
    }

    if (!cameraSupported) {
      setError(
        "Camera scanning is not supported by this browser. " +
        "Please enter the exhibit code manually."
      );

      return;
    }

    const session = ++cameraSession.current;

    const isCurrent = () =>
      mountedRef.current &&
      cameraSession.current === session;

    setStarting(true);

    let stream;

    try {
      const { BrowserQRCodeReader } =
        await import("@zxing/browser");

      if (!isCurrent()) return;

      stream =
        await navigator.mediaDevices.getUserMedia({
          audio: false,

          video: {
            facingMode: {
              ideal: "environment",
            },

            width: {
              ideal: 1280,
            },

            height: {
              ideal: 720,
            },
          },
        });

      if (!isCurrent()) {
        stream.getTracks().forEach(
          (track) => track.stop()
        );

        return;
      }

      streamRef.current = stream;

      setPermission("granted");

      const reader = new BrowserQRCodeReader();

      const controls =
        await reader.decodeFromStream(
          stream,
          videoRef.current,

          (result, err, scannerControls) => {
            if (!isCurrent()) return;

            if (result && !lookupLock.current) {
              scannerControls?.stop();

              lookup(result.getText());
            }
          }
        );

      if (!isCurrent()) {
        controls.stop();

        stream.getTracks().forEach(
          (track) => track.stop()
        );

        return;
      }

      controlsRef.current = controls;

      setScanning(true);
      setStarting(false);

    } catch (err) {
      if (stream?.getTracks) {
        stream.getTracks().forEach(
          (track) => track.stop()
        );
      }

      if (!isCurrent()) return;

      releaseCamera();

      setScanning(false);
      setStarting(false);

      if (err.name === "NotAllowedError") {
        setPermission("denied");
      }

      setError(getCameraError(err));
    }
  }

  // ========================================
  // Camera Status
  // ========================================

  const status =
    !secureContext
      ? {
          label: "Secure connection required",
          type: "warning",
          icon: ShieldAlert,
        }
      : !cameraSupported
      ? {
          label: "Camera not supported",
          type: "warning",
          icon: CameraOff,
        }
      : permission === "denied"
      ? {
          label: "Camera permission blocked",
          type: "warning",
          icon: ShieldAlert,
        }
      : permission === "granted"
      ? {
          label: "Camera permission granted",
          type: "success",
          icon: ShieldCheck,
        }
      : {
          label: "Ready to request camera access",
          type: "neutral",
          icon: Camera,
        };

  const StatusIcon = status.icon;

  return (
    <div className="shell page-pad mp-scan-page">

      {/* ========================================
          Hero Section
      ======================================== */}

      <motion.section
        className="mp-scan-hero"
        variants={stagger}
        initial="hidden"
        animate="visible"
      >

        <div>

          <motion.div
            className="mp-scan-eyebrow"
            variants={reveal}
          >
            <ScanLine size={17} />

            UNLOCK THE STORY
          </motion.div>

          <motion.h1 variants={reveal}>
            Scan. Discover. <em>Wonder.</em>
          </motion.h1>

          <motion.p variants={reveal}>
            Every artifact has a story to tell.
            Scan an exhibit QR code and discover
            the history, culture and fascinating
            details behind it.
          </motion.p>

          <motion.div
            className="mp-scan-hero-tags"
            variants={reveal}
          >

            <span>
              <ShieldCheck size={16} />
              Private scanning
            </span>

            <span>
              <Smartphone size={16} />
              Mobile friendly
            </span>

            <span>
              <QrCode size={16} />
              QR enabled
            </span>

          </motion.div>

        </div>

        <motion.div
          className="mp-scan-hero-icon"
          animate={{ y: [0, -10, 0] }}
          transition={{
            duration: 4,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          aria-hidden="true"
        >
          <QrCode size={105} strokeWidth={1.2} />

          <div className="mp-scan-hero-line" />
        </motion.div>

      </motion.section>

      {/* ========================================
          Connection Status
      ======================================== */}

      <div className={`mp-scan-status ${status.type}`}>

        <StatusIcon size={21} />

        <div>

          <strong>{status.label}</strong>

          <span>
            {secureContext
              ? "Secure browser context detected."
              : "Manual exhibit code entry is still available."}
          </span>

        </div>

        <Lock size={17} />

      </div>

      {/* ========================================
          Main Scanner Layout
      ======================================== */}

      <div className="mp-scan-layout">

        {/* Camera Scanner */}

        <motion.section
          className="mp-scanner-card"
          variants={reveal}
          initial="hidden"
          animate="visible"
        >

          <div className="mp-scan-eyebrow">
            <Camera size={17} />

            CAMERA SCANNER
          </div>

          <div className="mp-scanner-viewport">

            {/* Keep video mounted for ZXing */}

            <video
              ref={videoRef}
              autoPlay
              muted
              playsInline
              className={
                `mp-scan-video ${
                  scanning ? "visible" : ""
                }`
              }
            />

            {!scanning && (

              <div className="mp-scan-placeholder">

                {starting ? (

                  <Loader2
                    size={65}
                    className="mp-scan-spinner"
                  />

                ) : (

                  <QrCode
                    size={105}
                    strokeWidth={1}
                  />

                )}

                <span>
                  {starting
                    ? "Opening camera..."
                    : "Camera is inactive"}
                </span>

              </div>

            )}

            <div className="mp-scan-frame">

              <span className="corner top-left" />

              <span className="corner top-right" />

              <span className="corner bottom-left" />

              <span className="corner bottom-right" />

              {scanning && (

                <div className="mp-scan-laser" />

              )}

            </div>

            {scanning && (

              <div className="mp-scan-live">

                <span />

                LIVE CAMERA

              </div>

            )}

          </div>

          <h2>Scan an exhibit QR code</h2>

          <p>
            Position the QR code inside the frame.
            Keep your device steady until the
            exhibit is recognized.
          </p>

          <button
            type="button"
            className="mp-scan-primary"
            onClick={
              scanning || starting
                ? stopCamera
                : startCamera
            }
            disabled={
              searching ||
              !secureContext ||
              !cameraSupported
            }
          >

            {scanning || starting ? (
              <CameraOff size={19} />
            ) : (
              <Camera size={19} />
            )}

            {scanning
              ? "Stop camera"
              : starting
              ? "Cancel camera"
              : "Open camera"}

          </button>

          <div className="mp-scan-privacy">

            <ShieldCheck size={15} />

            Camera frames are processed locally.

          </div>

        </motion.section>

        {/* Manual Exhibit Code */}

        <motion.section
          className="mp-manual-card"
          variants={reveal}
          initial="hidden"
          animate="visible"
        >

          <div className="mp-scan-eyebrow">
            <Keyboard size={17} />

            OR ENTER MANUALLY
          </div>

          <div className="mp-manual-icon">

            <Keyboard size={42} />

          </div>

          <h2>Have an exhibit code?</h2>

          <p>
            No camera? No problem. Enter the
            unique code displayed on the exhibit
            label to discover its story.
          </p>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              lookup(code);
            }}
          >

            <label htmlFor="exhibit-code">
              EXHIBIT CODE
            </label>

            <div className="mp-manual-input">

              <QrCode size={21} />

              <input
                id="exhibit-code"
                value={code}
                onChange={(e) =>
                  setCode(e.target.value)
                }
                placeholder="e.g. MP-101"
                autoComplete="off"
                spellCheck={false}
                maxLength={200}
                disabled={searching}
              />

            </div>

            <button
              type="submit"
              className="mp-scan-primary"
              disabled={searching || !code.trim()}
            >

              {searching ? (

                <>
                  <Loader2
                    size={19}
                    className="mp-scan-spinner"
                  />

                  Finding exhibit...
                </>

              ) : (

                <>
                  Find exhibit

                  <ArrowRight size={19} />
                </>

              )}

            </button>

          </form>

          <div className="mp-manual-hint">

            <Lightbulb size={20} />

            <div>

              <strong>Quick tip</strong>

              <p>
                Exhibit codes are not case-sensitive.
                Try MP-101 or MP-104.
              </p>

            </div>

          </div>

        </motion.section>

      </div>

      {/* ========================================
          Error Message
      ======================================== */}

      <AnimatePresence>

        {error && (

          <motion.div
            role="alert"
            className="mp-scan-error"
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
          >

            <AlertCircle size={23} />

            <div>

              <strong>Unable to continue</strong>

              <p>{error}</p>

            </div>

            <button
              type="button"
              onClick={() => setError("")}
            >
              Dismiss
            </button>

          </motion.div>

        )}

      </AnimatePresence>

      {/* ========================================
          How It Works
      ======================================== */}

      <section className="mp-scan-section">

        <div className="mp-scan-eyebrow">
          <Compass size={17} />

          YOUR DISCOVERY JOURNEY
        </div>

        <h2>
          Four steps to <em>discovery.</em>
        </h2>

        <p className="mp-scan-section-description">
          Explore museum exhibits with a simple
          and interactive digital experience.
        </p>

        <motion.div
          className="mp-scan-steps"
          variants={stagger}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
        >

          {instructions.map((item, index) => {
            const Icon = item.icon;

            return (
              <motion.article
                className="mp-scan-step"
                key={item.title}
                variants={reveal}
                whileHover={{ y: -6 }}
              >

                <span className="mp-scan-step-number">
                  0{index + 1}
                </span>

                <div className="mp-scan-step-icon">
                  <Icon size={29} />
                </div>

                <h3>{item.title}</h3>

                <p>{item.description}</p>

              </motion.article>
            );
          })}

        </motion.div>

      </section>

      {/* ========================================
          Demo Exhibit Codes
      ======================================== */}

      <section className="mp-scan-section">

        <div className="mp-scan-eyebrow">
          <Landmark size={17} />

          START EXPLORING
        </div>

        <h2>
          Try an <em>exhibit code.</em>
        </h2>

        <p className="mp-scan-section-description">
          Select an example code to discover
          an exhibit from the demonstration
          collection.
        </p>

        <motion.div
          className="mp-scan-demo-grid"
          variants={stagger}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
        >

          {demoCodes.map((item) => (

            <motion.button
              type="button"
              key={item.code}
              className="mp-scan-demo-card"
              variants={reveal}
              whileHover={{ y: -4 }}
              whileTap={{ scale: 0.98 }}
              disabled={searching}
              onClick={() => {
                setCode(item.code);
                lookup(item.code);
              }}
            >

              <div className="mp-scan-demo-icon">
                <QrCode size={28} />
              </div>

              <div>

                <span className="mp-scan-demo-code">
                  {item.code}
                </span>

                <h3>{item.title}</h3>

                <p>{item.category}</p>

              </div>

              <ArrowUpRight size={18} />

            </motion.button>

          ))}

        </motion.div>

      </section>

      {/* ========================================
          Recent Scan History
      ======================================== */}

      <section className="mp-scan-section">

        <div className="mp-scan-section-heading">

          <div>

            <div className="mp-scan-eyebrow">
              <History size={17} />

              YOUR RECENT DISCOVERIES
            </div>

            <h2>
              Scan <em>history.</em>
            </h2>

            <p className="mp-scan-section-description">
              Revisit exhibits you recently
              discovered using a QR or manual code.
            </p>

          </div>

          {history.length > 0 && (

            <button
              type="button"
              className="mp-scan-clear"
              onClick={clearHistory}
            >

              <Trash2 size={17} />

              Clear history

            </button>

          )}

        </div>

        {history.length > 0 ? (

          <div className="mp-scan-history">

            <AnimatePresence>

              {history.map((item) => (

                <motion.div
                  layout
                  key={item.id}
                  className="mp-scan-history-item"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                >

                  <div className="mp-scan-history-icon">
                    <CheckCircle2 size={24} />
                  </div>

                  <div className="mp-scan-history-info">

                    <h3>{item.title}</h3>

                    <p>
                      {item.code} · {item.category}
                    </p>

                    <span>
                      <Clock3 size={13} />

                      {new Date(
                        item.scannedAt
                      ).toLocaleString()}
                    </span>

                  </div>

                  <Link
                    to={`/exhibit/${item.id}`}
                    className="mp-scan-history-link"
                  >
                    View exhibit

                    <ArrowUpRight size={17} />
                  </Link>

                </motion.div>

              ))}

            </AnimatePresence>

          </div>

        ) : (

          <div className="mp-scan-empty">

            <History size={45} />

            <h3>No recent scans yet</h3>

            <p>
              Your successfully discovered
              exhibits will appear here.
            </p>

          </div>

        )}

      </section>

      {/* ========================================
          FAQ Section
      ======================================== */}

      <section className="mp-scan-section">

        <div className="mp-scan-eyebrow">
          <Lightbulb size={17} />

          NEED SOME HELP?
        </div>

        <h2>
          Frequently asked <em>questions.</em>
        </h2>

        <div className="mp-scan-faq">

          {faqs.map((item, index) => (

            <div
              className={
                `mp-scan-faq-item ${
                  activeFaq === index
                    ? "active"
                    : ""
                }`
              }
              key={item.question}
            >

              <button
                type="button"
                aria-expanded={activeFaq === index}
                onClick={() =>
                  setActiveFaq(
                    activeFaq === index
                      ? null
                      : index
                  )
                }
              >

                <span>{item.question}</span>

                <motion.div
                  animate={{
                    rotate:
                      activeFaq === index
                        ? 180
                        : 0,
                  }}
                >
                  <ChevronDown size={21} />
                </motion.div>

              </button>

              <AnimatePresence initial={false}>

                {activeFaq === index && (

                  <motion.div
                    className="mp-scan-faq-answer"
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
                      duration: 0.25,
                    }}
                  >

                    <p>{item.answer}</p>

                  </motion.div>

                )}

              </AnimatePresence>

            </div>

          ))}

        </div>

      </section>

      {/* ========================================
          Bottom Banner
      ======================================== */}

      <motion.section
        className="mp-scan-banner"
        variants={reveal}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true }}
      >

        <QrCode size={70} strokeWidth={1.2} />

        <div>

          <h2>
            A world of stories awaits.
          </h2>

          <p>
            Every scan opens a new chapter of
            history, creativity and discovery.
          </p>

        </div>

        <Link to="/explore">

          Explore exhibits

          <ArrowUpRight size={18} />

        </Link>

      </motion.section>

    </div>
  );
}