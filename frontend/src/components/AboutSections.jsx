import React, { useState } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";

import {
  Target,
  Eye,
  Heart,
  Landmark,
  BookOpen,
  Globe,
  ShieldCheck,
  GraduationCap,
  Lightbulb,
  Users,
  Smartphone,
  Headphones,
  QrCode,
  Accessibility,
  ArrowUpRight,
  Sparkles,
  Clock,
  Compass,
  Palette,
  Fingerprint,
} from "lucide-react";

import "./AboutSections.css";

// ========================================
// Mission, Vision and Values
// ========================================

const values = [
  {
    title: "Our Mission",
    label: "PURPOSE",
    icon: Target,
    description:
      "To make history, art, science and cultural heritage accessible through meaningful digital museum experiences.",
    points: [
      "Encourage curiosity and discovery",
      "Simplify access to museum information",
      "Promote independent learning",
    ],
  },
  {
    title: "Our Vision",
    label: "THE FUTURE",
    icon: Eye,
    description:
      "To create a connected museum experience where technology and cultural heritage work together to inspire every generation.",
    points: [
      "Connect visitors with cultural heritage",
      "Encourage digital innovation",
      "Make museums more engaging",
    ],
  },
  {
    title: "Our Values",
    label: "WHAT WE BELIEVE",
    icon: Heart,
    description:
      "We believe that knowledge, creativity and cultural understanding should be accessible to everyone.",
    points: [
      "Respect for cultural diversity",
      "Accessibility and inclusion",
      "Responsible use of technology",
    ],
  },
];

// ========================================
// Museum Evolution Timeline
// ========================================

const timeline = [
  {
    year: "Ancient Era",
    title: "Preserving human knowledge",
    description:
      "Ancient civilizations collected manuscripts, sculptures, religious objects and scientific instruments to preserve knowledge and cultural traditions.",
    icon: Landmark,
  },
  {
    year: "15th–16th Century",
    title: "Cabinets of curiosity",
    description:
      "Collectors assembled rare objects, artworks, natural specimens and historical artifacts, encouraging curiosity about the world.",
    icon: Fingerprint,
  },
  {
    year: "18th Century",
    title: "The rise of public museums",
    description:
      "Public museums expanded access to important collections, allowing more people to experience art, history and scientific discoveries.",
    icon: Users,
  },
  {
    year: "20th Century",
    title: "Museums as learning spaces",
    description:
      "Museums increasingly introduced educational programs, guided tours, interactive exhibitions and multimedia presentations.",
    icon: GraduationCap,
  },
  {
    year: "21st Century",
    title: "The digital museum",
    description:
      "Digital archives, mobile applications, virtual exhibitions and interactive technologies transformed the way visitors discover cultural heritage.",
    icon: Smartphone,
  },
  {
    year: "MusePath",
    title: "Your personal museum journey",
    description:
      "MusePath combines exhibit information, QR scanning, audio guides, favorites and personalized tours into one interactive platform.",
    icon: Compass,
  },
];

// ========================================
// Cultural Preservation
// ========================================

const preservation = [
  {
    icon: ShieldCheck,
    title: "Preserving Heritage",
    description:
      "Digital exhibit information helps communicate the historical significance of cultural objects and traditions.",
  },
  {
    icon: BookOpen,
    title: "Sharing Knowledge",
    description:
      "Accessible descriptions and educational resources encourage visitors to understand the stories behind museum exhibits.",
  },
  {
    icon: Globe,
    title: "Celebrating Diversity",
    description:
      "Discover different civilizations, artistic traditions and cultural achievements from around the world.",
  },
  {
    icon: Palette,
    title: "Inspiring Creativity",
    description:
      "Art and historical collections encourage new ideas, imagination and creative expression.",
  },
];

// ========================================
// Educational Initiatives
// ========================================

const education = [
  {
    icon: GraduationCap,
    title: "For Students",
    description:
      "Explore historical events, scientific discoveries and artistic movements beyond traditional classroom learning.",
    benefits: [
      "Independent exploration",
      "Historical understanding",
      "Interactive learning",
    ],
  },
  {
    icon: Users,
    title: "For Families",
    description:
      "Create shared learning experiences through personalized tours and meaningful conversations about museum exhibits.",
    benefits: [
      "Family-friendly exploration",
      "Flexible museum visits",
      "Shared discoveries",
    ],
  },
  {
    icon: Lightbulb,
    title: "For Curious Minds",
    description:
      "Discover fascinating objects, unfamiliar cultures and remarkable inventions at your own pace.",
    benefits: [
      "Lifelong learning",
      "Personalized collections",
      "New perspectives",
    ],
  },
];

// ========================================
// Technology Features
// ========================================

