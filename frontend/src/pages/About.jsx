import React from "react";
import {
  motion,
  useScroll,
  useSpring,
  useReducedMotion,
} from "framer-motion";
import AboutSections from "../components/AboutSections";
import {
  Landmark,
  Compass,
  Headphones,
  QrCode,
  Heart,
  Globe,
  BookOpen,
  ArrowRight,
  Sparkles,
  Target,
  Eye,
} from "lucide-react";

import { Link } from "react-router-dom";
import "./About.css";

const features = [
  {
    icon: QrCode,
    title: "Scan & Discover",
    description:
      "Scan exhibit QR codes and instantly discover the stories behind historical artifacts.",
  },
  {
    icon: Headphones,
    title: "Immersive Audio",
    description:
      "Listen to engaging audio guides and explore history at your own pace.",
  },
  {
    icon: Compass,
    title: "Personalized Tours",
    description:
      "Create your own museum journey based on your interests.",
  },
  {
    icon: Heart,
    title: "Save Your Favorites",
    description:
      "Build a personal collection of exhibits that inspire you.",
  },
  {
    icon: Globe,
    title: "Digital Accessibility",
    description:
      "Make cultural heritage easier to discover through technology.",
  },
  {
    icon: BookOpen,
    title: "Interactive Learning",
    description:
      "Explore historical information through engaging digital experiences.",
  },
];

const journey = [
  {
    number: "01",
    title: "The Inspiration",
    description:
      "A vision to make traditional museum experiences more engaging and accessible.",
  },
  {
    number: "02",
    title: "Digital Transformation",
    description:
      "Connecting physical exhibits with interactive digital information.",
  },
  {
    number: "03",
    title: "Personalized Exploration",
    description:
      "Giving visitors the freedom to explore museums at their own pace.",
  },
  {
    number: "04",
    title: "The Future",
    description:
      "Building a connected ecosystem for museums, culture and education.",
  },
];

const statistics = [
  { value: "6+", label: "Interactive Features" },
  { value: "24/7", label: "Digital Exploration" },
  { value: "100%", label: "Self-Guided Experience" },
  { value: "∞", label: "Stories to Discover" },
];

function Reveal({ children, className = "", delay = 0 }) {
  const reducedMotion = useReducedMotion();

  return (
    <motion.div
      className={className}
      initial={
        reducedMotion ? false : { opacity: 0, y: 35 }
      }
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.6, delay }}
    >
      {children}
    </motion.div>
  );
}

