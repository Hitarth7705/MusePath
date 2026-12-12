import React from "react";

import { Link } from "react-router-dom";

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
    favorites,
    toggleFavorite,
    builder,
    toggleBuilder,
  } = useApp();

  const saved = (favorites || []).some(
    (x) => x._id === item._id
  );

  const added = (builder || []).some(
    (x) => x._id === item._id
  );

  return (
    <article className="exhibit-card mp-enhanced-card">

      {/* Exhibit Image */}

      <div className="card-image">

        <Link to={"/exhibit/" + item._id}>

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

        {item.featured && (
          <span className="mp-featured-badge">
            <Sparkles size={13} />
            Featured
          </span>
        )}

        <button
          type="button"
          className={
            "heart " + (saved ? "active" : "")
          }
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
          onClick={() =>
            toggleFavorite(item._id)
          }
        >

          <Heart
            size={18}
            fill={
              saved
                ? "currentColor"
                : "none"
            }
          />

        </button>

      </div>

      {/* Exhibit Information */}

      <div className="card-body">

        <div className="card-meta">

          <span>{item.era}</span>

          <span>
            <Clock3 size={13} />
            {item.duration || 5} min
          </span>

        </div>

        <Link to={"/exhibit/" + item._id}>
          <h3>{item.title}</h3>
        </Link>

        <p>
          {item.subtitle ||
            item.description}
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

        {/* Card Actions */}

        <div className="card-actions">

          <Link
            to={"/exhibit/" + item._id}
            className="text-link"
          >
            Discover exhibit

            <ArrowUpRight size={16} />
          </Link>

          <button
            type="button"
            className={
              "small-add " +
              (added ? "added" : "")
            }
            onClick={() =>
              toggleBuilder(item)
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
          >

            {added ? (
              <Check size={17} />
            ) : (
              <Plus size={17} />
            )}

          </button>

        </div>

      </div>

    </article>
  );
}