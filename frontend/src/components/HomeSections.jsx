import React, { useState } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";

import {
  Landmark,
  Palette,
  Globe,
  Telescope,
  Cpu,
  Gem,
  QrCode,
  Headphones,
  Heart,
  Route,
  ArrowUpRight,
  Clock,
  ChevronDown,
  BookOpen,
  Sparkles,
} from "lucide-react";

import { useApp } from "../context/AppContext";
import "./HomeSections.css";

const collections = [
  {
    title: "Ancient History",
    description:
      "Discover lost civilizations, ancient kingdoms and remarkable archaeological treasures.",
    icon: Landmark,
    color: "#806332",
  },
  {
    title: "Modern Art",
    description:
      "Experience creative expression through abstract paintings, sculptures and contemporary art.",
    icon: Palette,
    color: "#34465a",
  },
  {
    title: "Indian Heritage",
    description:
      "Explore India's rich traditions, architecture, craftsmanship and cultural history.",
    icon: Gem,
    color: "#946b55",
  },
  {
    title: "World Culture",
    description:
      "Discover traditions, stories and artistic achievements from around the world.",
    icon: Globe,
    color: "#526b80",
  },
  {
    title: "Science & Technology",
    description:
      "Follow the inventions and discoveries that transformed human civilization.",
    icon: Cpu,
    color: "#56716b",
  },
  {
    title: "Astronomy",
    description:
      "Journey beyond Earth and discover humanity's fascination with the universe.",
    icon: Telescope,
    color: "#716b58",
  },
];

const features = [
  {
    number: "01",
    title: "Scan an exhibit",
    description:
      "Scan an exhibit QR code or enter its unique code to discover its story.",
    icon: QrCode,
    path: "/scan",
  },
  {
    number: "02",
    title: "Listen and learn",
    description:
      "Explore historical information and listen to available audio guides.",
    icon: Headphones,
    path: "/explore",
  },
  {
    number: "03",
    title: "Save your favorites",
    description:
      "Create a personal collection of exhibits that inspire and interest you.",
    icon: Heart,
    path: "/favorites",
  },
  {
    number: "04",
    title: "Build your journey",
    description:
      "Organize your favorite discoveries into your own museum tour.",
    icon: Route,
    path: "/tours",
  },
];

const tours = [
  {
    title: "Journey Through History",
    category: "HISTORY",
    duration: "45–60 min",
    description:
      "Travel through ancient civilizations and discover how societies evolved over centuries.",
    icon: Landmark,
  },
  {
    title: "The Art of Expression",
    category: "ART & DESIGN",
    duration: "30–45 min",
    description:
      "Discover different artistic movements, creative techniques and visual storytelling.",
    icon: Palette,
  },
  {
    title: "Discover the Universe",
    category: "SCIENCE",
    duration: "40–50 min",
    description:
      "Explore scientific discoveries, astronomy and remarkable technological innovations.",
    icon: Telescope,
  },
];

const facts = [
  {
    value: "5,000+",
    title: "Years of written history",
    description:
      "Early writing systems emerged more than five thousand years ago.",
  },
  {
    value: "7",
    title: "Continents to discover",
    description:
      "Every continent offers unique stories of culture and natural history.",
  },
  {
    value: "24/7",
    title: "Digital exploration",
    description:
      "Explore MusePath whenever the platform is available online.",
  },
];

const faqs = [
  {
    question: "What is MusePath?",
    answer:
      "MusePath is an interactive digital museum guide that helps visitors discover exhibits, access audio guides, save favorites and create personalized museum tours.",
  },
  {
    question: "Do I need an account?",
    answer:
      "You can view the homepage without an account. You can browse exhibits without an account. Sign in to use QR scanning, favorites and personalized tours.",
  },
  {
    question: "How do I scan an exhibit?",
    answer:
      "Open the Scan Code page, allow camera access and point your camera at the exhibit QR code. You can also enter an exhibit code manually.",
  },
  {
    question: "Can I create my own museum tour?",
    answer:
      "Yes. Explore the collection and add exhibits to your tour builder to create your own museum experience.",
  },
  {
    question: "Why is my camera unavailable?",
    answer:
      "Camera access requires a secure HTTPS connection or localhost, along with permission to use your device camera.",
  },
  {
    question: "Can I use MusePath on my phone?",
    answer:
      "Yes. MusePath is designed for responsive browsing on smartphones, tablets and desktop computers.",
  },
];

