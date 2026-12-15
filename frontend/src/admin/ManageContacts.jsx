import React, {
  useEffect,
  useState,
  useMemo,
  useCallback,
  useRef,
} from "react";

import {
  motion,
  AnimatePresence,
  useReducedMotion,
} from "framer-motion";
import { createPortal } from "react-dom";
import {
  Mail,
  MailOpen,
  CheckCircle,
  MessageSquare,
  Inbox,
  Search,
  Download,
  RefreshCw,
  Trash2,
  X,
  ArrowUpRight,
  Send,
  History,
  Clock,
  AlertCircle,
  Loader2,
  Reply,
  ShieldCheck,
} from "lucide-react";

import { api } from "../context/AppContext";

import "./ManageContacts.css";

// ========================================
// Constants and Helpers
// ========================================

const statuses = [
  "new",
  "read",
  "replied",
  "resolved",
];

const label = (value = "") =>
  value.charAt(0).toUpperCase() +
  value.slice(1);

const date = (value) =>
  value
    ? new Date(value).toLocaleString()
    : "—";

const reference = (id) =>
  `MP-${String(id).toUpperCase()}`;

const errorText = (error) =>
  error.response?.data?.message ||
  "Unable to complete the request. Please try again.";

const csvCell = (value) => {
  let text = String(value ?? "");

  if (/^[\s]*[=+\-@\t\r\n]/.test(text)) {
    text = "'" + text;
  }

  return '"' + text.replace(/"/g, '""') + '"';
};

function hasFailedEmail(contact) {
  return (
    contact.adminNotification?.status === "failed" ||
    contact.visitorConfirmation?.status === "failed" ||
    contact.replies?.some(
      (reply) => reply.emailStatus?.status === "failed"
    )
  );
}

// ========================================
// Email Status Component
// ========================================

function EmailStatus({ value }) {
  const status = value?.status || "untracked";
  const needsReview =
  status === "sending" &&
  Boolean(value?.error);
  const icons = {
    sent: CheckCircle,
    failed: AlertCircle,
    pending: Clock,
    sending: Loader2,
    untracked: Mail,
  };

  const Icon = needsReview
  ? AlertCircle
  : icons[status] || Mail;

  return (
  <span
    className={`mc-email-status mc-email-${
      needsReview ? "review" : status
    }`}
    title={
      value?.error ||
      (
        value?.sentAt
          ? `Accepted by Gmail: ${date(value.sentAt)}`
          : ""
      )
    }
  >
    <Icon
      size={15}
      className={
        status === "sending" && !needsReview
          ? "mc-spin"
          : ""
      }
    />

    {needsReview
      ? "Needs review"
      : status === "untracked"
        ? "Not tracked"
        : label(status)}
  </span>
);
}

// ========================================
// Main Component
// ========================================
function RetryEmailButton({
  value,
  disabled,
  onRetry,
  text = "Retry Email",
}) {
  if (
    !value ||
    !["failed", "pending"].includes(
      value.status
    )
  ) {
    return null;
  }

  const attempts = value.attempts || 0;

  return (
    <div className="mc-retry-wrapper">

      <small>
        Attempts: {attempts} / 5
      </small>

      {attempts >= 5 ? (
        <span className="mc-retry-limit">
          Maximum attempts reached
        </span>
      ) : (
        <button
          type="button"
          className="mc-retry-button"
          disabled={disabled}
          onClick={onRetry}
        >
          <RefreshCw size={14} />

          {text}
        </button>
      )}

    </div>
  );
}
export default function ManageContacts() {
  const reduced = useReducedMotion();

  const [items, setItems] = useState([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [sending, setSending] = useState(false);

  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [warning, setWarning] = useState("");

  const [selected, setSelected] = useState(null);
  const [replyMessage, setReplyMessage] = useState("");

  const sendLock = useRef(false);

  // ======================================
  // Load Contact Messages
  // ======================================

  const load = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const { data } = await api.get(
        "/admin/contacts"
      );

      setItems(
        Array.isArray(data) ? data : []
      );
    } catch (error) {
      setError(errorText(error));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // ======================================
  // Open and Close Enquiry
  // ======================================

  function openContact(id) {
    setSelected(id);
    setReplyMessage("");
    setError("");
    setNotice("");
    setWarning("");
  }

  const closeContact = useCallback(() => {
    if (sendLock.current || busy) return;

    setSelected(null);
    setReplyMessage("");
  }, [busy]);

  useEffect(() => {
    if (!selected) return;

    const handler = (event) => {
      if (event.key === "Escape") {
        closeContact();
      }
    };

    window.addEventListener(
      "keydown",
      handler
    );

    return () =>
      window.removeEventListener(
        "keydown",
        handler
      );
  }, [selected, closeContact]);

  const current = items.find(
    (item) => item._id === selected
  );

  // ======================================
  // Search and Filter
  // ======================================

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();

    return items.filter((item) => {
      const matchesFilter =
        filter === "all" ||
        (
          filter === "failed"
            ? hasFailedEmail(item)
            : item.status === filter
        );

      const matchesSearch = [
        item.name,
        item.email,
        item.subject,
        item.message,
        reference(item._id),
      ].some((value) =>
        String(value ?? "")
          .toLowerCase()
          .includes(query)
      );

      return matchesFilter && matchesSearch;
    });
  }, [items, search, filter]);

  const stats = [
    ["all", "Total enquiries", Inbox],
    ["new", "New messages", Mail],
    ["read", "Read", MailOpen],
    ["replied", "Replied", MessageSquare],
    ["resolved", "Resolved", CheckCircle],
    ["failed", "Failed emails", AlertCircle],
  ];

  function getCount(key) {
    if (key === "all") return items.length;

    if (key === "failed") {
      return items.filter(hasFailedEmail).length;
    }

    return items.filter(
      (item) => item.status === key
    ).length;
  }

  // ======================================
  // Update Contact Status
  // ======================================

  async function update(id, status) {
    setBusy(true);
    setError("");
    setNotice("");
    setWarning("");

    try {
      const { data } = await api.patch(
        `/admin/contacts/${id}/status`,
        { status }
      );

      setItems((old) =>
        old.map((item) =>
          item._id === id
            ? data.contact
            : item
        )
      );

      setNotice("Message status updated.");
    } catch (error) {
      setError(errorText(error));
    } finally {
      setBusy(false);
    }
  }

  // ======================================
  // Refresh Individual Enquiry
  // ======================================

  async function refreshContact(id) {
    const { data } = await api.get(
      `/admin/contacts/${id}`
    );

    setItems((old) =>
      old.map((item) =>
        item._id === id ? data : item
      )
    );
  }

  // ======================================
  // Send Email Reply
  // ======================================

  async function sendReply(event) {
    event.preventDefault();

    if (!current || sendLock.current || busy) {
      return;
    }

    const message = replyMessage.trim();

    if (
      message.length < 2 ||
      message.length > 5000
    ) {
      setError(
        "Reply must contain 2–5000 characters."
      );

      return;
    }

    const contactId = current._id;

    sendLock.current = true;

    setSending(true);
    setError("");
    setNotice("");
    setWarning("");

    try {
      const { data } = await api.post(
        `/admin/contacts/${contactId}/reply`,
        { message }
      );

      // Reply was saved by the backend.
      setReplyMessage("");

      if (data.contact) {
        setItems((old) =>
          old.map((item) =>
            item._id === contactId
              ? data.contact
              : item
          )
        );
      } else {
        await refreshContact(contactId).catch(
          () => {}
        );
      }

      if (data.emailSent === true) {
        setNotice(
          "Email reply sent successfully."
        );
      } else {
        setWarning(
          data.message ||
          "Reply saved, but email sending could not be confirmed."
        );
      }
    } catch (error) {
      // A network failure may occur after
      // the backend has already saved the reply.

      await refreshContact(contactId).catch(
        () => {}
      );

      if (
        !error.response ||
        error.response.status >= 500
      ) {
        setWarning(
          "Reply status is uncertain. Check reply history before sending again."
        );
      } else {
        setError(errorText(error));
      }
    } finally {
      sendLock.current = false;
      setSending(false);
    }
  }

  // ======================================
  // Delete Contact
  // ======================================

  async function remove(id) {
    if (sendLock.current) return;

    if (
      !window.confirm(
        "Permanently delete this enquiry and its reply history?"
      )
    ) {
      return;
    }

    setBusy(true);
    setError("");
    setNotice("");
    setWarning("");

    try {
      await api.delete(
        `/admin/contacts/${id}`
      );

      setItems((old) =>
        old.filter(
          (item) => item._id !== id
        )
      );

      setSelected(null);
      setNotice("Enquiry deleted.");
    } catch (error) {
      setError(errorText(error));
    } finally {
      setBusy(false);
    }
  }

  // ======================================
  // Export CSV
  // ======================================
// ========================================
// Retry Existing Email
// ========================================

async function retryEmailRequest(
  id,
  endpoint,
  payload
) {
  if (sendLock.current || busy) {
    return;
  }

  const confirmed = window.confirm(
    "Check the Gmail Sent folder before retrying. " +
    "The previous email may have been accepted even if its status is failed. " +
    "Do you want to continue?"
  );

  if (!confirmed) return;

  sendLock.current = true;

  setSending(true);
  setError("");
  setNotice("");
  setWarning("");

  try {
    const { data } = await api.post(
      endpoint,
      {
        ...payload,
        confirmed: true,
      }
    );

    if (data.contact) {
      setItems((old) =>
        old.map((item) =>
          item._id === id
            ? data.contact
            : item
        )
      );
    } else {
      await refreshContact(id);
    }

    if (data.emailSent === true) {
      setNotice(
        "Email sent successfully."
      );
    } else {
      setWarning(
        data.message ||
        "Email sending was not completed."
      );
    }
  } catch (error) {
    await refreshContact(id).catch(
      () => {}
    );

    if (
      !error.response ||
      error.response.status >= 500
    ) {
      setWarning(
        "Email outcome is uncertain. Check Gmail and refresh the status before retrying."
      );
    } else {
      setError(errorText(error));
    }
  } finally {
    sendLock.current = false;
    setSending(false);
  }
}

// ========================================
// Retry Contact Notification
// ========================================

function retryNotification(id, type) {
  return retryEmailRequest(
    id,
    `/admin/contacts/${id}/retry-email`,
    { type }
  );
}

// ========================================
// Retry Admin Reply
// ========================================

function retryReply(id, replyId) {
  return retryEmailRequest(
    id,
    `/admin/contacts/${id}/replies/${replyId}/retry`,
    {}
  );
}
  function exportCSV() {
    const rows = [
      [
        "Reference",
        "Name",
        "Email",
        "Subject",
        "Message",
        "Status",
        "Received",
        "Admin notification",
        "Visitor confirmation",
        "Reply count",
        "Last replied",
      ],

      ...filtered.map((item) => [
        reference(item._id),
        item.name,
        item.email,
        item.subject,
        item.message,
        item.status,
        date(item.createdAt),
        item.adminNotification?.status ||
          "untracked",
        item.visitorConfirmation?.status ||
          "untracked",
        item.replies?.length || 0,
        date(item.lastRepliedAt),
      ]),
    ];

    const url = URL.createObjectURL(
      new Blob(
        [
          "\uFEFF" +
            rows
              .map((row) =>
                row.map(csvCell).join(",")
              )
              .join("\r\n"),
        ],
        {
          type: "text/csv;charset=utf-8;",
        }
      )
    );

    const anchor =
      document.createElement("a");

    anchor.href = url;

    anchor.download =
      "musepath-contacts.csv";

    document.body.appendChild(anchor);

    anchor.click();
    anchor.remove();

    setTimeout(
      () => URL.revokeObjectURL(url),
      1000
    );
  }

  // ======================================
  // Render Interface
  // ======================================

  return (
    <section className="mc-page">

      {/* Header */}

      <motion.header
        className="mc-header"
        initial={
          reduced
            ? false
            : { opacity: 0, y: 15 }
        }
        animate={{ opacity: 1, y: 0 }}
      >
        <div>
          <span className="mc-kicker">
            VISITOR RELATIONS / INBOX
          </span>

          <h1>Contact messages</h1>

          <p>
            Connect with visitors and manage
            their enquiries.
          </p>
        </div>

        <div className="mc-actions">
          <button
            onClick={load}
            disabled={
              loading || busy || sending
            }
          >
            <RefreshCw
              size={17}
              className={
                loading ? "mc-spin" : ""
              }
            />
            Refresh
          </button>

          <button
            className="mc-primary"
            onClick={exportCSV}
            disabled={
              loading || !filtered.length
            }
          >
            <Download size={17} />
            Export CSV
          </button>
        </div>
      </motion.header>

      {/* Statistics */}

      <div className="mc-stats">
        {stats.map(
          ([key, title, Icon], index) => (
            <motion.button
              key={key}
              className={`mc-stat ${
                filter === key
                  ? "mc-active"
                  : ""
              }`}
              onClick={() => setFilter(key)}
              aria-pressed={filter === key}
              initial={
                reduced
                  ? false
                  : { opacity: 0, y: 18 }
              }
              animate={{ opacity: 1, y: 0 }}
              transition={{
                delay: reduced
                  ? 0
                  : index * 0.07,
              }}
            >
              <Icon size={23} />

              <strong>
                {getCount(key)}
              </strong>

              <span>{title}</span>
            </motion.button>
          )
        )}
      </div>

      {/* Page Notifications */}

      {!current && error && (
        <p className="mc-error" role="alert">
          {error}
        </p>
      )}

      {!current && notice && (
        <p className="mc-notice" role="status">
          {notice}
        </p>
      )}

      {!current && warning && (
        <p className="mc-warning" role="alert">
          {warning}
        </p>
      )}

      {/* Search Toolbar */}

      <div className="mc-toolbar">
        <label className="mc-search">
          <Search size={19} />

          <input
            aria-label="Search enquiries"
            placeholder="Search enquiries..."
            value={search}
            onChange={(event) =>
              setSearch(event.target.value)
            }
          />
        </label>

        <select
          aria-label="Filter status"
          value={filter}
          onChange={(event) =>
            setFilter(event.target.value)
          }
        >
          <option value="all">
            All statuses
          </option>

          {statuses.map((status) => (
            <option
              key={status}
              value={status}
            >
              {label(status)}
            </option>
          ))}

          <option value="failed">
            Failed emails
          </option>
        </select>

        <span>
          {filtered.length} messages
        </span>
      </div>

      {/* Contact Cards */}

      {loading ? (
        <p
          role="status"
          className="mc-empty"
        >
          Loading enquiries…
        </p>
      ) : !filtered.length ? (
        <div className="mc-empty">
          <Inbox size={38} />

          <h3>No matching enquiries</h3>

          <p>
            New contact submissions will
            appear here.
          </p>
        </div>
      ) : (
        <div className="mc-grid">
          {filtered.map((item, index) => (
            <motion.article
              key={item._id}
              className="mc-card"
              initial={
                reduced
                  ? false
                  : { opacity: 0, y: 12 }
              }
              animate={{
                opacity: 1,
                y: 0,
              }}
              transition={{
                delay: reduced
                  ? 0
                  : Math.min(
                      index * 0.035,
                      0.3
                    ),
              }}
            >
              <div className="mc-card-top">
                <span className="mc-avatar">
                  {item.name
                    ?.slice(0, 1)
                    .toUpperCase() || "?"}
                </span>

                <div>
                  <h3>{item.name}</h3>

                  <p>{item.email}</p>
                </div>

                <span
                  className={`mc-status mc-${item.status}`}
                >
                  {label(item.status)}
                </span>
              </div>

              <h4>{item.subject}</h4>

              <p className="mc-preview">
                {item.message}
              </p>

              <small>
                {date(item.createdAt)}
              </small>

              <div className="mc-card-email-summary">
                <span>
                  <MessageSquare size={15} />

                  {item.replies?.length || 0}
                  {" replies"}
                </span>

                {hasFailedEmail(item) && (
                  <span className="mc-failed-text">
                    <AlertCircle size={15} />
                    Email failed
                  </span>
                )}
              </div>

              <div className="mc-card-bottom">
                <button
                  onClick={() =>
                    openContact(item._id)
                  }
                >
                  View message

                  <ArrowUpRight size={16} />
                </button>

                <button
                  aria-label={`Delete message from ${item.name}`}
                  disabled={busy || sending}
                  onClick={() =>
                    remove(item._id)
                  }
                >
                  <Trash2 size={17} />
                </button>
              </div>
            </motion.article>
          ))}
        </div>
      )}

      {/* Contact Details Modal */}


{createPortal(
  <AnimatePresence>
    {current && (
      <motion.div
        className="mc-overlay mc-page"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeContact}
          >
            <motion.section
              role="dialog"
              aria-modal="true"
              aria-labelledby="mc-dialog-title"
              className="mc-modal mc-email-modal"
              initial={
                reduced
                  ? false
                  : { scale: 0.96, y: 20 }
              }
              animate={{
                scale: 1,
                y: 0,
              }}
              onClick={(event) =>
                event.stopPropagation()
              }
            >
              {/* Modal Header */}

              <div className="mc-modal-top">
                <h2 id="mc-dialog-title">
                  Enquiry details
                </h2>

                <button
                  autoFocus
                  aria-label="Close message"
                  onClick={closeContact}
                  disabled={sending || busy}
                >
                  <X size={22} />
                </button>
              </div>

              <div className="mc-reference">
                {reference(current._id)}
              </div>

              {/* Visitor Details */}

              <div className="mc-visitor-details">
                <span className="mc-avatar">
                  {current.name
                    ?.slice(0, 1)
                    .toUpperCase() || "?"}
                </span>

                <div>
                  <h3>{current.name}</h3>

                  <p>{current.email}</p>

                  <small>
                    {date(current.createdAt)}
                  </small>
                </div>

                <span
                  className={`mc-status mc-${current.status}`}
                >
                  {label(current.status)}
                </span>
              </div>

              <h3 className="mc-enquiry-subject">
                {current.subject}
              </h3>

              <div className="mc-message">
                {current.message}
              </div>

              {/* Notifications */}

              {error && (
                <p
                  role="alert"
                  className="mc-error"
                >
                  {error}
                </p>
              )}

              {notice && (
                <p
                  role="status"
                  className="mc-notice"
                >
                  {notice}
                </p>
              )}

              {warning && (
                <p
                  role="alert"
                  className="mc-warning"
                >
                  {warning}
                </p>
              )}

              {/* Enquiry Status */}

              <label className="mc-status-control">
                Message status

                <select
                  disabled={busy || sending}
                  value={current.status}
                  onChange={(event) =>
                    update(
                      current._id,
                      event.target.value
                    )
                  }
                >
                  {statuses.map((status) => (
                    <option
                      key={status}
                      value={status}
                    >
                      {label(status)}
                    </option>
                  ))}
                </select>
              </label>

              {/* Email Notification Status */}

              <div className="mc-email-panel">

  <div className="mc-section-heading">
    <Mail size={20} />

    <h3>Email notifications</h3>
  </div>

  {/* Admin Notification */}

  <div className="mc-email-row">
    <span>Admin notification</span>

    <EmailStatus
      value={current.adminNotification}
    />
  </div>

  <RetryEmailButton
    value={current.adminNotification}
    disabled={busy || sending}
    onRetry={() =>
      retryNotification(
        current._id,
        "adminNotification"
      )
    }
  />

  {/* Visitor Confirmation */}

  <div className="mc-email-row">
    <span>Visitor confirmation</span>

    <EmailStatus
      value={current.visitorConfirmation}
    />
  </div>

  <RetryEmailButton
    value={current.visitorConfirmation}
    disabled={busy || sending}
    onRetry={() =>
      retryNotification(
        current._id,
        "visitorConfirmation"
      )
    }
  />

  {/* Refresh Status */}

  <button
    className="mc-refresh-email"
    disabled={busy || sending}
    onClick={async () => {
      setBusy(true);

      try {
        await refreshContact(
          current._id
        );
      } catch (error) {
        setError(errorText(error));
      } finally {
        setBusy(false);
      }
    }}
  >
    <RefreshCw size={14} />

    Refresh email status
  </button>

</div>

              {/* Reply History */}

              <div className="mc-reply-history">
                <div className="mc-section-heading">
                  <History size={20} />

                  <h3>
                    Reply history
                  </h3>

                  <span className="mc-count">
                    {current.replies?.length || 0}
                  </span>
                </div>

                {!current.replies?.length ? (
                  <div className="mc-no-replies">
                    <MessageSquare size={26} />

                    <p>
                      No replies have been sent
                      yet.
                    </p>
                  </div>
                ) : (
                  <div className="mc-history-list">
                    {[
                      ...current.replies,
                    ].reverse().map((reply) => (
                      <motion.div
                        key={reply._id}
                        className="mc-history-item"
                        initial={
                          reduced
                            ? false
                            : {
                                opacity: 0,
                                y: 8,
                              }
                        }
                        animate={{
                          opacity: 1,
                          y: 0,
                        }}
                      >
                        <div className="mc-history-top">
                          <strong>
                            {reply.adminName ||
                              "Administrator"}
                          </strong>

                          <EmailStatus
                            value={
                              reply.emailStatus
                            }
                          />
                        </div>

                        <p>{reply.message}</p>

                        <small>
                          {date(
                            reply.emailStatus
                              ?.sentAt ||
                            reply.createdAt
                          )}
                        </small>

                        {reply.emailStatus?.status === "failed" && (
  <div className="mc-history-error">
    Email failed. Reply remains saved.
  </div>
)}
<RetryEmailButton
  value={reply.emailStatus}
  disabled={busy || sending}
  text="Retry Reply"
  onRetry={() =>
    retryReply(
      current._id,
      reply._id
    )
  }
/>
                      </motion.div>
                    ))}
                  </div>
                )}
              </div>

              {/* Compose Email Reply */}

              <form
                className="mc-reply-composer"
                onSubmit={sendReply}
              >
                <div className="mc-section-heading">
                  <Reply size={20} />

                  <h3>Compose email reply</h3>
                </div>

                <div className="mc-recipient">
                  <Mail size={16} />

                  <strong>To:</strong>

                  <span>{current.email}</span>
                </div>

                <label
                  className="mc-reply-label"
                  htmlFor="mc-reply-message"
                >
                  Your response
                </label>

                <textarea
                  id="mc-reply-message"
                  placeholder="Write your response to the visitor..."
                  value={replyMessage}
                  maxLength={5000}
                  rows={6}
                  disabled={sending}
                  onChange={(event) =>
                    setReplyMessage(
                      event.target.value
                    )
                  }
                  required
                />

                <div className="mc-character-count">
                  {replyMessage.length} / 5000
                  characters
                </div>

                <button
                  type="submit"
                  className="mc-primary mc-send-button"
                  disabled={
                    sending ||
                    busy ||
                    replyMessage.trim().length < 2
                  }
                >
                  {sending ? (
                    <>
                      <Loader2
                        size={18}
                        className="mc-spin"
                      />
                      Sending email...
                    </>
                  ) : (
                    <>
                      <Send size={18} />
                      Send Email Reply
                    </>
                  )}
                </button>

                <div className="mc-secure-email">
                  <ShieldCheck size={15} />

                  Powered by Gmail API
                  · OAuth 2.0
                </div>
              </form>

              {/* Footer Actions */}

              <div className="mc-modal-footer">
                <button
                  disabled={busy || sending}
                  onClick={() =>
                    remove(current._id)
                  }
                  className="mc-delete-button"
                >
                  <Trash2 size={17} />
                  Delete enquiry
                </button>

                <button
                  onClick={closeContact}
                  disabled={busy || sending}
                >
                  Close
                </button>
              </div>
                        </motion.section>
          </motion.div>
        )}
      </AnimatePresence>,
      document.body
    )}
    </section>
  );
}