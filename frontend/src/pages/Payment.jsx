import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight, CheckCircle2, CreditCard, LockKeyhole, RefreshCw, ShieldCheck, Ticket } from "lucide-react";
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
      reject(new Error("Could not load Razorpay Checkout. Check your internet connection."));
    }
    script.onload = () => {
      clearTimeout(timeout);
      if (window.Razorpay) resolve();
      else fail();
    };
    script.onerror = fail;
    timeout = setTimeout(fail, 15000);
    document.head.appendChild(script);
  }).catch(error => { checkoutPromise = null; throw error; });
  return checkoutPromise;
}

const money = (amount) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(amount / 100);
const date = (value) => new Date(value).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
const errorMessage = (error) => error.response?.data?.message || error.message || "Something went wrong. Please try again.";

export default function Payment() {
  const { user } = useApp();
  const [config, setConfig] = useState(null);
  const [history, setHistory] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [qty, setQty] = useState(1);
  const [busy, setBusy] = useState(false);
  const [statusId, setStatusId] = useState("");
  const [notice, setNotice] = useState(null);
  const mounted = useRef(false);
  const lock = useRef(false);
  const activeRequest = useRef(0);

  async function loadPage() {
    const request = ++activeRequest.current;
    setLoading(true);
    setLoadError("");
    setConfig(null);
    setHistory(null);
    const [settings, records] = await Promise.allSettled([api.get("/payments/config"), api.get("/payments/history")]);
    if (!mounted.current || request !== activeRequest.current) return;
    if (settings.status === "fulfilled") setConfig(settings.value.data);
    if (records.status === "fulfilled") setHistory(records.value.data);
    if ([settings, records].some(r => r.status === "rejected")) setLoadError("Some payment information is unavailable. Please refresh.");
    setLoading(false);
  }

  useEffect(() => {
    mounted.current = true;
    loadPage();
    return () => { mounted.current = false; activeRequest.current += 1; };
  }, [user?.id]);

  async function refreshHistory() {
    const token = localStorage.getItem("musepath_token");
    try {
      const response = await api.get("/payments/history");
      if (mounted.current && token === localStorage.getItem("musepath_token")) {
        setHistory(response.data);
        if (config) setLoadError("");
      }
    } catch {
      if (mounted.current && token === localStorage.getItem("musepath_token")) setLoadError("Could not refresh payment history. Please refresh the page before trying again.");
    }
  }

  function setMessage(type, text) {
    if (mounted.current) setNotice({ type, text });
  }
  function finish() {
    lock.current = false;
    if (mounted.current) setBusy(false);
  }

  async function openCheckout(existingId) {
    if (lock.current || !config?.available || !history || loadError) return;
    lock.current = true;
    setBusy(true);
    setNotice(null);
    const token = localStorage.getItem("musepath_token");
    try {
      await loadCheckout();
      if (!mounted.current || token !== localStorage.getItem("musepath_token")) { finish(); return; }
      const { data } = existingId ? await api.post(`/payments/orders/${existingId}/resume`) : await api.post("/payments/orders", { quantity: qty });
      if (!mounted.current || token !== localStorage.getItem("musepath_token")) { finish(); return; }
      const { payment, keyId } = data;
      if (!keyId?.startsWith("rzp_test_")) throw new Error("Only test-mode checkout is supported.");
      await refreshHistory();
      if (!mounted.current || token !== localStorage.getItem("musepath_token")) { finish(); return; }
      let handled = false;
      const checkout = new window.Razorpay({
        key: keyId,
        order_id: payment.orderId,
        amount: payment.amount,
        currency: payment.currency,
        name: "MusePath",
        description: `${payment.quantity} demo museum pass${payment.quantity === 1 ? "" : "es"} · TEST ONLY`,
        prefill: { name: user.name, email: user.email },
        theme: { color: "#101c2c" },
        handler: async (result) => {
          if (handled) return;
          handled = true;
          try {
            if (token !== localStorage.getItem("musepath_token")) return;
            setMessage("info", "Verifying your test payment…");
            const response = await api.post(`/payments/orders/${payment.id}/verify`, {
              razorpay_payment_id: result.razorpay_payment_id,
              razorpay_order_id: result.razorpay_order_id,
              razorpay_signature: result.razorpay_signature,
            });
            if (token !== localStorage.getItem("musepath_token")) return;
            if (response.data.status === "paid") setMessage("success", "Test payment verified successfully. Your demo passes are recorded.");
            else setMessage("info", "Payment is awaiting confirmation. Use Check status in your payment history.");
          } catch (error) {
            setMessage("error", `${errorMessage(error)} Check payment status before retrying.`);
          } finally {
            if (token === localStorage.getItem("musepath_token")) await refreshHistory();
            finish();
          }
        },
        modal: {
          ondismiss: async () => {
            if (handled) return;
            handled = true;
            setMessage("info", "Checkout closed. Check status or resume this pending order from your payment history.");
            if (token === localStorage.getItem("musepath_token")) await refreshHistory();
            finish();
          },
        },
      });
      checkout.on("payment.failed", () => {
        if (!handled) setMessage("error", "The test payment attempt failed. You may retry in checkout or close it and check the order status.");
      });
      checkout.open();
    } catch (error) {
      setMessage("error", errorMessage(error));
      if (token === localStorage.getItem("musepath_token")) await refreshHistory();
      finish();
    }
  }

  async function checkStatus(id) {
    if (lock.current) return;
    lock.current = true;
    setStatusId(id);
    setNotice(null);
    try {
      const response = await api.post(`/payments/orders/${id}/status`);
      if (response.data.status === "paid") setMessage("success", "Test payment verified and recorded.");
      else setMessage("info", "This order is still pending. No captured payment has been confirmed.");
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

  const unavailable = loading || !config?.available || !history || Boolean(loadError);
  return <section className="va-page">
    <div className="va-shell">
      <Link to="/dashboard" className="va-back"><ArrowLeft size={17} /> Back to dashboard</Link>
      <div className="va-page-title"><div><p className="va-kicker va-dark-kicker"><ShieldCheck size={16} /> Razorpay test checkout</p><h1>Museum pass payment</h1><p>Experience the checkout flow and view your saved test transactions.</p></div><span className="va-test-badge">Test mode · No real charges</span></div>
      {loadError && <div className="va-notice" role="alert">{loadError} <button className="va-text-button" disabled={busy || Boolean(statusId)} onClick={loadPage}>Refresh</button></div>}
      {notice && <div className={`va-notice ${notice.type}`} role={notice.type === "error" ? "alert" : "status"}>{notice.type === "success" && <CheckCircle2 size={20} />}{notice.text}</div>}
      <div className="va-checkout-grid">
        <section className="va-pass">
          <div className="va-ticket-icon"><Ticket size={36} strokeWidth={1.5} /></div>
          <p className="va-kicker">MusePath visitor experience</p>
          <h2>Demo museum visitor pass</h2>
          <p>This is a test product for demonstrating museum booking payments. It does not grant real museum admission.</p>
          <div className="va-pass-divider" />
          <span className="va-pass-price">{config ? money(config.unitAmount) : "—"} <small>per pass</small></span>
          <span className="va-pass-caption"><LockKeyhole size={16} /> No card or bank details are stored by MusePath.</span>
        </section>
        <section className="va-panel va-order">
          <h2>Order summary</h2>
          <label htmlFor="pass-quantity">Number of passes</label>
          <select id="pass-quantity" value={qty} disabled={unavailable || busy || Boolean(statusId)} onChange={event => setQty(Number(event.target.value))}>
            {Array.from({ length: config?.maxQuantity || 10 }, (_, index) => index + 1).map(n => <option key={n} value={n}>{n} pass{n === 1 ? "" : "es"}</option>)}
          </select>
          <div className="va-order-line"><span>Price per pass</span><strong>{config ? money(config.unitAmount) : "—"}</strong></div>
          <div className="va-order-line"><span>Quantity</span><strong>{qty}</strong></div>
          <div className="va-order-total"><span>Total (test)</span><strong>{config ? money(config.unitAmount * qty) : "—"}</strong></div>
          <button className="va-primary" type="button" disabled={unavailable || busy || Boolean(statusId)} onClick={() => openCheckout()}>
            <CreditCard size={18} /> {busy ? "Processing…" : "Pay with Razorpay"} <ArrowRight size={17} />
          </button>
          {!loading && config && !config.available && <p className="va-micro" role="status">The administrator must configure Razorpay test keys before checkout is available.</p>}
          <p className="va-micro">Use Razorpay's test payment details only. You will not be charged real money.</p>
        </section>
      </div>
      <section className="va-panel va-history">
        <div className="va-panel-heading"><h2>Test payment history</h2><button className="va-text-button" type="button" disabled={busy || Boolean(statusId)} onClick={refreshHistory}><RefreshCw size={16} /> Refresh</button></div>
        <p className="va-micro">Recent 30 orders. Pending orders remain unpaid until Razorpay confirms capture.</p>
        {history?.payments?.length ? <div className="va-table-scroll"><table className="va-table"><thead><tr><th>Order &amp; date</th><th>Passes</th><th>Amount</th><th>Status</th><th>Actions</th></tr></thead><tbody>
          {history.payments.map(p => <tr key={p.id}><td><strong>{date(p.createdAt)}</strong><small>{p.orderId}</small>{p.paymentId && <small>{p.paymentId}</small>}</td><td>{p.quantity}</td><td>{money(p.amount)}</td><td><span className={`va-status ${p.status}`}>{p.status === "paid" ? "Paid (test)" : "Pending"}</span></td><td>{p.status === "pending" ? <div className="va-table-actions">
            <button className="va-secondary" disabled={!config?.available || busy || Boolean(statusId)} onClick={() => checkStatus(p.id)}>{statusId === p.id ? "Checking…" : "Check status"}</button>
            <button className="va-text-button" disabled={unavailable || busy || Boolean(statusId)} onClick={() => openCheckout(p.id)}>Resume</button>
          </div> : <span className="va-paid"><CheckCircle2 size={16} /> Confirmed</span>}</td></tr>)}
        </tbody></table></div> : <p className="va-empty">{loading ? "Loading payment history…" : history ? "Your test payments will appear here." : "Payment history unavailable."}</p>}
      </section>
    </div>
  </section>;
}
