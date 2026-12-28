
import React, { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  CreditCard,
  LockKeyhole,
  RefreshCw,
  ShieldCheck,
  Ticket,
  ShoppingBag,
} from "lucide-react";
import { api, useApp } from "../context/AppContext";
import "./VisitorAccount.css";

let checkoutPromise;

function loadCheckout() {
  if (window.Razorpay) return Promise.resolve();
  if (checkoutPromise) return checkoutPromise;

  checkoutPromise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;

    let timeout;

    function fail() {
      clearTimeout(timeout);
      script.remove();
      reject(
        new Error(
          "Could not load Razorpay Checkout. Check your internet connection."
        )
      );
    }

    script.onload = () => {
      clearTimeout(timeout);
      if (window.Razorpay) resolve();
      else fail();
    };

    script.onerror = fail;
    timeout = setTimeout(fail, 15000);

    document.head.appendChild(script);
  }).catch((error) => {
    checkoutPromise = null;
    throw error;
  });

  return checkoutPromise;
}

const money = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
  }).format(amount / 100);

const date = (value) =>
  new Date(value).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

const errorMessage = (error) =>
  error.response?.data?.message ||
  error.message ||
  "Something went wrong. Please try again.";

export default function Payment() {
  const { user } = useApp();
  const location = useLocation();

  // Selected exhibit IDs passed from Explore.jsx
  const selectedIds = location.state?.exhibitIds || [];

  const [config, setConfig] = useState(null);
  const [history, setHistory] = useState(null);
  const [exhibits, setExhibits] = useState([]);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [busy, setBusy] = useState(false);
  const [statusId, setStatusId] = useState("");
  const [notice, setNotice] = useState(null);

  const mounted = useRef(false);
  const lock = useRef(false);
  const activeRequest = useRef(0);

  const selectedExhibits = exhibits.filter((exhibit) =>
    selectedIds.includes(String(exhibit._id))
  );

  // Exhibit prices are stored in rupees.
  // Payment amounts are displayed and submitted in paise.
  const selectedTotal = selectedExhibits.reduce(
    (total, exhibit) => total + Math.round(Number(exhibit.price) * 100),
    0
  );

  async function loadPage() {
    const request = ++activeRequest.current;

    setLoading(true);
    setLoadError("");
    setConfig(null);
    setHistory(null);

    const requests = [
      api.get("/payments/config"),
      api.get("/payments/history"),
    ];

    // Fetch exhibit information only when IDs were passed from Explore.
    if (selectedIds.length > 0) {
      requests.push(api.get("/exhibits"));
    }

    const results = await Promise.allSettled(requests);

    if (!mounted.current || request !== activeRequest.current) return;

    const [settings, records, exhibitResult] = results;

    if (settings.status === "fulfilled") {
      setConfig(settings.value.data);
    }

    if (records.status === "fulfilled") {
      setHistory(records.value.data);
    }

    if (selectedIds.length > 0 && exhibitResult?.status === "fulfilled") {
      const responseData = exhibitResult.value.data;

      const allExhibits = Array.isArray(responseData)
        ? responseData
        : responseData.exhibits || responseData.items || [];

      setExhibits(allExhibits);
    } else {
      setExhibits([]);
    }

    if (
      settings.status === "rejected" ||
      records.status === "rejected" ||
      (selectedIds.length > 0 && exhibitResult?.status === "rejected")
    ) {
      setLoadError(
        "Some payment information is unavailable. Please refresh."
      );
    }

    setLoading(false);
  }

  useEffect(() => {
    mounted.current = true;
    loadPage();

    return () => {
      mounted.current = false;
      activeRequest.current += 1;
    };
  }, [user?.id]);

  async function refreshHistory() {
    const token = localStorage.getItem("musepath_token");

    try {
      const response = await api.get("/payments/history");

      if (
        mounted.current &&
        token === localStorage.getItem("musepath_token")
      ) {
        setHistory(response.data);

        if (config) setLoadError("");
      }
    } catch {
      if (
        mounted.current &&
        token === localStorage.getItem("musepath_token")
      ) {
        setLoadError(
          "Could not refresh payment history. Please refresh the page before trying again."
        );
      }
    }
  }

  function setMessage(type, text) {
    if (mounted.current) {
      setNotice({ type, text });
    }
  }

  function finish() {
    lock.current = false;

    if (mounted.current) {
      setBusy(false);
    }
  }

  async function openCheckout(existingId) {
    if (
      lock.current ||
      !config?.available ||
      !history ||
      loadError
    ) {
      return;
    }

    // A new order must have selected exhibits.
    if (!existingId && selectedIds.length === 0) {
      setMessage(
        "error",
        "Please select at least one paid exhibit from Explore Exhibits."
      );
      return;
    }

    if (!existingId && selectedExhibits.length !== selectedIds.length) {
      setMessage(
        "error",
        "Some selected exhibits could not be loaded. Please return to Explore and select them again."
      );
      return;
    }

    if (!existingId && selectedTotal <= 0) {
      setMessage(
        "error",
        "The selected exhibits do not have a valid payment amount."
      );
      return;
    }

    lock.current = true;
    setBusy(true);
    setNotice(null);

    const token = localStorage.getItem("musepath_token");

    try {
      await loadCheckout();

      if (
        !mounted.current ||
        token !== localStorage.getItem("musepath_token")
      ) {
        finish();
        return;
      }

      // Create a new exhibit order or resume an existing pending order.
      const { data } = existingId
        ? await api.post(`/payments/orders/${existingId}/resume`)
        : await api.post("/payments/orders", {
            exhibitIds: selectedIds,
          });

      if (
        !mounted.current ||
        token !== localStorage.getItem("musepath_token")
      ) {
        finish();
        return;
      }

      const { payment, keyId } = data;

      if (!keyId?.startsWith("rzp_test_")) {
        throw new Error("Only test-mode checkout is supported.");
      }

      await refreshHistory();

      if (
        !mounted.current ||
        token !== localStorage.getItem("musepath_token")
      ) {
        finish();
        return;
      }

      const purchasedNames =
        payment.exhibits?.map((item) => item.title).join(", ") ||
        "Museum exhibits";

      let handled = false;

      const checkout = new window.Razorpay({
        key: keyId,
        order_id: payment.orderId,
        amount: payment.amount,
        currency: payment.currency,

        name: "MusePath",
        description: `${purchasedNames} · TEST ONLY`,

        prefill: {
          name: user.name,
          email: user.email,
        },

        theme: {
          color: "#101c2c",
        },

        handler: async (result) => {
          if (handled) return;
          handled = true;

          try {
            if (
              token !== localStorage.getItem("musepath_token")
            ) {
              return;
            }

            setMessage("info", "Verifying your test payment…");

            const response = await api.post(
              `/payments/orders/${payment.id}/verify`,
              {
                razorpay_payment_id: result.razorpay_payment_id,
                razorpay_order_id: result.razorpay_order_id,
                razorpay_signature: result.razorpay_signature,
              }
            );

            if (
              token !== localStorage.getItem("musepath_token")
            ) {
              return;
            }

            if (response.data.status === "paid") {
              setMessage(
                "success",
                "Test payment verified successfully. Your exhibit purchase has been recorded."
              );
            } else {
              setMessage(
                "info",
                "Payment is awaiting confirmation. Use Check status in your payment history."
              );
            }
          } catch (error) {
            setMessage(
              "error",
              `${errorMessage(error)} Check payment status before retrying.`
            );
          } finally {
            if (
              token === localStorage.getItem("musepath_token")
            ) {
              await refreshHistory();
            }

            finish();
          }
        },

        modal: {
          ondismiss: async () => {
            if (handled) return;
            handled = true;

            setMessage(
              "info",
              "Checkout closed. Check status or resume this pending order from your payment history."
            );

            if (
              token === localStorage.getItem("musepath_token")
            ) {
              await refreshHistory();
            }

            finish();
          },
        },
      });

      checkout.on("payment.failed", () => {
        if (!handled) {
          setMessage(
            "error",
            "The test payment attempt failed. You may retry in checkout or close it and check the order status."
          );
        }
      });

      checkout.open();
    } catch (error) {
      setMessage("error", errorMessage(error));

      if (token === localStorage.getItem("musepath_token")) {
        await refreshHistory();
      }

      finish();
    }
  }

  async function checkStatus(id) {
    if (lock.current) return;

    lock.current = true;
    setStatusId(id);
    setNotice(null);

    try {
      const response = await api.post(
        `/payments/orders/${id}/status`
      );

      if (response.data.status === "paid") {
        setMessage(
          "success",
          "Test payment verified and recorded."
        );
      } else {
        setMessage(
          "info",
          "This order is still pending. No captured payment has been confirmed."
        );
      }
    } catch (error) {
      setMessage("error", errorMessage(error));
    } finally {
      if (mounted.current) {
        await refreshHistory();
        setStatusId("");
      }

      lock.current = false;
    }
  }

  const unavailable =
    loading ||
    !config?.available ||
    !history ||
    Boolean(loadError);

  const hasSelection = selectedIds.length > 0;

  return (
    <section className="va-page">
      <div className="va-shell">
        <Link to="/dashboard" className="va-back">
          <ArrowLeft size={17} />
          Back to dashboard
        </Link>

        <div className="va-page-title">
          <div>
            <p className="va-kicker va-dark-kicker">
              <ShieldCheck size={16} />
              Razorpay test checkout
            </p>

            <h1>Exhibit payment</h1>

            <p>
              Review your selected exhibits and complete your
              museum purchase.
            </p>
          </div>

          <span className="va-test-badge">
            Test mode · No real charges
          </span>
        </div>

        {loadError && (
          <div className="va-notice" role="alert">
            {loadError}

            <button
              className="va-text-button"
              disabled={busy || Boolean(statusId)}
              onClick={loadPage}
            >
              Refresh
            </button>
          </div>
        )}

        {notice && (
          <div
            className={`va-notice ${notice.type}`}
            role={notice.type === "error" ? "alert" : "status"}
          >
            {notice.type === "success" && (
              <CheckCircle2 size={20} />
            )}

            {notice.text}
          </div>
        )}

        <div className="va-checkout-grid">
          <section className="va-pass">
            <div className="va-ticket-icon">
              <ShoppingBag size={36} strokeWidth={1.5} />
            </div>

            <p className="va-kicker">
              MusePath visitor experience
            </p>

            <h2>Explore and purchase exhibits</h2>

            <p>
              Select your favourite paid exhibits and complete
              your purchase through the secure Razorpay test
              checkout.
            </p>

            <div className="va-pass-divider" />

            <span className="va-pass-price">
              {hasSelection ? money(selectedTotal) : "—"}
              <small> total amount</small>
            </span>

            <span className="va-pass-caption">
              <LockKeyhole size={16} />
              No card or bank details are stored by MusePath.
            </span>
          </section>

          <section className="va-panel va-order">
            <h2>Order summary</h2>

            {!hasSelection ? (
              <div>
                <p className="va-empty">
                  No exhibits selected.
                </p>

                <Link to="/" className="va-primary">
                  <Ticket size={18} />
                  Explore exhibits
                  <ArrowRight size={17} />
                </Link>
              </div>
            ) : (
              <>
                <div className="va-exhibit-order-list">
                  {selectedExhibits.map((exhibit) => (
                    <div
                      className="va-order-line"
                      key={exhibit._id}
                    >
                      <span>{exhibit.title}</span>

                      <strong>
                        {money(
                          Math.round(
                            Number(exhibit.price) * 100
                          )
                        )}
                      </strong>
                    </div>
                  ))}
                </div>

                {selectedExhibits.length !== selectedIds.length && (
                  <p className="va-micro" role="alert">
                    Loading selected exhibit details or some
                    exhibits are unavailable.
                  </p>
                )}

                <div className="va-order-line">
                  <span>Selected exhibits</span>
                  <strong>{selectedIds.length}</strong>
                </div>

                <div className="va-order-total">
                  <span>Total (test)</span>
                  <strong>{money(selectedTotal)}</strong>
                </div>

                <button
                  className="va-primary"
                  type="button"
                  disabled={
                    unavailable ||
                    busy ||
                    Boolean(statusId) ||
                    selectedExhibits.length !== selectedIds.length ||
                    selectedTotal <= 0
                  }
                  onClick={() => openCheckout()}
                >
                  <CreditCard size={18} />

                  {busy
                    ? "Processing…"
                    : "Pay with Razorpay"}

                  <ArrowRight size={17} />
                </button>
              </>
            )}

            {!loading && config && !config.available && (
              <p className="va-micro" role="status">
                The administrator must configure Razorpay test
                keys before checkout is available.
              </p>
            )}

            <p className="va-micro">
              Use Razorpay's test payment details only. You will
              not be charged real money.
            </p>
          </section>
        </div>

        <section className="va-panel va-history">
          <div className="va-panel-heading">
            <h2>Test payment history</h2>

            <button
              className="va-text-button"
              type="button"
              disabled={busy || Boolean(statusId)}
              onClick={refreshHistory}
            >
              <RefreshCw size={16} />
              Refresh
            </button>
          </div>

          <p className="va-micro">
            Recent 30 orders. Pending orders remain unpaid until
            Razorpay confirms capture.
          </p>

          {history?.payments?.length ? (
            <div className="va-table-scroll">
              <table className="va-table">
                <thead>
                  <tr>
                    <th>Order &amp; date</th>
                    <th>Exhibits</th>
                    <th>Amount</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {history.payments.map((payment) => (
                    <tr key={payment.id}>
                      <td>
                        <strong>
                          {date(payment.createdAt)}
                        </strong>

                        <small>{payment.orderId}</small>

                        {payment.paymentId && (
                          <small>{payment.paymentId}</small>
                        )}
                      </td>

                      <td>
                        {payment.exhibits?.length ? (
                          <div className="va-purchased-exhibits">
                            {payment.exhibits.map(
                              (exhibit, index) => (
                                <small key={`${payment.id}-${index}`}>
                                  {exhibit.title}
                                </small>
                              )
                            )}
                          </div>
                        ) : (
                          `${payment.quantity || 0} passes`
                        )}
                      </td>

                      <td>{money(payment.amount)}</td>

                      <td>
                        <span
                          className={`va-status ${payment.status}`}
                        >
                          {payment.status === "paid"
                            ? "Paid (test)"
                            : "Pending"}
                        </span>
                      </td>

                      <td>
                        {payment.status === "pending" ? (
                          <div className="va-table-actions">
                            <button
                              className="va-secondary"
                              disabled={
                                !config?.available ||
                                busy ||
                                Boolean(statusId)
                              }
                              onClick={() =>
                                checkStatus(payment.id)
                              }
                            >
                              {statusId === payment.id
                                ? "Checking…"
                                : "Check status"}
                            </button>

                            <button
                              className="va-text-button"
                              disabled={
                                unavailable ||
                                busy ||
                                Boolean(statusId)
                              }
                              onClick={() =>
                                openCheckout(payment.id)
                              }
                            >
                              Resume
                            </button>
                          </div>
                        ) : (
                          <span className="va-paid">
                            <CheckCircle2 size={16} />
                            Confirmed
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="va-empty">
              {loading
                ? "Loading payment history…"
                : history
                ? "Your test payments will appear here."
                : "Payment history unavailable."}
            </p>
          )}
        </section>
      </div>
    </section>
  );
}
