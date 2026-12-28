import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight, Heart, Route, Ticket, Compass, QrCode, UserRound, CreditCard } from "lucide-react";
import { api, useApp } from "../context/AppContext";
import "./VisitorAccount.css";

const money = (amount) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(amount / 100);
const date = (value) => value ? new Date(value).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "—";

export default function VisitorDashboard() {
  const { user } = useApp();
  const [data, setData] = useState({ favorites: null, tours: null, history: null });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(false);
    setData({ favorites: null, tours: null, history: null });
    Promise.allSettled([
      api.get("/visitor/favorites", { signal: controller.signal }),
      api.get("/visitor/tours", { signal: controller.signal }),
      api.get("/payments/history", { signal: controller.signal }),
    ]).then(([favorites, tours, history]) => {
      if (controller.signal.aborted) return;
      setData({
        favorites: favorites.status === "fulfilled" ? favorites.value.data : null,
        tours: tours.status === "fulfilled" ? tours.value.data : null,
        history: history.status === "fulfilled" ? history.value.data : null,
      });
      setError([favorites, tours, history].some(item => item.status === "rejected"));
      setLoading(false);
    });
    return () => controller.abort();
  }, [user?.id, version]);

  const { favorites, tours, history } = data;
  const stats = [
    { label: "Saved exhibits", value: favorites?.length, icon: Heart, link: "/favorites" },
    { label: "Personal tours", value: tours?.length, icon: Route, link: "/tours" },
    { label: "Paid demo passes", value: history?.summary?.passes, icon: Ticket, link: "/payment" },
    { label: "Test payments", value: history?.summary?.totalAmount == null ? null : money(history.summary.totalAmount), icon: CreditCard, link: "/payment" },
  ];

  return <section className="va-page">
    <div className="va-shell">
      <div className="va-hero">
        <div>
          <p className="va-kicker"><Compass size={16} /> Your visitor space</p>
          <h1>Welcome back, {user?.name?.trim().split(/\s+/)[0] || "explorer"}.</h1>
          <p>Pick up where you left off, revisit your collection and plan your next museum discovery.</p>
          <div className="va-actions">
            <Link className="va-primary" to="/explore">Explore exhibits <ArrowUpRight size={18} /></Link>
            <Link className="va-hero-link" to="/scan"><QrCode size={18} /> Scan an exhibit</Link>
          </div>
        </div>
        <div className="va-hero-art" aria-hidden="true"><Compass strokeWidth={0.65} size={150} /></div>
      </div>

      {error && <div className="va-notice" role="alert">Some dashboard data could not be loaded. <button className="va-text-button" onClick={() => setVersion(v => v + 1)}>Try again</button></div>}
      <div className="va-stats" aria-busy={loading}>
        {stats.map(({ label, value, icon: Icon, link }) => <Link className="va-stat" to={link} key={label}>
          <span className="va-icon"><Icon size={20} /></span><ArrowUpRight className="va-stat-arrow" size={16} />
          <strong>{value ?? (loading ? "…" : "—")}</strong><span>{label}</span>
        </Link>)}
      </div>

      <div className="va-dashboard-grid">
        <section className="va-panel">
          <div className="va-panel-heading"><h2><Heart size={20} /> Saved exhibits</h2><Link to="/favorites">View all <ArrowRight size={16} /></Link></div>
          {favorites?.length ? <ul className="va-list">{favorites.slice(0, 4).map(exhibit => <li key={exhibit._id}>
            <Link to={`/exhibit/${exhibit._id}`}><span><strong>{exhibit.title}</strong><small>{exhibit.category || exhibit.era || "Exhibit"}</small></span><ArrowRight size={16} /></Link>
          </li>)}</ul> : <p className="va-empty">{loading ? "Loading your collection…" : favorites ? "Save your favorite artifacts as you explore." : "Collection unavailable."}</p>}
        </section>
        <section className="va-panel">
          <div className="va-panel-heading"><h2><Route size={20} /> Personal tours</h2><Link to="/tours">Manage <ArrowRight size={16} /></Link></div>
          {tours?.length ? <ul className="va-list">{tours.slice(-4).reverse().map(tour => <li key={tour._id}>
            <Link to="/tours"><span><strong>{tour.name}</strong><small>{tour.exhibits?.length || 0} exhibits · {date(tour.createdAt)}</small></span><ArrowRight size={16} /></Link>
          </li>)}</ul> : <p className="va-empty">{loading ? "Loading your tours…" : tours ? "Create a personal tour to discover at your own pace." : "Tours unavailable."}</p>}
        </section>
        <section className="va-panel">
          <div className="va-panel-heading"><h2><CreditCard size={20} /> Recent test payments</h2><Link to="/payment">Payment history <ArrowRight size={16} /></Link></div>
          {history?.payments?.length ? <ul className="va-list">{history.payments.slice(0, 4).map(payment => <li key={payment.id}>
            <Link to="/payment"><span><strong>{money(payment.amount)}</strong><small>{payment.quantity} demo pass{payment.quantity === 1 ? "" : "es"} · {date(payment.createdAt)}</small></span><span className={`va-status ${payment.status}`}>{payment.status === "paid" ? "Paid (test)" : "Pending"}</span></Link>
          </li>)}</ul> : <p className="va-empty">{loading ? "Loading your payments…" : history ? "No test payments yet." : "Payment history unavailable."}</p>}
          <Link className="va-primary" to="/payment"><Ticket size={18} /> Get a demo pass</Link>
          <p className="va-micro">Test transactions only. No real museum admission or charges.</p>
        </section>
        <section className="va-panel">
          <div className="va-panel-heading"><h2><UserRound size={20} /> My account</h2></div>
          <div className="va-account"><span className="va-avatar">{user?.name?.slice(0, 1)?.toUpperCase() || "V"}</span><div><strong>{user?.name}</strong><small>{user?.email}</small></div></div>
          <p className="va-micro">Visitor account</p>
          <Link className="va-secondary" to="/explore">Continue exploring <ArrowRight size={16} /></Link>
        </section>
      </div>
    </div>
  </section>;
}