const reveal = {
  hidden: {
    opacity: 0,
    y: 35,
  },
  visible: {
    opacity: 1,
    y: 0,
  },
};

const stagger = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.12,
    },
  },
};

function SectionHeading({
  label,
  title,
  description,
}) {
  return (
    <motion.div
      className="mp-section-heading"
      variants={reveal}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true }}
      transition={{ duration: 0.6 }}
    >
      <span className="mp-section-label">
        <Sparkles size={14} />
        {label}
      </span>

      <h2>{title}</h2>

      <p>{description}</p>
    </motion.div>
  );
}

export default function HomeSections() {
  const { user } = useApp();
  const reduced = useReducedMotion();

  const [activeFAQ, setActiveFAQ] = useState(null);

  const protectedLink = (path) =>
    ["/", "/explore", "/about"].includes(path) ? path : (user ? path : "/login");

  return (
    <div className="mp-home-extra">

      {/* Museum Collections */}

      <section className="mp-extra-section shell">

        <SectionHeading
          label="THE COLLECTION"
          title="A world of discoveries awaits"
          description="Explore the stories, cultures and discoveries that have shaped our world."
        />

        <motion.div
          className="mp-collection-grid"
          variants={stagger}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
        >
          {collections.map((item) => {
            const Icon = item.icon;

            return (
              <motion.div
                key={item.title}
                className="mp-collection-card"
                variants={reveal}
                whileHover={{ y: -8 }}
                style={{
                  "--collection-color": item.color,
                }}
              >
                <div className="mp-collection-icon">
                  <Icon size={30} />
                </div>

                <h3>{item.title}</h3>

                <p>{item.description}</p>

                <Link
                  to={protectedLink("/explore")}
                  className="mp-text-link"
                >
                  Discover collection
                  <ArrowUpRight size={17} />
                </Link>
              </motion.div>
            );
          })}
        </motion.div>
      </section>

      {/* Museum Experience */}

      <section className="mp-extra-section shell">

        <motion.div
          className="mp-experience-banner"
          initial={{ opacity: 0, scale: 0.96 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7 }}
        >
          <div className="mp-experience-content">

            <span className="mp-banner-label">
              <BookOpen size={17} />
              BEYOND THE EXHIBIT
            </span>

            <h2>
              Every artifact has a story.
              <br />
              Every visitor has a journey.
            </h2>

            <p>
              Museums are more than collections of objects.
              They preserve human creativity, knowledge,
              traditions and discoveries. MusePath brings
              these stories closer through interactive
              digital experiences.
            </p>

            <Link
              to={protectedLink("/about")}
              className="mp-banner-button"
            >
              Discover our story
              <ArrowUpRight size={18} />
            </Link>

          </div>

          <motion.div
            className="mp-experience-decoration"
            animate={{ y: reduced ? 0 : [0, -15, 0] }}
            transition={{
              duration: 5,
              repeat: reduced ? 0 : Infinity,
              ease: "easeInOut",
            }}
            aria-hidden="true"
          >
            <Landmark size={150} strokeWidth={0.8} />
          </motion.div>

        </motion.div>
      </section>

      {/* How It Works */}

      <section className="mp-extra-section shell">

        <SectionHeading
          label="YOUR DIGITAL GUIDE"
          title="Explore at your own pace"
          description="Four simple steps to make your museum experience more meaningful."
        />

        <motion.div
          className="mp-feature-grid"
          variants={stagger}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
        >
          {features.map((feature) => {
            const Icon = feature.icon;

            return (
              <motion.div
                key={feature.number}
                className="mp-feature-card"
                variants={reveal}
                whileHover={{ y: -7 }}
              >
                <span className="mp-step-number">
                  {feature.number}
                </span>

                <div className="mp-feature-icon">
                  <Icon size={28} />
                </div>

                <h3>{feature.title}</h3>

                <p>{feature.description}</p>

                <Link
                  to={protectedLink(feature.path)}
                  className="mp-text-link"
                >
                  Get started
                  <ArrowUpRight size={16} />
                </Link>
              </motion.div>
            );
          })}
        </motion.div>
      </section>

      {/* Recommended Tours */}

      <section className="mp-extra-section shell">

        <SectionHeading
          label="CURATED EXPERIENCES"
          title="Find your next adventure"
          description="Suggested themes for creating your own personalized museum journey."
        />

        <motion.div
          className="mp-recommended-grid"
          variants={stagger}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
        >
          {tours.map((tour) => {
            const Icon = tour.icon;

            return (
              <motion.article
                key={tour.title}
                className="mp-recommended-card"
                variants={reveal}
                whileHover={{ y: -7 }}
              >
                <div className="mp-tour-cover">
                  <Icon size={70} strokeWidth={1.1} />
                </div>

                <div className="mp-tour-content">

                  <span className="mp-tour-category">
                    {tour.category}
                  </span>

                  <h3>{tour.title}</h3>

                  <p>{tour.description}</p>

                  <div className="mp-tour-meta">
                    <Clock size={16} />
                    {tour.duration} suggested
                  </div>

                  <Link
                    to={protectedLink("/tours")}
                    className="mp-text-link"
                  >
                    Build your tour
                    <ArrowUpRight size={17} />
                  </Link>

                </div>
              </motion.article>
            );
          })}
        </motion.div>
      </section>

      {/* Museum Facts */}

      <section className="mp-extra-section shell">

        <SectionHeading
          label="DID YOU KNOW?"
          title="Knowledge without boundaries"
          description="Discover fascinating facts about history, culture and digital exploration."
        />

        <motion.div
          className="mp-facts-grid"
          variants={stagger}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
        >
          {facts.map((fact) => (
            <motion.div
              className="mp-fact-card"
              key={fact.title}
              variants={reveal}
            >
              <motion.strong
                initial={{ scale: 0.8 }}
                whileInView={{ scale: 1 }}
                viewport={{ once: true }}
                transition={{ type: "spring" }}
              >
                {fact.value}
              </motion.strong>

              <h3>{fact.title}</h3>

              <p>{fact.description}</p>
            </motion.div>
          ))}
        </motion.div>
      </section>

      {/* Frequently Asked Questions */}

      <section className="mp-extra-section shell">

        <SectionHeading
          label="NEED HELP?"
          title="Frequently asked questions"
          description="Everything you need to know before beginning your museum journey."
        />

        <div className="mp-faq-list">

          {faqs.map((faq, index) => (
            <motion.div
              className={
                activeFAQ === index
                  ? "mp-faq-item active"
                  : "mp-faq-item"
              }
              key={faq.question}
              initial={{ opacity: 0, y: 15 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
            >
              <button
                type="button"
                aria-expanded={activeFAQ === index}
                aria-controls={`mp-faq-${index}`}
                onClick={() =>
                  setActiveFAQ(
                    activeFAQ === index ? null : index
                  )
                }
              >
                {faq.question}

                <motion.span
                  animate={{
                    rotate:
                      activeFAQ === index ? 180 : 0,
                  }}
                >
                  <ChevronDown size={20} />
                </motion.span>
              </button>

              <AnimatePresence initial={false}>
                {activeFAQ === index && (
                  <motion.div
                    id={`mp-faq-${index}`}
                    className="mp-faq-answer"
                    initial={{ height: 0, opacity: 0 }}
                    animate={{
                      height: "auto",
                      opacity: 1,
                    }}
                    exit={{ height: 0, opacity: 0 }}
                  >
                    <p>{faq.answer}</p>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          ))}

        </div>
      </section>

      {/* Final Call To Action */}

      <section className="mp-extra-section shell">

        <motion.div
          className="mp-final-cta"
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
        >
          <Sparkles size={35} />

          <h2>History is waiting for you.</h2>

          <p>
            Discover something extraordinary.
            Begin your MusePath journey today.
          </p>

          <Link
            to={user ? "/explore" : "/register"}
            className="mp-banner-button"
          >
            {user ? "Explore exhibits" : "Create your account"}
            <ArrowUpRight size={18} />
          </Link>
        </motion.div>

      </section>

    </div>
  );
}