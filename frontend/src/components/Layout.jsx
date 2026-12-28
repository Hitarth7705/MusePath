import React, { useState, useEffect, useRef } from "react";
import { Link, NavLink, useNavigate, useLocation } from "react-router-dom";
import { Compass, Menu, X, ArrowUpRight, ArrowUp, LogOut, ChevronDown, LayoutDashboard, Heart, Route, QrCode, Linkedin, Instagram, Facebook, Github, CreditCard } from "lucide-react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { useApp } from "../context/AppContext";
import "./Layout.css";

const socials = [
  { name: "LinkedIn", icon: Linkedin, url: "https://www.linkedin.com/in/hitarth-purani/" },
  { name: "Instagram", icon: Instagram, url: "https://www.instagram.com/hitarth_7705/" },
  { name: "Facebook", icon: Facebook, url: "https://www.facebook.com/hitarth.yt" },
  { name: "GitHub", icon: Github, url: "https://github.com/Hitarth7705" },
];
const publicLinks = [
  { to: "/", label: "Home" },
  { to: "/explore", label: "Explore exhibits" },
  { to: "/about", label: "About Us" },
  { to: "/contact", label: "Contact Us" },
];const visitorLinks = [
  {
    to: "/dashboard",
    label: "Dashboard",
    icon: LayoutDashboard,
  },
  {
    to: "/tours",
    label: "My Tours",
    icon: Route,
  },
  {
    to: "/favorites",
    label: "Favorites",
    icon: Heart,
  },
  {
    to: "/payment",
    label: "Payments",
    icon: CreditCard,
  },
];
export default function Layout({ children }) {
  const { user, logout, notice, builder, authLoading } = useApp();
  const [open, setOpen] = useState(false);
  const [profile, setProfile] = useState(false);
  const profileRef = useRef(null);
  const profileButton = useRef(null);
  const menuButton = useRef(null);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const reduced = useReducedMotion();
  const visitor = user?.role === "visitor";
  const admin = user?.role === "admin";
  const name = user?.name || "Member";
  const initials = name.trim().split(/\s+/).slice(0, 2).map(s => s[0] || "").join("").toUpperCase();
  const links = [...publicLinks, ...(visitor ? visitorLinks : []), ...(user ? [{ to: "/scan", label: "Scan code", icon: QrCode }] : [])];
  useEffect(() => { setOpen(false); setProfile(false); }, [pathname]);
  useEffect(() => {
    function key(e) { if (e.key === "Escape") { if (profile) profileButton.current?.focus(); else if (open) menuButton.current?.focus(); setOpen(false); setProfile(false); } }
    function outside(e) { if (!profileRef.current?.contains(e.target)) setProfile(false); }
    document.addEventListener("keydown", key);
    document.addEventListener("pointerdown", outside);
    return () => { document.removeEventListener("keydown", key); document.removeEventListener("pointerdown", outside); };
  }, [open, profile]);
  function signOut() { logout(); setProfile(false); setOpen(false); navigate("/", { replace: true }); }
  const reveal = { initial: reduced ? false : { opacity: 0, y: 18 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true }, transition: { duration: reduced ? 0 : .5 } };
  function navItems() { return links.map(({to,label}) => <NavLink key={to} to={to} end={to === "/"} onClick={() => setOpen(false)}>{label}{to === "/tours" && builder?.length > 0 && <span className="mh-count">{builder.length}</span>}</NavLink>); }
  const brand = <><span className="mh-brand-icon"><Compass size={24}/></span><span>muse<span className="mh-gold">path.</span></span></>;
  return <>
    <a href="#mp-main-content" className="mp-skip-link">Skip to main content</a>
    <header className="mh-header" data-layout="modern-heritage">
      <div className="mh-nav-shell">
        <Link to="/" className="mh-brand" onClick={() => setOpen(false)}>{brand}</Link>
        <nav className="mh-desktop-nav" aria-label="Main navigation">{navItems()}</nav>
        <div className="mh-actions">
          {!authLoading && !user && <div className="mh-guest"><Link to="/login">Sign in</Link><Link className="mh-gold-button" to="/register">Create account <ArrowUpRight size={16}/></Link></div>}
          {user && <div className="mh-profile" ref={profileRef}>
            <button type="button" ref={profileButton} className="mh-profile-trigger" aria-expanded={profile} aria-controls="mh-profile-panel" onClick={() => {setProfile(p => !p); setOpen(false);}}><span className="mh-avatar">{initials}</span><span className="mh-profile-name">{name.split(" ")[0]}</span><ChevronDown size={16}/></button>
            <AnimatePresence>{profile && <motion.div id="mh-profile-panel" className="mh-profile-panel" initial={reduced ? false : {opacity:0,y:8}} animate={{opacity:1,y:0}} exit={{opacity:0,y:8}}>
              <div className="mh-profile-details"><strong>{name}</strong><small>{user.email}</small><small>{admin ? "Administrator" : "Visitor"}</small></div>
              {visitor && visitorLinks.map(({to,label,icon:Icon}) => <Link key={to} to={to} onClick={() => setProfile(false)}><Icon size={17}/>{label}</Link>)}
              {admin && <Link to="/admin/dashboard" onClick={() => setProfile(false)}><LayoutDashboard size={17}/>Admin dashboard</Link>}
              <button type="button" onClick={signOut}><LogOut size={17}/>Sign out</button>
            </motion.div>}</AnimatePresence>
          </div>}
          <button ref={menuButton} type="button" className="mh-mobile-toggle" aria-label={open ? "Close navigation" : "Open navigation"} aria-expanded={open} aria-controls="mh-mobile-nav" onClick={() => {setOpen(v => !v); setProfile(false);}}>{open ? <X/> : <Menu/>}</button>
        </div>
      </div>
      <AnimatePresence>{open && <motion.nav id="mh-mobile-nav" className="mh-mobile-nav" aria-label="Mobile navigation" initial={reduced ? false : {opacity:0,y:-8}} animate={{opacity:1,y:0}} exit={{opacity:0,y:-8}}>{navItems()}{!authLoading && !user && <><Link to="/login" onClick={() => setOpen(false)}>Sign in</Link><Link to="/register" onClick={() => setOpen(false)}>Create account</Link></>}{admin && <Link to="/admin/dashboard">Admin dashboard</Link>}</motion.nav>}</AnimatePresence>
    </header>
    {notice && <div className="toast" role="status" aria-live="polite">{notice}</div>}
    <main id="mp-main-content" tabIndex={-1}>{children}</main>
    <footer className="mh-footer">
      <div className="mh-footer-glow" aria-hidden="true"/>
      <div className="mh-footer-shell">
        <motion.div className="mh-footer-intro" {...reveal}><Link to="/" className="mh-brand">{brand}</Link><h2>History deserves to be discovered.</h2><p>Connecting people with art, culture and heritage through meaningful digital experiences.</p></motion.div>
        <div className="mh-footer-grid">
          <motion.div {...reveal}><h3>Discover</h3><Link to="/">Home</Link><Link to="/explore">Explore exhibits</Link><Link to="/about">About MusePath</Link></motion.div>
          <motion.div {...reveal}><h3>Your experience</h3>{!admin && <><Link to={visitor ? "/tours" : "/login"}>Personal tours</Link><Link to={visitor ? "/favorites" : "/login"}>Saved favorites</Link></>}<Link to={user ? "/scan" : "/login"}>Scan an exhibit</Link></motion.div>
          <motion.div {...reveal}><h3>Your account</h3>{user ? <>{admin && <Link to="/admin/dashboard">Admin dashboard</Link>}<button type="button" onClick={signOut}>Sign out</button></> : <><Link to="/login">Sign in</Link><Link to="/register">Create account</Link></>}</motion.div>
          <motion.div {...reveal}><h3>Connect with us</h3><Link to="/contact">Contact Us</Link><p>Follow the journey.</p><div className="mh-socials">{socials.map(({name,icon:Icon,url}) => <motion.a key={name} href={url} target="_blank" rel="noopener noreferrer" aria-label={name} title={name} whileHover={reduced ? {} : {y:-5,rotate:-6}} whileTap={reduced ? {} : {scale:.94}}><Icon size={20}/></motion.a>)}</div></motion.div>
        </div>
        <div className="mh-footer-bottom"><div>© {new Date().getFullYear()} MusePath. All rights reserved.<small>Designed &amp; developed by Hitarth Purani.</small></div><button type="button" onClick={() => window.scrollTo({top:0,behavior:reduced ? "auto" : "smooth"})}>Back to top <ArrowUp size={17}/></button></div>
      </div>
    </footer>
  </>;
}
