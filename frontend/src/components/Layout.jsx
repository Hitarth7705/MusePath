
import React, { useState } from "react";

import {
  Link,
  NavLink,
  useNavigate,
} from "react-router-dom";

import {
  Compass,
  Menu,
  X,
  ArrowUpRight,
  LogOut,
  Linkedin,
  Instagram,
  Facebook,
} from "lucide-react";

import { motion } from "framer-motion";

import { useApp } from "../context/AppContext";

// ========================================
// Social Media Configuration
// ========================================

const socialLinks = [
  {
    name: "LinkedIn",
    icon: Linkedin,
    url: "https://www.linkedin.com/in/hitarth-purani/",
    className: "linkedin",
  },
  {
    name: "Instagram",
    icon: Instagram,
    url: "https://www.instagram.com/hitarth_7705/",
    className: "instagram",
  },
  {
    name: "Facebook",
    icon: Facebook,
    url: "https://www.facebook.com/hitarth.yt",
    className: "facebook",
  },
];

// ========================================
// Main Layout
// ========================================

export default function Layout({ children }) {
  const { user, logout, notice, builder } = useApp();

  const [open, setOpen] = useState(false);

  const navigate = useNavigate();

  return (
    <>
      {/* Navigation Bar */}

      <header className="header">
        <div className="shell nav">
          <Link
            to="/"
            className="brand"
            onClick={() => setOpen(false)}
          >
            <span className="brand-icon">
              <Compass size={22} />
            </span>

            muse<span>path</span><i>.</i>
          </Link>

          <nav
            className={
              open ? "navlinks open" : "navlinks"
            }
          >
            <NavLink
              to="/explore"
              onClick={() => setOpen(false)}
            >
              Explore exhibits
            </NavLink>

            <NavLink
              to="/tours"
              onClick={() => setOpen(false)}
            >
              My tours

              {builder.length > 0 && (
                <span className="count">
                  {builder.length}
                </span>
              )}
            </NavLink>

            <NavLink
              to="/favorites"
              onClick={() => setOpen(false)}
            >
              Favorites
            </NavLink>

            <NavLink
              to="/scan"
              onClick={() => setOpen(false)}
            >
              Scan code
            </NavLink>
          </nav>

          <div className="nav-right">
            {user ? (
              <>
                <span className="hello">
                  Hi, {user.name.split(" ")[0]}
                </span>

                <button
                  className="icon-button"
                  title="Sign out"
                  onClick={() => {
                    logout();
                    navigate("/");
                  }}
                >
                  <LogOut size={18} />
                </button>
              </>
            ) : (
              <Link
                className="nav-signin"
                to="/login"
              >
                Sign in
                <ArrowUpRight size={15} />
              </Link>
            )}

            <button
              className="mobile-menu"
              onClick={() => setOpen(!open)}
              aria-label="Toggle menu"
            >
              {open ? <X /> : <Menu />}
            </button>
          </div>
        </div>
      </header>

      {/* Notification */}

      {notice && (
        <div className="toast">{notice}</div>
      )}

      {/* Page Content */}

      <main>{children}</main>

      {/* ========================================
          Animated Footer
      ======================================== */}

      <footer className="footer">

        <div
          className="footer-glow"
          aria-hidden="true"
        />

        <div className="shell footer-top">

          {/* Footer Brand */}

          <motion.div
            className="footer-brand-section"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
          >
            <Link
              to="/"
              className="brand footer-brand"
            >
              <span className="brand-icon">
                <Compass size={20} />
              </span>

              muse<span>path</span><i>.</i>
            </Link>

            <p>
              Art has a story. Find your way into it.
            </p>
          </motion.div>

          {/* Quick Links */}

          <motion.div
            className="footer-links"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{
              duration: 0.6,
              delay: 0.15,
            }}
          >
            <Link to="/explore">Explore</Link>

            <Link to="/tours">Build a tour</Link>

            <Link to="/scan">Scan an exhibit</Link>

            <Link to="/favorites">Favorites</Link>
          </motion.div>

          {/* Social Media Links */}

          <div className="footer-social-section">

            <motion.h4
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5 }}
            >
              CONNECT WITH US
            </motion.h4>

            <div className="footer-socials">

              {socialLinks.map((social, index) => {
                const Icon = social.icon;

                return (
                  <motion.a
                    key={social.name}
                    href={social.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={social.name}
                    className={
                      `social-icon ${social.className}`
                    }
                    initial={{
                      opacity: 0,
                      scale: 0.5,
                    }}
                    whileInView={{
                      opacity: 1,
                      scale: 1,
                    }}
                    viewport={{ once: true }}
                    transition={{
                      type: "spring",
                      stiffness: 220,
                      damping: 16,
                      delay: index * 0.15,
                    }}
                    whileHover={{
                      y: -8,
                      scale: 1.12,
                      rotate: -8,
                    }}
                    whileTap={{
                      scale: 0.88,
                    }}
                  >
                    <Icon
                      size={21}
                      strokeWidth={1.8}
                    />

                    <span
                      className="social-tooltip"
                      aria-hidden="true"
                    >
                      {social.name}
                    </span>
                  </motion.a>
                );
              })}

            </div>

            <p className="footer-social-text">
              Follow the journey.
            </p>

          </div>
        </div>

        {/* Footer Copyright */}

        <div className="shell footer-bottom">
          <span>
            © {new Date().getFullYear()} MusePath.
            Made with ❤️ by Hitarth Purani.
          </span>

          <span>
            Discover more. Wander freely.
          </span>
        </div>

      </footer>
    </>
  );
}
