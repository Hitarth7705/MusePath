import HomeSections from "../components/HomeSections";
import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import {
  ArrowUpRight,
  ScanLine,
  Headphones,
  Route,
} from "lucide-react";

import { api } from "../context/AppContext";
import ExhibitCard from "../components/ExhibitCard";
import HeroArtifact from "../components/HeroArtifact";

export default function Home() {
  const [items, setItems] = useState([]);

  useEffect(() => {
    api
      .get("/exhibits")
      .then((r) => setItems(r.data))
      .catch(() => {});
  }, []);

  return (
    <>
      {/* ========================================
          HERO SECTION
      ======================================== */}

      <section className="hero">

        {/* Existing background and overlay */}

        <div className="hero-image" />
        <div className="hero-shade" />

        {/* NEW: Interactive animated artifact */}

        <HeroArtifact />

        {/* Hero content */}

        <div className="shell hero-content">

          <div className="eyebrow light">
            <span className="line" />
            THE MUSEUM, REIMAGINED
          </div>

          <h1>
            Every exhibit
            <br />
            has a <em>story.</em>
            <br />
            Find yours.
          </h1>

          <p>
            Explore extraordinary collections, uncover hidden
            stories, and create a museum journey that’s
            entirely your own.
          </p>

          <div className="hero-buttons">

            <Link
              className="btn btn-lime"
              to="/explore"
            >
              Explore the collection
              <ArrowUpRight size={19} />
            </Link>

            <Link
              className="btn btn-outline"
              to="/scan"
            >
              <ScanLine size={19} />
              Scan an exhibit
            </Link>

          </div>

          <div className="hero-bottom">
            <span>YOUR JOURNEY STARTS HERE</span>
            <span>SCROLL TO EXPLORE ↓</span>
          </div>

        </div>

        <div className="hero-side">
          DISCOVER · EXPLORE · CONNECT
        </div>

      </section>

      {/* ========================================
          INTRODUCTION SECTION
      ======================================== */}

      <section className="intro shell">

        <div className="intro-top">

          <div>
            <div className="eyebrow">
              <span className="line" />
              A NEW WAY TO EXPLORE
            </div>

            <h2>
              Curiosity is your
              <br />
              <em>best guide.</em>
            </h2>
          </div>

          <p>
            MusePath brings the museum to life, one discovery
            at a time. Go beyond the display case with
            stories, sound, and experiences made for you.
          </p>

        </div>

        {/* ========================================
            FEATURE CARDS
        ======================================== */}

        <div className="feature-grid">

          {/* Feature 1: QR Scanner */}

          <div className="feature">

            <span className="feature-icon">
              <ScanLine size={25} />
            </span>

            <span className="feature-number">
              01 / DISCOVER
            </span>

            <h3>Scan & uncover</h3>

            <p>
              Scan an exhibit’s QR code or enter its code
              to instantly unlock its story.
            </p>

            <Link to="/scan">
              Start scanning
              <ArrowUpRight size={15} />
            </Link>

          </div>

          {/* Feature 2: Audio Guides */}

          <div className="feature">

            <span className="feature-icon">
              <Headphones size={25} />
            </span>

            <span className="feature-number">
              02 / LISTEN
            </span>

            <h3>Let stories speak</h3>

            <p>
              Immersive audio narration adds a new dimension
              to every artwork and artifact.
            </p>

            <Link to="/explore">
              Explore audio guides
              <ArrowUpRight size={15} />
            </Link>

          </div>

          {/* Feature 3: Tour Builder */}

          <div className="feature">

            <span className="feature-icon">
              <Route size={25} />
            </span>

            <span className="feature-number">
              03 / WANDER
            </span>

            <h3>Make it your own</h3>

            <p>
              Build a personal route through the museum,
              at your pace and on your terms.
            </p>

            <Link to="/tours">
              Build your tour
              <ArrowUpRight size={15} />
            </Link>

          </div>

        </div>

      </section>

      {/* ========================================
          FEATURED COLLECTION SECTION
      ======================================== */}

      <section className="collection">

        <div className="shell">

          <div className="section-heading">

            <div>

              <div className="eyebrow">
                <span className="line" />
                HANDPICKED FOR THE CURIOUS
              </div>

              <h2>
                Stories worth <em>exploring.</em>
              </h2>

            </div>

            <Link
              className="view-all"
              to="/explore"
            >
              View all exhibits
              <ArrowUpRight size={17} />
            </Link>

          </div>

          {/* Display featured exhibits */}

          {items.length ? (

            <div className="card-grid">

              {items.slice(0, 3).map((x) => (
                <ExhibitCard
                  key={x._id}
                  item={x}
                />
              ))}

            </div>

          ) : (

            <p className="muted">
              Exhibits will appear here once the API is
              running and sample data is seeded.
            </p>

          )}

        </div>

      </section>

      {/* ========================================
          CALL TO ACTION SECTION
      ======================================== */}

      <section className="cta-section">

        <div className="shell cta-inner">

          <div>

            <div className="eyebrow light">
              <span className="line" />
              YOUR MUSEUM. YOUR WAY.
            </div>

            <h2>
              Get lost in wonder.
              <br />
              <em>Not in the museum.</em>
            </h2>

            <p>
              Choose what fascinates you. Save your
              favorites. Make every visit unforgettable.
            </p>

            <Link
              to="/tours"
              className="btn btn-lime"
            >
              Plan your visit
              <ArrowUpRight size={18} />
            </Link>

          </div>

          {/* Existing animated CTA artwork */}

          <div className="cta-art">
            <span className="cta-ring ring-one" />
            <span className="cta-ring ring-two" />
            <span className="cta-ring ring-three" />
            <span className="cta-star">✳</span>
          </div>

        </div>

      </section>
      <HomeSections />
    </>
  );
}
