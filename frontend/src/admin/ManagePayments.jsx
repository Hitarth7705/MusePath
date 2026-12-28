
import React, { useEffect, useState } from "react";
import {
  motion,
  useReducedMotion,
} from "framer-motion";
import {
  CreditCard,
  IndianRupee,
  CheckCircle2,
  Clock3,
  XCircle,
  RefreshCw,
  Search,
  Receipt,
  CalendarDays,
  UserRound,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  ArrowUpRight,
} from "lucide-react";

import adminApi from "./adminApi";
import "./ManagePayments.css";

const PAGE_SIZE = 10;

const formatCurrency = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);

const formatDate = (value) => {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Not available";
  }

  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const getStatus = (status) => {
  if (status === "paid" || status === "success") {
    return "success";
  }

  if (status === "failed") {
    return "failed";
  }

  return "pending";
};

function StatusBadge({ status }) {
  const normalized = getStatus(status);

  const config = {
    success: {
      label: "Successful",
      icon: CheckCircle2,
    },
    pending: {
      label: "Pending",
      icon: Clock3,
    },
    failed: {
      label: "Failed",
      icon: XCircle,
    },
  };

  const { label, icon: Icon } = config[normalized];

  return (
    <span className={`mp-payment-status ${normalized}`}>
      <Icon size={15} />
      {label}
    </span>
  );
}

function SummaryCard({
  title,
  value,
  icon: Icon,
  type,
  description,
  currency = false,
}) {
  return (
    <motion.article
      className={`mp-payment-summary-card ${type}`}
      whileHover={{ y: -4 }}
    >
      <div className="mp-payment-summary-icon">
        <Icon size={22} />
      </div>

      <div className="mp-payment-summary-content">
        <span>{title}</span>

        <strong>
          {currency
            ? formatCurrency(value)
            : Number(value || 0).toLocaleString("en-IN")}
        </strong>

        <p>{description}</p>
      </div>
    </motion.article>
  );
}