const technologies = [
  {
    icon: QrCode,
    title: "QR Technology",
    description:
      "Access digital exhibit information by scanning a unique QR code or entering an exhibit code manually.",
  },
  {
    icon: Headphones,
    title: "Audio Experiences",
    description:
      "Listen to available audio guides and discover the stories behind exhibits.",
  },
  {
    icon: Heart,
    title: "Personal Collections",
    description:
      "Save meaningful exhibits to your favorites and revisit them whenever you want.",
  },
  {
    icon: Compass,
    title: "Personalized Tours",
    description:
      "Build a museum journey based on your interests and preferred exhibits.",
  },
  {
    icon: Smartphone,
    title: "Responsive Experience",
    description:
      "Explore MusePath across smartphones, tablets and desktop computers.",
  },
  {
    icon: Accessibility,
    title: "Flexible Learning",
    description:
      "Explore written information and available audio content at your own pace.",
  },
];

// ========================================
// Animation Configuration
// ========================================

const reveal = {
  hidden: {
    opacity: 0,
    y: 35,
  },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.6,
    },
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

// ========================================
// Section Heading
// ========================================

function SectionHeading({
  label,
  title,
  description,
}) {
  return (
    <motion.div
      className="mp-about-heading"
      variants={reveal}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true }}
    >
      <span className="mp-about-label">
        <Sparkles size={14} />
        {label}
      </span>

      <h2>{title}</h2>

      <p>{description}</p>
    </motion.div>
  );
}

// ========================================
// Main Component
// ========================================