export default function About() {
  const reducedMotion = useReducedMotion();
  const { scrollYProgress } = useScroll();

  const scaleX = useSpring(scrollYProgress, {
    stiffness: 100,
    damping: 30,
  });

  return (
    <div className="mp-about">
      <motion.div
        className="mp-about-progress"
        style={{ scaleX: reducedMotion ? scrollYProgress : scaleX }}
      />

      {/* HERO SECTION */}

      <section className="mp-about-hero">
        <div className="mp-about-overlay" />

        <div className="mp-about-orbit mp-orbit-one" />
        <div className="mp-about-orbit mp-orbit-two" />

        <motion.div
          className="mp-about-hero-content"
          initial={reducedMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8 }}
        >
          <motion.div
            className="mp-about-tag"
            initial={reducedMotion ? false : { y: -20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
          >
            <Sparkles size={15} />
            REIMAGINING MUSEUM EXPERIENCES
          </motion.div>

          <motion.h1
            initial={reducedMotion ? false : { y: 35, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.2, duration: 0.7 }}
          >
            Where History
            <span> Meets Technology.</span>
          </motion.h1>

          <motion.p
            initial={reducedMotion ? false : { opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
          >
            Discover the past, experience the present,
            and explore the future of cultural heritage
            with MusePath.
          </motion.p>

          <Link to="/" className="mp-about-button">
            Explore the Collection
            <ArrowRight size={19} />
          </Link>
        </motion.div>

        <div className="mp-about-scroll">
          <span />
          SCROLL TO DISCOVER
        </div>
      </section>

      {/* INTRODUCTION */}

      <section className="mp-about-section mp-about-intro">
        <Reveal className="mp-about-image-wrap">
          <img
            src="/images/about-museum.jpg"
            alt="Historical museum gallery"
            loading="lazy"
          />

          <div className="mp-about-image-label">
            <Landmark size={30} />
            <div>
              <strong>Beyond the Museum</strong>
              <small>A journey through time</small>
            </div>
          </div>
        </Reveal>

        <Reveal className="mp-about-intro-text" delay={0.15}>
          <span className="mp-about-eyebrow">
            OUR STORY
          </span>

          <h2>
            Every Artifact Has
            <em> a Story to Tell.</em>
          </h2>

          <p>
            MusePath is an interactive museum guide
            designed to transform the way visitors
            experience museums and cultural heritage.
          </p>

          <p>
            By combining modern technology with historical
            knowledge, MusePath creates a personalized,
            accessible and engaging museum experience.
          </p>

          <p>
            From QR-powered exhibit discovery to immersive
            audio guides, every feature helps visitors
            connect with history in a meaningful way.
          </p>

          <Link to="/" className="mp-about-text-link">
            Start discovering <ArrowRight size={18} />
          </Link>
        </Reveal>
      </section>

      {/* STATISTICS */}

      <section className="mp-about-stats">
        {statistics.map((stat, index) => (
          <Reveal key={stat.label} delay={index * 0.1}>
            <motion.div
              className="mp-about-stat"
              whileHover={reducedMotion ? undefined : { y: -6 }}
            >
              <strong>{stat.value}</strong>
              <span>{stat.label}</span>
            </motion.div>
          </Reveal>
        ))}
      </section>

      {/* MISSION AND VISION */}

      <section className="mp-about-section">
        <Reveal className="mp-about-heading">
          <span className="mp-about-eyebrow">
            WHAT DRIVES US
          </span>

          <h2>Our Mission & Vision</h2>

          <p>
            Connecting people, culture and technology.
          </p>
        </Reveal>

        <div className="mp-about-mission-grid">
          <Reveal>
            <motion.article
              className="mp-about-mission-card"
              whileHover={reducedMotion ? undefined : { y: -8 }}
            >
              <div className="mp-about-icon">
                <Target size={30} />
              </div>

              <h3>Our Mission</h3>

              <p>
                To make museums more interactive,
                accessible and educational through
                innovative digital solutions that
                enrich every visitor's experience.
              </p>
            </motion.article>
          </Reveal>

          <Reveal delay={0.15}>
            <motion.article
              className="mp-about-mission-card"
              whileHover={reducedMotion ? undefined : { y: -8 }}
            >
              <div className="mp-about-icon">
                <Eye size={30} />
              </div>

              <h3>Our Vision</h3>

              <p>
                To create a future where cultural heritage
                is accessible to everyone through
                meaningful and immersive digital
                experiences.
              </p>
            </motion.article>
          </Reveal>
        </div>
      </section>

      {/* FEATURES */}

      <section className="mp-about-section">
        <Reveal className="mp-about-heading">
          <span className="mp-about-eyebrow">
            THE MUSEPATH EXPERIENCE
          </span>

          <h2>More Than a Museum Guide</h2>

          <p>
            Thoughtfully designed features for curious minds.
          </p>
        </Reveal>

        <div className="mp-about-feature-grid">
          {features.map((feature, index) => {
            const Icon = feature.icon;

            return (
              <Reveal
                key={feature.title}
                delay={(index % 3) * 0.1}
              >
                <motion.article
                  className="mp-about-feature"
                  whileHover={reducedMotion ? undefined : { y: -8, scale: 1.02 }}
                  transition={{
                    type: "spring",
                    stiffness: 250,
                    damping: 20,
                  }}
                >
                  <span className="mp-about-feature-number">
                    0{index + 1}
                  </span>

                  <div className="mp-about-icon">
                    <Icon size={27} />
                  </div>

                  <h3>{feature.title}</h3>
                  <p>{feature.description}</p>
                </motion.article>
              </Reveal>
            );
          })}
        </div>
      </section>

      {/* TIMELINE */}

      <section className="mp-about-section">
        <Reveal className="mp-about-heading">
          <span className="mp-about-eyebrow">
            OUR JOURNEY
          </span>

          <h2>From Vision to Experience</h2>
        </Reveal>

        <div className="mp-about-timeline">
          {journey.map((item, index) => (
            <Reveal
              key={item.number}
              className="mp-about-timeline-item"
              delay={index * 0.1}
            >
              <div className="mp-about-timeline-dot">
                {item.number}
              </div>

              <div className="mp-about-timeline-card">
                <h3>{item.title}</h3>
                <p>{item.description}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* CALL TO ACTION */}

      <Reveal className="mp-about-cta">
        <Landmark size={48} />

        <span className="mp-about-eyebrow">
          YOUR JOURNEY STARTS HERE
        </span>

        <h2>History Is Waiting to Be Discovered.</h2>

        <p>
          Step into a world of art, culture, heritage
          and unforgettable stories.
        </p>

        <Link to="/" className="mp-about-button">
          Begin Your Journey
          <ArrowRight size={20} />
        </Link>
      </Reveal>
      <AboutSections />
    </div>
  );
}