export default function ManagePayments() {
  const reduceMotion = useReducedMotion();

  const [payments, setPayments] = useState([]);
  const [summary, setSummary] = useState({
    totalPayments: 0,
    successfulPayments: 0,
    pendingPayments: 0,
    failedPayments: 0,
    totalRevenue: 0,
  });

  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    totalRecords: 0,
    limit: PAGE_SIZE,
  });

  const [statusFilter, setStatusFilter] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadPayments() {
      setLoading(true);
      setError("");

      try {
        const response = await adminApi.get("/payments", {
          params: {
            page: pagination.currentPage,
            limit: PAGE_SIZE,
            status: statusFilter,
          },
          signal: controller.signal,
        });

        if (controller.signal.aborted) return;

        setPayments(response.data.payments || []);

        setSummary({
          totalPayments:
            response.data.summary?.totalPayments || 0,
          successfulPayments:
            response.data.summary?.successfulPayments || 0,
          pendingPayments:
            response.data.summary?.pendingPayments || 0,
          failedPayments:
            response.data.summary?.failedPayments || 0,
          totalRevenue:
            response.data.summary?.totalRevenue || 0,
        });

        setPagination(
          response.data.pagination || {
            currentPage: 1,
            totalPages: 1,
            totalRecords: 0,
            limit: PAGE_SIZE,
          }
        );
      } catch (err) {
        if (controller.signal.aborted) return;

        setError(
          err.response?.data?.message ||
            "Unable to load payment records. Please try again."
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    }

    loadPayments();

    return () => controller.abort();
  }, [pagination.currentPage, statusFilter, refreshKey]);

  const filteredPayments = payments.filter((payment) => {
    const search = searchTerm.trim().toLowerCase();

    if (!search) return true;

    const visitorName = payment.visitor?.name || "";
    const visitorEmail = payment.visitor?.email || "";
    const paymentId = payment.paymentId || "";
    const orderId = payment.orderId || "";
    const exhibitNames = (payment.exhibits || [])
      .map((item) => item.title)
      .join(" ");

    return [
      visitorName,
      visitorEmail,
      paymentId,
      orderId,
      exhibitNames,
    ].some((value) =>
      String(value).toLowerCase().includes(search)
    );
  });

  const handleStatusChange = (value) => {
    setStatusFilter(value);
    setPagination((previous) => ({
      ...previous,
      currentPage: 1,
    }));
  };

  const handleRefresh = () => {
    setRefreshing(true);
    setRefreshKey((previous) => previous + 1);
  };

  const changePage = (nextPage) => {
    setPagination((previous) => ({
      ...previous,
      currentPage: nextPage,
    }));
  };

  return (
    <motion.div
      className="mp-payments-page"
      initial={reduceMotion ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduceMotion ? 0 : 0.35 }}
    >
      <header className="mp-payments-header">
        <div>
          <div className="mp-payments-eyebrow">
            <CreditCard size={15} />
            FINANCIAL MANAGEMENT
          </div>

          <h1>Payments</h1>

          <p>
            Monitor visitor transactions, payment statuses,
            and revenue collected through MusePath.
          </p>
        </div>

        <button
          type="button"
          className="mp-payments-refresh"
          onClick={handleRefresh}
          disabled={loading}
        >
          <RefreshCw
            size={17}
            className={refreshing ? "mp-payments-spin" : ""}
          />
          Refresh
        </button>
      </header>

      <div className="mp-payments-mode-note">
        <AlertCircle size={17} />
        <span>
          Razorpay test mode is active. Transactions shown here
          are test transactions, not live revenue.
        </span>
      </div>

      {error && (
        <div className="mp-payments-error" role="alert">
          <AlertCircle size={19} />
          <span>{error}</span>
          <button type="button" onClick={handleRefresh}>
            Retry
          </button>
        </div>
      )}

      <section className="mp-payment-summary-grid">
        <SummaryCard
          title="Total Transactions"
          value={summary.totalPayments}
          icon={Receipt}
          type="total"
          description="All recorded transactions"
        />

        <SummaryCard
          title="Successful Payments"
          value={summary.successfulPayments}
          icon={CheckCircle2}
          type="success"
          description="Verified and paid orders"
        />

        <SummaryCard
          title="Pending Payments"
          value={summary.pendingPayments}
          icon={Clock3}
          type="pending"
          description="Awaiting payment confirmation"
        />

        <SummaryCard
          title="Failed Payments"
          value={summary.failedPayments}
          icon={XCircle}
          type="failed"
          description="Expired or failed orders"
        />

        <SummaryCard
          title="Collected Revenue"
          value={summary.totalRevenue}
          icon={IndianRupee}
          type="revenue"
          description="Successful payments only"
          currency
        />
      </section>

      <section className="mp-payments-panel">
        <div className="mp-payments-panel-header">
          <div>
            <h2>Transaction History</h2>
            <p>
              {pagination.totalRecords.toLocaleString("en-IN")}{" "}
              transaction
              {pagination.totalRecords === 1 ? "" : "s"} recorded
            </p>
          </div>

          <div className="mp-payments-test-label">
            <span />
            TEST MODE
          </div>
        </div>

        <div className="mp-payments-toolbar">
          <div className="mp-payments-search">
            <Search size={18} />
            <input
              type="search"
              placeholder="Search visitor, email, exhibit or payment ID..."
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              aria-label="Search payments"
            />
          </div>

          <div className="mp-payments-filters">
            {[
              ["all", "All"],
              ["paid", "Success"],
              ["pending", "Pending"],
              ["failed", "Failed"],
            ].map(([value, label]) => (
              <button
                type="button"
                key={value}
                className={
                  statusFilter === value ? "active" : ""
                }
                onClick={() => handleStatusChange(value)}
                aria-pressed={statusFilter === value}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="mp-payments-loading">
            <RefreshCw size={25} className="mp-payments-spin" />
            <span>Loading transactions...</span>
          </div>
        ) : filteredPayments.length > 0 ? (
          <>
            <div className="mp-payments-table-wrap">
              <table className="mp-payments-table">
                <thead>
                  <tr>
                    <th>Visitor</th>
                    <th>Purchased Exhibits</th>
                    <th>Amount</th>
                    <th>Status</th>
                    <th>Payment Details</th>
                    <th>Date</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredPayments.map((payment) => (
                    <tr key={payment.id}>
                      <td>
                        <div className="mp-payment-visitor">
                          <div className="mp-payment-visitor-icon">
                            <UserRound size={18} />
                          </div>

                          <div>
                            <strong>
                              {payment.visitor?.name || "Unknown visitor"}
                            </strong>
                            <span>
                              {payment.visitor?.email || "Email unavailable"}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td>
                        <div className="mp-payment-exhibits">
                          {(payment.exhibits || []).length > 0 ? (
                            <>
                              {(payment.exhibits || []).map(
                                (exhibit, index) => (
                                  <div
                                    className="mp-payment-exhibit-item"
                                    key={`${payment.id}-${exhibit.exhibitId || index}`}
                                  >
                                    <span>{exhibit.title}</span>
                                    <strong>
                                      {formatCurrency(exhibit.price)}
                                    </strong>
                                  </div>
                                )
                              )}
                            </>
                          ) : (
                            <span className="mp-payment-muted">
                              {payment.product || "Visitor pass"}
                            </span>
                          )}
                        </div>
                      </td>

                      <td>
                        <strong className="mp-payment-amount">
                          {formatCurrency(payment.amount)}
                        </strong>
                        <span className="mp-payment-currency">
                          {payment.currency || "INR"}
                        </span>
                      </td>

                      <td>
                        <StatusBadge status={payment.status} />
                      </td>

                      <td>
                        <div className="mp-payment-ids">
                          <span>
                            <small>Payment ID</small>
                            <strong title={payment.paymentId || "Not assigned"}>
                              {payment.paymentId || "Not assigned"}
                            </strong>
                          </span>

                          <span>
                            <small>Order ID</small>
                            <strong title={payment.orderId || "Not available"}>
                              {payment.orderId || "Not available"}
                            </strong>
                          </span>
                        </div>
                      </td>

                      <td>
                        <div className="mp-payment-date">
                          <CalendarDays size={15} />
                          <span>{formatDate(payment.createdAt)}</span>
                        </div>

                        {payment.paidAt && (
                          <span className="mp-payment-paid-date">
                            Paid: {formatDate(payment.paidAt)}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mp-payments-mobile-list">
              {filteredPayments.map((payment) => (
                <article
                  className="mp-payment-mobile-card"
                  key={payment.id}
                >
                  <div className="mp-payment-mobile-top">
                    <div>
                      <strong>
                        {payment.visitor?.name || "Unknown visitor"}
                      </strong>
                      <span>
                        {payment.visitor?.email || "Email unavailable"}
                      </span>
                    </div>
                    <StatusBadge status={payment.status} />
                  </div>

                  <div className="mp-payment-mobile-amount">
                    {formatCurrency(payment.amount)}
                  </div>

                  <div className="mp-payment-mobile-exhibits">
                    {(payment.exhibits || []).length > 0
                      ? payment.exhibits.map((item) => item.title).join(", ")
                      : payment.product || "Visitor pass"}
                  </div>

                  <div className="mp-payment-mobile-meta">
                    <span>{formatDate(payment.createdAt)}</span>
                    <span>{payment.paymentId || payment.orderId || "No payment ID"}</span>
                  </div>
                </article>
              ))}
            </div>

            <div className="mp-payments-pagination">
              <span>
                Page {pagination.currentPage} of{" "}
                {Math.max(1, pagination.totalPages)}
              </span>

              <div>
                <button
                  type="button"
                  disabled={pagination.currentPage <= 1 || loading}
                  onClick={() => changePage(pagination.currentPage - 1)}
                  aria-label="Previous page"
                >
                  <ChevronLeft size={18} />
                  Previous
                </button>

                <button
                  type="button"
                  disabled={
                    pagination.currentPage >= pagination.totalPages ||
                    loading
                  }
                  onClick={() => changePage(pagination.currentPage + 1)}
                  aria-label="Next page"
                >
                  Next
                  <ChevronRight size={18} />
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className="mp-payments-empty">
            <CreditCard size={35} />
            <h3>
              {searchTerm
                ? "No matching transactions"
                : "No payment records found"}
            </h3>
            <p>
              {searchTerm
                ? "Try a different visitor name, email, exhibit or payment ID."
                : statusFilter === "all"
                  ? "Visitor payments will appear here after an order is created."
                  : `There are no ${statusFilter} transactions to display.`}
            </p>
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm("")}
              >
                Clear search
              </button>
            )}
          </div>
        )}
      </section>

      <footer className="mp-payments-footer">
        <CreditCard size={17} />
        <span>
          Payment records are retrieved from the MusePath database.
          Revenue includes successful payments only.
        </span>
      </footer>
    </motion.div>
  );
}
