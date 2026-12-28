
import React from "react";

import {
  Link,
  useNavigate,
} from "react-router-dom";

import {
  motion,
  AnimatePresence,
  useReducedMotion,
} from "framer-motion";

import {
  ArrowUpRight,
  Clock3,
  Heart,
  Plus,
  Check,
  Sparkles,
  Headphones,
  MapPin,
} from "lucide-react";

import { useApp } from "../context/AppContext";
import ExhibitImage from "./ExhibitImage";

import "./ExhibitCardExtra.css";

export default function ExhibitCard({ item }) {
  const {
    user,
    authLoading,
    favorites,
    toggleFavorite,
    builder,
    toggleBuilder,
  } = useApp();

  const navigate = useNavigate();
  const reduced = useReducedMotion();

  const saved = (favorites || []).some(
    (x) => x._id === item._id
  );

  const added = (builder || []).some(
    (x) => x._id === item._id
  );

  const path = `/exhibit/${item._id}`;

  const paid =
    Boolean(item.isPaid) &&
    Number(item.price) > 0;

  const price = Number(item.price || 0);

  const personalAction = (action) => {
    if (authLoading) return;

    if (!user) {
      navigate("/login");
      return;
    }

    if (user.role === "visitor") {
      action();
    }
  };

  const disabled =
    authLoading ||
    Boolean(user && user.role !== "visitor");

  return (
    <motion.article
      className="exhibit-card mp-enhanced-card"
      whileHover={
        reduced ? undefined : { y: -5 }
      }
      transition={{ duration: 0.25 }}
    >
      <div className="card-image">
        <Link
          to={path}
          aria-label={`Discover ${item.title}`}
        >
          <ExhibitImage
            src={item.image}
            alt={item.title}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
            }}
          />
        </Link>

        <span className="card-category">
          {item.category}
        </span>

        {/* Exhibit Price */}

        <span
          className={`mp-price-badge ${
            paid ? "paid" : "free"
          }`}
        >
          {paid
            ? `₹${price.toFixed(2)}`
            : "Free"}
        </span>

        {item.featured && (
          <span className="mp-featured-badge">
            <Sparkles size={13} />
            Featured
          </span>
        )}

        <motion.button
          type="button"
          className={`heart ${
            saved ? "active" : ""
          }`}
          disabled={disabled}
          title={
            saved
              ? "Remove from favorites"
              : "Add to favorites"
          }
          aria-label={
            saved
              ? "Remove from favorites"
              : "Add to favorites"
          }
          aria-pressed={saved}
          whileTap={
            reduced ? undefined : { scale: 0.85 }
          }
          onClick={() =>
            personalAction(
              () => toggleFavorite(item._id)
            )
          }
        >
          <Heart
            size={18}
            fill={
              saved ? "currentColor" : "none"
            }
          />
        </motion.button>
      </div>

      <div className="card-body">
        <div className="card-meta">
          <span>{item.era}</span>

          <span>
            <Clock3 size={13} />
            {item.duration || 5} min
          </span>
        </div>

        <Link to={path}>
          <h3>{item.title}</h3>
        </Link>

        <p>
          {item.subtitle || item.description}
        </p>

        <div className="mp-exhibit-details">
          {item.code && (
            <span className="mp-exhibit-code">
              {item.code}
            </span>
          )}

          {item.audioText?.trim() && (
            <span className="mp-audio-label">
              <Headphones size={14} />
              Audio guide
            </span>
          )}
        </div>

        {item.location && (
          <div className="mp-exhibit-location">
            <MapPin size={14} />
            {item.location}
          </div>
        )}

        <div className="card-actions">
          <Link
            to={path}
            className="text-link"
          >
            Discover exhibit
            <ArrowUpRight size={16} />
          </Link>

          <motion.button
            type="button"
            className={`small-add ${
              added ? "added" : ""
            }`}
            disabled={disabled}
            onClick={() =>
              personalAction(
                () => toggleBuilder(item)
              )
            }
            title={
              added
                ? "Remove from tour"
                : "Add to tour"
            }
            aria-label={
              added
                ? "Remove from tour"
                : "Add to tour"
            }
            aria-pressed={added}
            whileTap={
              reduced ? undefined : { scale: 0.85 }
            }
          >
            <AnimatePresence
              mode="wait"
              initial={false}
            >
              <motion.span
                key={added ? "check" : "plus"}
                initial={
                  reduced
                    ? false
                    : {
                        opacity: 0,
                        rotate: -35,
                        scale: 0.7,
                      }
                }
                animate={{
                  opacity: 1,
                  rotate: 0,
                  scale: 1,
                }}
                exit={
                  reduced
                    ? undefined
                    : {
                        opacity: 0,
                        scale: 0.7,
                      }
                }
                transition={{ duration: 0.15 }}
              >
                {added ? (
                  <Check size={17} />
                ) : (
                  <Plus size={17} />
                )}
              </motion.span>
            </AnimatePresence>
          </motion.button>
        </div>
      </div>
    </motion.article>
  );
}
