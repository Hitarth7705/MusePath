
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
  QrCode,
  ScanLine,
  Download,
  Printer,
  Copy,
  Search,
  RefreshCw,
  Landmark,
  Layers,
  Clock,
  CheckCircle,
  LayoutGrid,
  List,
  ExternalLink,
  Sparkles,
  AlertTriangle,
  Smartphone,
  ShieldCheck,
  X,
  Maximize2,
  Info,
  Zap,
} from "lucide-react";

import toast from "react-hot-toast";
import adminApi from "./adminApi";
import "./ManageQR.css";

// ========================================
// Main Component
// ========================================

export default function ManageQR() {
  const [exhibits, setExhibits] = useState([]);
  const [codes, setCodes] = useState({});
  const [generating, setGenerating] = useState({});

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [status, setStatus] = useState("all");
  const [sort, setSort] = useState("name");
  const [view, setView] = useState("grid");

  const [preview, setPreview] = useState(null);
  const [bulkGenerating, setBulkGenerating] =
    useState(false);

  const [reloadKey, setReloadKey] = useState(0);

  const reduceMotion = useReducedMotion();

  const busyIds = useRef(new Set());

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

        // Remove old QR previews after refresh.
        setCodes({});
      } catch (err) {
        if (controller.signal.aborted) return;

        setError(
          err.response?.data?.message ||
            "Unable to load museum exhibits."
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
  // Categories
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

  // ========================================
  // Statistics
  // ========================================

  const generatedCount = exhibits.filter(
    (item) => Boolean(codes[item._id])
  ).length;

  const pendingCount =
    exhibits.length - generatedCount;

  const progress = exhibits.length
    ? Math.round(
        (generatedCount / exhibits.length) * 100
      )
    : 0;

  const stats = [
    {
      label: "Total Exhibits",
      value: exhibits.length,
      icon: Landmark,
      color: "#7c3aed",
      description: "Available museum exhibits",
    },
    {
      label: "Generated QR Codes",
      value: generatedCount,
      icon: CheckCircle,
      color: "#059669",
      description: "Generated in this session",
    },
    {
      label: "Pending Generation",
      value: pendingCount,
      icon: Clock,
      color: "#d97706",
      description: "Not generated this session",
    },
    {
      label: "Collections",
      value: categories.length,
      icon: Layers,
      color: "#2563eb",
      description: "Exhibit categories",
    },
  ];

  // ========================================
  // Search, Filter and Sort
  // ========================================

  const filteredExhibits = useMemo(() => {
    const query = search.trim().toLowerCase();

    return exhibits
      .filter((item) => {
        const text = [
          item.title,
          item.code,
          item.category,
          item.location,
          item.era,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();

        const matchesSearch =
          text.includes(query);

        const matchesCategory =
          category === "all" ||
          item.category === category;

        const matchesStatus =
          status === "all" ||
          (status === "generated" &&
            Boolean(codes[item._id])) ||
          (status === "pending" &&
            !codes[item._id]);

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

          case "code":
            return (a.code || "").localeCompare(
              b.code || "",
              undefined,
              { numeric: true }
            );

          case "category":
            return (
              a.category || ""
            ).localeCompare(b.category || "");

          case "newest":
            return (
              new Date(b.createdAt || 0) -
              new Date(a.createdAt || 0)
            );

          default:
            return (a.title || "").localeCompare(
              b.title || ""
            );
        }
      });
  }, [
    exhibits,
    search,
    category,
    status,
    sort,
    codes,
  ]);

  function resetFilters() {
    setSearch("");
    setCategory("all");
    setStatus("all");
    setSort("name");
  }

  // ========================================
  // Generate Individual QR
  // ========================================

  async function generateQR(exhibit, silent = false) {
    const id = exhibit._id;

    if (busyIds.current.has(id)) {
      return false;
    }

    busyIds.current.add(id);

    setGenerating((previous) => ({
      ...previous,
      [id]: true,
    }));

    try {
      const { data } = await adminApi.get(
        `/exhibits/${id}/qr`
      );

      if (
        typeof data.qrCode !== "string" ||
        !data.qrCode.startsWith(
          "data:image/png;base64,"
        )
      ) {
        throw new Error(
          "Invalid QR image received"
        );
      }

      setCodes((previous) => ({
        ...previous,
        [id]: {
          image: data.qrCode,
          url: data.url,
          code: data.code || exhibit.code,
        },
      }));

      if (!silent) {
        toast.success("QR code generated");
      }

      return true;
    } catch (err) {
      if (!silent) {
        toast.error(
          err.response?.data?.message ||
            "QR generation failed"
        );
      }

      return false;
    } finally {
      busyIds.current.delete(id);

      setGenerating((previous) => ({
        ...previous,
        [id]: false,
      }));
    }
  }

  // ========================================
  // Bulk QR Generation
  // ========================================

  async function generateAllQR() {
    if (bulkGenerating || busyIds.current.size) {
      return;
    }

    const pending = filteredExhibits.filter(
      (item) => !codes[item._id]
    );

    if (!pending.length) {
      toast.success(
        "All visible QR codes are generated"
      );
      return;
    }

    setBulkGenerating(true);

    let success = 0;
    let failed = 0;

    try {
      // Sequential requests prevent unnecessary
      // pressure on the backend.

      for (const exhibit of pending) {
        const result = await generateQR(
          exhibit,
          true
        );

        if (result) {
          success++;
        } else {
          failed++;
        }
      }

      if (success) {
        toast.success(
          `${success} QR codes generated`
        );
      }

      if (failed) {
        toast.error(
          `${failed} QR codes could not be generated`
        );
      }
    } finally {
      setBulkGenerating(false);
    }
  }

  // ========================================
  // Copy Exhibit Code
  // ========================================

  async function copyText(value) {
    if (!value) return;

    try {
      await navigator.clipboard.writeText(value);
      toast.success("Copied to clipboard");
    } catch {
      toast.error(
        "Clipboard unavailable. Use HTTPS or localhost."
      );
    }
  }

  // ========================================
  // Download QR Image
  // ========================================

  function downloadQR(exhibit) {
    const qr = codes[exhibit._id];

    if (!qr) return;

    const link = document.createElement("a");

    link.href = qr.image;

    link.download =
      `${exhibit.code || "exhibit"}-QR.png`;

    document.body.appendChild(link);
    link.click();
    link.remove();

    toast.success("QR download started");
  }

  // ========================================
  // Print Museum Label
  // ========================================

  function printLabel(exhibit) {
    const qr = codes[exhibit._id];

    if (!qr) return;

    const printWindow = window.open(
      "",
      "_blank",
      "width=650,height=750"
    );

    if (!printWindow) {
      toast.error(
        "Allow pop-ups to print exhibit labels."
      );
      return;
    }

    const doc = printWindow.document;

    doc.title = `${exhibit.code} - Museum Label`;

    const style = doc.createElement("style");

    style.textContent = `
      * {
        box-sizing: border-box;
      }

      body {
        margin: 0;
        padding: 35px;
        font-family: Arial, sans-serif;
        color: #211632;
        background: white;
      }

      .museum-label {
        max-width: 430px;
        margin: 20px auto;
        padding: 30px;
        text-align: center;
        border: 2px solid #211632;
        border-radius: 15px;
      }

      .brand {
        font-size: 28px;
        font-weight: bold;
        letter-spacing: 2px;
      }

      .subtitle {
        font-size: 11px;
        letter-spacing: 2px;
        color: #666;
      }

      h1 {
        font-size: 24px;
        margin: 25px 0 10px;
      }

      .category {
        font-size: 14px;
        color: #555;
      }

      img {
        display: block;
        width: 240px;
        height: 240px;
        margin: 20px auto;
        padding: 8px;
        background: white;
      }

      .code {
        font-size: 25px;
        font-weight: bold;
        letter-spacing: 3px;
      }

      .instructions {
        font-size: 13px;
        line-height: 1.7;
      }

      .location {
        font-size: 12px;
        color: #555;
      }

      .print-button {
        display: block;
        margin: 20px auto;
        padding: 12px 25px;
        border: 0;
        border-radius: 8px;
        background: #7c3aed;
        color: white;
        cursor: pointer;
      }

      @media print {
        body {
          padding: 0;
        }

        .print-button {
          display: none;
        }

        .museum-label {
          break-inside: avoid;
        }
      }
    `;

    doc.head.appendChild(style);

    const label = doc.createElement("section");
    label.className = "museum-label";

    // Use textContent rather than inserting
    // database values as raw HTML.

    function appendText(tag, className, text) {
      const element = doc.createElement(tag);

      element.className = className;
      element.textContent = text;

      label.appendChild(element);
    }

    appendText("div", "brand", "MusePath");

    appendText(
      "p",
      "subtitle",
      "INTERACTIVE MUSEUM GUIDE"
    );

    appendText(
      "h1",
      "title",
      exhibit.title || "Museum Exhibit"
    );

    appendText(
      "p",
      "category",
      exhibit.category || "Museum Collection"
    );

    const image = doc.createElement("img");

    image.src = qr.image;
    image.alt = `QR code for ${exhibit.title}`;

    label.appendChild(image);

    appendText(
      "div",
      "code",
      exhibit.code || ""
    );

    appendText(
      "p",
      "instructions",
      "Scan this QR code with your smartphone " +
        "to discover the exhibit's history, " +
        "stories and audio guide."
    );

    appendText(
      "p",
      "location",
      exhibit.location || ""
    );

    doc.body.appendChild(label);

    const button = doc.createElement("button");

    button.className = "print-button";
    button.textContent = "Print Museum Label";

    button.onclick = () => {
      printWindow.focus();
      printWindow.print();
    };

    doc.body.appendChild(button);
  }

  // ========================================
  // Preview Keyboard Handling
  // ========================================

  useEffect(() => {
    if (!preview) return;

    function handleEscape(event) {
      if (event.key === "Escape") {
        setPreview(null);
      }
    }

    document.addEventListener(
      "keydown",
      handleEscape
    );

    return () =>
      document.removeEventListener(
        "keydown",
        handleEscape
      );
  }, [preview]);

  const isBusy =
    bulkGenerating ||
    Object.values(generating).some(Boolean);

  // ========================================
  // Page Interface
  // ========================================

  return (
    <motion.div
      className="mq-page"
      initial={
        reduceMotion
          ? false
          : { opacity: 0, y: 15 }
      }
      animate={{ opacity: 1, y: 0 }}
    >
      {/* Page Heading */}

      <header className="mq-heading">
        <div>
          <span className="mq-eyebrow">
            <QrCode size={15} />
            DIGITAL MUSEUM TOOLS
          </span>

          <h1>QR Code Management</h1>

          <p>
            Connect physical museum exhibits
            with interactive digital experiences.
          </p>
        </div>

        <div className="mq-actions">
          <button
            className="mq-secondary"
            disabled={loading || isBusy}
            onClick={() =>
              setReloadKey((value) => value + 1)
            }
          >
            <RefreshCw
              size={17}
              className={
                loading ? "mq-spin" : ""
              }
            />
            Refresh
          </button>

          <button
            className="mq-primary"
            disabled={
              loading ||
              isBusy ||
              Boolean(error) ||
              !filteredExhibits.some(
                (item) => !codes[item._id]
              )
            }
            onClick={generateAllQR}
          >
            {bulkGenerating ? (
              <RefreshCw
                size={17}
                className="mq-spin"
              />
            ) : (
              <Zap size={17} />
            )}

            {bulkGenerating
              ? "Generating..."
              : "Generate Visible QR Codes"}
          </button>
        </div>
      </header>

      {/* Hero Banner */}

      <section className="mq-banner">
        <div className="mq-banner-content">
          <span>
            <Sparkles size={15} />
            SMART MUSEUM EXPERIENCE
          </span>

          <h2>One scan. Endless discovery.</h2>

          <p>
            Transform every museum artifact into
            a digital gateway. Generate QR codes
            that allow visitors to discover
            stories, historical information and
            audio guides instantly.
          </p>
        </div>

        <motion.div
          className="mq-banner-art"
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
          <QrCode
            size={100}
            strokeWidth={1.2}
          />

          <div className="mq-banner-scan" />
        </motion.div>
      </section>

      {/* Statistics */}

      <section className="mq-stats">
        {stats.map((stat, index) => {
          const Icon = stat.icon;

          return (
            <motion.article
              className="mq-stat"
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
                className="mq-stat-icon"
                style={{
                  color: stat.color,
                  background:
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

      {/* Generation Progress */}

      {!loading && !error && (
        <section className="mq-progress-panel">
          <div className="mq-progress-header">
            <div>
              <h3>Session Generation Progress</h3>

              <p>
                {generatedCount} of{" "}
                {exhibits.length} exhibit QR codes
                generated in this session.
              </p>
            </div>

            <strong>{progress}%</strong>
          </div>

          <div
            className="mq-progress-track"
            role="progressbar"
            aria-label="QR generation progress"
            aria-valuenow={progress}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <motion.div
              initial={{ width: 0 }}
              animate={{
                width: `${progress}%`,
              }}
              transition={{
                duration: reduceMotion ? 0 : 0.7,
              }}
            />
          </div>
        </section>
      )}

      {/* Exhibit Directory */}

      <section className="mq-directory">
        <div className="mq-section-heading">
          <div>
            <h2>Exhibit QR Library</h2>

            <p>
              Generate, preview and print
              QR codes for museum exhibits.
            </p>
          </div>

          <span className="mq-count">
            {filteredExhibits.length} exhibits
          </span>
        </div>

        {/* Toolbar */}

        <div className="mq-toolbar">
          <div className="mq-search">
            <Search size={18} />

            <input
              aria-label="Search exhibits"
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
            aria-label="Filter by category"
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
            aria-label="Filter by generation status"
            value={status}
            onChange={(event) =>
              setStatus(event.target.value)
            }
          >
            <option value="all">
              All statuses
            </option>

            <option value="generated">
              Generated
            </option>

            <option value="pending">
              Pending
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

            <option value="code">
              Exhibit code
            </option>

            <option value="category">
              Category
            </option>

            <option value="newest">
              Newest first
            </option>
          </select>

          <div className="mq-view-switch">
            <button
              aria-label="Grid view"
              aria-pressed={view === "grid"}
              className={
                view === "grid" ? "active" : ""
              }
              onClick={() => setView("grid")}
            >
              <LayoutGrid size={18} />
            </button>

            <button
              aria-label="List view"
              aria-pressed={view === "list"}
              className={
                view === "list" ? "active" : ""
              }
              onClick={() => setView("list")}
            >
              <List size={18} />
            </button>
          </div>

          <button
            className="mq-secondary"
            onClick={resetFilters}
          >
            Reset
          </button>
        </div>

        {/* Loading State */}

        {loading ? (
          <div className="mq-grid">
            {[1, 2, 3, 4, 5, 6].map((item) => (
              <div
                className="mq-skeleton"
                key={item}
              />
            ))}
          </div>
        ) : error ? (
          <div className="mq-empty" role="alert">
            <AlertTriangle size={50} />

            <h3>Unable to load exhibits</h3>

            <p>{error}</p>

            <button
              className="mq-primary"
              onClick={() =>
                setReloadKey((value) => value + 1)
              }
            >
              Try Again
            </button>
          </div>
        ) : !filteredExhibits.length ? (
          <div className="mq-empty">
            <QrCode
              size={60}
              strokeWidth={1}
            />

            <h3>No exhibits found</h3>

            <p>
              {exhibits.length
                ? "Try changing your search or filters."
                : "Add museum exhibits before generating QR codes."}
            </p>

            {exhibits.length > 0 && (
              <button
                className="mq-primary"
                onClick={resetFilters}
              >
                Clear Filters
              </button>
            )}
          </div>
        ) : (
          <div
            className={
              `mq-grid ${
                view === "list"
                  ? "mq-list"
                  : ""
              }`
            }
          >
            <AnimatePresence mode="popLayout">
              {filteredExhibits.map(
                (exhibit, index) => {
                  const qr =
                    codes[exhibit._id];

                  const busy =
                    generating[exhibit._id];

                  return (
                    <motion.article
                      layout={!reduceMotion}
                      key={exhibit._id}
                      className="mq-card"
                      initial={
                        reduceMotion
                          ? false
                          : {
                              opacity: 0,
                              scale: 0.96,
                              y: 15,
                            }
                      }
                      animate={{
                        opacity: 1,
                        scale: 1,
                        y: 0,
                      }}
                      exit={{
                        opacity: 0,
                        scale: 0.96,
                      }}
                      transition={{
                        delay: reduceMotion
                          ? 0
                          : Math.min(
                              index * 0.04,
                              0.4
                            ),
                      }}
                      whileHover={
                        reduceMotion
                          ? {}
                          : { y: -4 }
                      }
                    >
                      {/* QR Preview */}

                      <div className="mq-preview">
                        <span
                          className={
                            `mq-status ${
                              qr
                                ? "generated"
                                : "pending"
                            }`
                          }
                        >
                          {qr ? (
                            <CheckCircle size={12} />
                          ) : (
                            <Clock size={12} />
                          )}

                          {qr
                            ? "Generated"
                            : "Pending"}
                        </span>

                        {qr ? (
                          <>
                            <motion.img
                              src={qr.image}
                              alt={
                                `QR code for ${
                                  exhibit.title
                                }`
                              }
                              initial={
                                reduceMotion
                                  ? false
                                  : {
                                      scale: 0.8,
                                      opacity: 0,
                                    }
                              }
                              animate={{
                                scale: 1,
                                opacity: 1,
                              }}
                            />

                            <button
                              className="mq-expand"
                              aria-label="Enlarge QR code"
                              onClick={() =>
                                setPreview(exhibit)
                              }
                            >
                              <Maximize2 size={16} />
                            </button>
                          </>
                        ) : (
                          <div className="mq-placeholder">
                            <QrCode
                              size={75}
                              strokeWidth={1}
                            />

                            <span>
                              {busy
                                ? "Generating QR..."
                                : "QR not generated"}
                            </span>

                            {busy && (
                              <div className="mq-scan-line" />
                            )}
                          </div>
                        )}
                      </div>

                      {/* Exhibit Information */}

                      <div className="mq-card-body">
                        <div className="mq-code-row">
                          <span>
                            {exhibit.code}
                          </span>

                          <button
                            title="Copy exhibit code"
                            aria-label="Copy exhibit code"
                            onClick={() =>
                              copyText(exhibit.code)
                            }
                          >
                            <Copy size={15} />
                          </button>
                        </div>

                        <h3>{exhibit.title}</h3>

                        <p className="mq-category">
                          <Layers size={14} />

                          {exhibit.category ||
                            "Museum Collection"}
                        </p>

                        <p className="mq-location">
                          <Landmark size={14} />

                          {exhibit.location ||
                            "Location not specified"}
                        </p>

                        {/* Main Actions */}

                        <div className="mq-card-actions">
                          {qr ? (
                            <button
                              className="mq-primary"
                              onClick={() =>
                                downloadQR(exhibit)
                              }
                            >
                              <Download size={16} />
                              Download QR
                            </button>
                          ) : (
                            <button
                              className="mq-primary"
                              disabled={
                                busy ||
                                bulkGenerating
                              }
                              onClick={() =>
                                generateQR(exhibit)
                              }
                            >
                              {busy ? (
                                <RefreshCw
                                  size={16}
                                  className="mq-spin"
                                />
                              ) : (
                                <QrCode size={16} />
                              )}

                              {busy
                                ? "Generating..."
                                : "Generate QR"}
                            </button>
                          )}

                          {qr && (
                            <div className="mq-extra-actions">
                              <button
                                title="Print museum label"
                                onClick={() =>
                                  printLabel(exhibit)
                                }
                              >
                                <Printer size={17} />
                                Print
                              </button>

                              <button
                                title="Copy exhibit link"
                                onClick={() =>
                                  copyText(qr.url)
                                }
                              >
                                <Copy size={17} />
                                Link
                              </button>

                              <button
                                title="Regenerate QR"
                                disabled={
                                  busy ||
                                  bulkGenerating
                                }
                                onClick={() =>
                                  generateQR(exhibit)
                                }
                              >
                                <RefreshCw
                                  size={17}
                                  className={
                                    busy
                                      ? "mq-spin"
                                      : ""
                                  }
                                />
                                Renew
                              </button>
                            </div>
                          )}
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

      {/* Administrator Instructions */}

      <section className="mq-guide">
        <div className="mq-section-heading">
          <div>
            <h2>How QR Codes Work</h2>

            <p>
              Create an interactive museum
              experience in four simple steps.
            </p>
          </div>
        </div>

        <div className="mq-guide-grid">
          {[
            {
              number: "01",
              icon: Landmark,
              title: "Select Exhibit",
              description:
                "Choose an exhibit from your museum collection.",
            },
            {
              number: "02",
              icon: QrCode,
              title: "Generate QR",
              description:
                "Create a QR code linked to the digital exhibit.",
            },
            {
              number: "03",
              icon: Printer,
              title: "Print and Display",
              description:
                "Print the museum label and place it beside the artifact.",
            },
            {
              number: "04",
              icon: Smartphone,
              title: "Scan and Explore",
              description:
                "Visitors scan the label to access the exhibit information.",
            },
          ].map((step, index) => {
            const Icon = step.icon;

            return (
              <motion.article
                key={step.number}
                className="mq-guide-card"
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
                <span className="mq-step-number">
                  {step.number}
                </span>

                <div className="mq-guide-icon">
                  <Icon size={27} />
                </div>

                <h3>{step.title}</h3>

                <p>{step.description}</p>
              </motion.article>
            );
          })}
        </div>
      </section>

      {/* Best Practices */}

      <section className="mq-tips">
        <div className="mq-section-heading">
          <div>
            <h2>QR Code Best Practices</h2>

            <p>
              Ensure visitors can scan museum
              labels easily and reliably.
            </p>
          </div>
        </div>

        <div className="mq-tip-grid">
          {[
            {
              icon: ShieldCheck,
              title: "Use a secure website",
              text:
                "Use a public HTTPS frontend URL for museum visitors.",
            },
            {
              icon: Printer,
              title: "Print clearly",
              text:
                "Use high-quality printing and preserve the white border around the QR code.",
            },
            {
              icon: ScanLine,
              title: "Test before displaying",
              text:
                "Scan every printed QR label using a smartphone before installation.",
            },
            {
              icon: Info,
              title: "Include manual codes",
              text:
                "Display the exhibit code so visitors can enter it manually if scanning fails.",
            },
          ].map((tip) => {
            const Icon = tip.icon;

            return (
              <article
                className="mq-tip"
                key={tip.title}
              >
                <div>
                  <Icon size={22} />
                </div>

                <section>
                  <h3>{tip.title}</h3>
                  <p>{tip.text}</p>
                </section>
              </article>
            );
          })}
        </div>
      </section>

      {/* QR Preview Modal */}

      <AnimatePresence>
        {preview && codes[preview._id] && (
          <motion.div
            className="mq-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onMouseDown={(event) => {
              if (
                event.target ===
                event.currentTarget
              ) {
                setPreview(null);
              }
            }}
          >
            <motion.div
              className="mq-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="mq-preview-title"
              initial={
                reduceMotion
                  ? false
                  : { scale: 0.9, y: 20 }
              }
              animate={{
                scale: 1,
                y: 0,
              }}
              exit={{
                scale: 0.9,
                opacity: 0,
              }}
            >
              <button
                className="mq-modal-close"
                autoFocus
                aria-label="Close QR preview"
                onClick={() => setPreview(null)}
              >
                <X size={22} />
              </button>

              <span className="mq-eyebrow">
                MUSEPATH EXHIBIT QR
              </span>

              <h2 id="mq-preview-title">
                {preview.title}
              </h2>

              <p>{preview.category}</p>

              <img
                className="mq-modal-image"
                src={codes[preview._id].image}
                alt={`QR code for ${preview.title}`}
              />

              <div className="mq-modal-code">
                {preview.code}
              </div>

              <div className="mq-url">
                {codes[preview._id].url}
              </div>

              <div className="mq-modal-actions">
                <button
                  className="mq-primary"
                  onClick={() =>
                    downloadQR(preview)
                  }
                >
                  <Download size={17} />
                  Download
                </button>

                <button
                  className="mq-secondary"
                  onClick={() =>
                    printLabel(preview)
                  }
                >
                  <Printer size={17} />
                  Print Label
                </button>

                <button
                  className="mq-secondary"
                  onClick={() =>
                    copyText(
                      codes[preview._id].url
                    )
                  }
                >
                  <Copy size={17} />
                  Copy Link
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