export default function AboutSections() {
  const [activeTimeline, setActiveTimeline] =
    useState(0);

  const reducedMotion = useReducedMotion();
  const currentTimeline = timeline[activeTimeline];

  const TimelineIcon = currentTimeline.icon;

  return (
    <div className="mp-about-extra">

      {/* Mission, Vision and Values */}

      <section className="shell mp-about-section">

        <SectionHeading
          label="OUR FOUNDATION"
          title="More than a museum guide"
          description="MusePath brings together knowledge, creativity and technology to make cultural exploration more meaningful."
        />

        <motion.div
          className="mp-about-values-grid"
          variants={stagger}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
        >
          {values.map((item) => {
            const Icon = item.icon;

            return (
              <motion.article
                key={item.title}
                className="mp-about-value-card"
                variants={reveal}
                whileHover={{ y: -8 }}
              >
                <div className="mp-about-icon">
                  <Icon size={30} />
                </div>

                <span className="mp-about-card-label">
                  {item.label}
                </span>

                <h3>{item.title}</h3>

                <p>{item.description}</p>

                <ul>
                  {item.points.map((point) => (
                    <li key={point}>
                      <ShieldCheck size={17} />
                      {point}
                    </li>
                  ))}
                </ul>
              </motion.article>
            );
          })}
        </motion.div>

      </section>

      {/* Interactive Museum Timeline */}

      <section className="shell mp-about-section">

        <SectionHeading
          label="A JOURNEY THROUGH TIME"
          title="The evolution of museums"
          description="Discover how museums developed from ancient collections into modern digital learning experiences."
        />

        <motion.div
          className="mp-timeline-container"
          variants={reveal}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
        >

          <div className="mp-timeline-navigation">

            {timeline.map((item, index) => (
              <button
                key={item.year}
                type="button"
                aria-pressed={
                  activeTimeline === index
                }
                className={
                  activeTimeline === index
                    ? "mp-timeline-button active"
                    : "mp-timeline-button"
                }
                onClick={() =>
                  setActiveTimeline(index)
                }
              >
                <span className="mp-timeline-dot" />

                <span>{item.year}</span>

              </button>
            ))}

          </div>

          <AnimatePresence mode="wait">

            <motion.div
              key={activeTimeline}
              className="mp-timeline-content"
              aria-live="polite"
              initial={{
                opacity: 0,
                x: 25,
              }}
              animate={{
                opacity: 1,
                x: 0,
              }}
              exit={{
                opacity: 0,
                x: -25,
              }}
              transition={{
                duration: 0.3,
              }}
            >

              <motion.div
                className="mp-timeline-icon"
                initial={{ scale: 0.7 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring" }}
              >
                <TimelineIcon
                  size={75}
                  strokeWidth={1.3}
                />
              </motion.div>

              <div>

                <span className="mp-timeline-year">
                  <Clock size={15} />

                  {currentTimeline.year}
                </span>

                <h3>{currentTimeline.title}</h3>

                <p>{currentTimeline.description}</p>

              </div>

            </motion.div>

          </AnimatePresence>

          <div className="mp-timeline-progress">

            <motion.div
              animate={{
                width: `${
                  ((activeTimeline + 1) /
                    timeline.length) *
                  100
                }%`,
              }}
              transition={{ duration: 0.4 }}
            />

          </div>

        </motion.div>

      </section>

      {/* Cultural Preservation */}

      <section className="shell mp-about-section">

        <SectionHeading
          label="CULTURAL HERITAGE"
          title="Preserving the past. Inspiring the future."
          description="Museums connect generations by preserving stories, traditions and achievements that define humanity."
        />

        <motion.div
          className="mp-preservation-grid"
          variants={stagger}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
        >

          {preservation.map((item) => {
            const Icon = item.icon;

            return (
              <motion.div
                className="mp-preservation-card"
                key={item.title}
                variants={reveal}
                whileHover={{ y: -6 }}
              >

                <div className="mp-about-icon">
                  <Icon size={27} />
                </div>

                <h3>{item.title}</h3>

                <p>{item.description}</p>

              </motion.div>
            );
          })}

        </motion.div>

      </section>

      {/* Educational Initiatives */}

      <section className="shell mp-about-section">

        <SectionHeading
          label="LEARNING WITHOUT LIMITS"
          title="A museum experience for everyone"
          description="Whether you are a student, a family or a passionate explorer, every visit offers something new to discover."
        />

        <motion.div
          className="mp-education-grid"
          variants={stagger}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
        >

          {education.map((item) => {
            const Icon = item.icon;

            return (
              <motion.article
                className="mp-education-card"
                key={item.title}
                variants={reveal}
                whileHover={{ y: -8 }}
              >

                <div className="mp-education-cover">
                  <Icon
                    size={65}
                    strokeWidth={1.2}
                  />
                </div>

                <div className="mp-education-content">

                  <h3>{item.title}</h3>

                  <p>{item.description}</p>

                  <ul>
                    {item.benefits.map((benefit) => (
                      <li key={benefit}>
                        <Sparkles size={15} />

                        {benefit}
                      </li>
                    ))}
                  </ul>

                </div>

              </motion.article>
            );
          })}

        </motion.div>

      </section>

      {/* Technology Section */}

      <section className="shell mp-about-section">

        <SectionHeading
          label="DIGITAL INNOVATION"
          title="Where technology meets heritage"
          description="Discover the interactive tools that make MusePath a modern digital museum companion."
        />

        <motion.div
          className="mp-technology-grid"
          variants={stagger}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
        >

          {technologies.map((item) => {
            const Icon = item.icon;

            return (
              <motion.div
                className="mp-technology-card"
                key={item.title}
                variants={reveal}
                whileHover={{ y: -5 }}
              >

                <div className="mp-about-icon">
                  <Icon size={25} />
                </div>

                <div>

                  <h3>{item.title}</h3>

                  <p>{item.description}</p>

                </div>

              </motion.div>
            );
          })}

        </motion.div>

      </section>

      {/* Visitor Experience */}

      <section className="shell mp-about-section">

        <motion.div
          className="mp-about-experience"
          variants={reveal}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
        >

          <div>

            <span className="mp-experience-label">
              DESIGNED FOR DISCOVERY
            </span>

            <h2>
              Your curiosity.
              <br />
              Your pace.
              <br />
              Your journey.
            </h2>

            <p>
              Every visitor experiences a museum
              differently. MusePath gives you the
              freedom to discover exhibits, listen
              to stories and create a journey that
              reflects your interests.
            </p>

            <Link
              to="/"
              className="mp-about-button"
            >
              Start exploring
              <ArrowUpRight size={19} />
            </Link>

          </div>

          <motion.div
            className="mp-extra-orbit"
            aria-hidden="true"
          >

            <motion.div
              className="mp-orbit-ring ring-one"
              animate={{ rotate: reducedMotion ? 0 : 360 }}
              transition={{
                duration: 20,
                repeat: reducedMotion ? 0 : Infinity,
                ease: "linear",
              }}
            />

            <motion.div
              className="mp-orbit-ring ring-two"
              animate={{ rotate: reducedMotion ? 0 : -360 }}
              transition={{
                duration: 15,
                repeat: reducedMotion ? 0 : Infinity,
                ease: "linear",
              }}
            />

            <motion.div
              className="mp-orbit-center"
              animate={{
                y: reducedMotion ? 0 : [0, -10, 0],
              }}
              transition={{
                duration: 4,
                repeat: reducedMotion ? 0 : Infinity,
                ease: "easeInOut",
              }}
            >
              <Compass
                size={100}
                strokeWidth={1}
              />
            </motion.div>

          </motion.div>

        </motion.div>

      </section>

      <section className="shell mp-about-section">
        <SectionHeading label="BEHIND MUSEPATH" title="Meet the Creator" description="The developer behind the digital museum experience." />
        <motion.article className="mp-creator" variants={reveal} initial={reducedMotion ? false : "hidden"} whileInView="visible" viewport={{ once: true }}>
          <div className="mp-creator-monogram" aria-hidden="true">HP</div>
          <div>
            <span className="mp-about-card-label">DESIGN & DEVELOPMENT</span>
            <h3>Hitarth Purani</h3>
            <p>Creator of MusePath, an interactive museum guide connecting cultural heritage with modern web technology.</p>
            <div className="mp-creator-links">
              <a href="https://www.linkedin.com/in/hitarth-purani/" target="_blank" rel="noopener noreferrer">LinkedIn <ArrowUpRight size={16} /></a>
              <a href="https://github.com/Hitarth7705" target="_blank" rel="noopener noreferrer">GitHub <ArrowUpRight size={16} /></a>
            </div>
          </div>
        </motion.article>
      </section>
    </div>
  );
}