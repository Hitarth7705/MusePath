
import React from "react";
import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  useReducedMotion,
} from "framer-motion";

import {
  Landmark,
  Headphones,
  ScanLine,
  Sparkles,
} from "lucide-react";

import "./HeroArtifact.css";

const cards = [
  {
    icon: Landmark,
    title: "Digital Exhibits",
    subtitle: "Explore history",
    className: "artifact-card-one",
  },
  {
    icon: Headphones,
    title: "Audio Guides",
    subtitle: "Listen & discover",
    className: "artifact-card-two",
  },
  {
    icon: ScanLine,
    title: "Smart Scan",
    subtitle: "Unlock stories",
    className: "artifact-card-three",
  },
];

export default function HeroArtifact() {
  const reducedMotion = useReducedMotion();

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const springX = useSpring(mouseX, {
    stiffness: 100,
    damping: 20,
  });

  const springY = useSpring(mouseY, {
    stiffness: 100,
    damping: 20,
  });

  const rotateX = useTransform(
    springY,
    [-0.5, 0.5],
    [12, -12]
  );

  const rotateY = useTransform(
    springX,
    [-0.5, 0.5],
    [-12, 12]
  );

  function handleMouseMove(event) {
    if (reducedMotion) return;

    const rect =
      event.currentTarget.getBoundingClientRect();

    mouseX.set(
      (event.clientX - rect.left) / rect.width - 0.5
    );

    mouseY.set(
      (event.clientY - rect.top) / rect.height - 0.5
    );
  }

  function handleMouseLeave() {
    mouseX.set(0);
    mouseY.set(0);
  }

  return (
    <motion.div
      className="hero-artifact"
      initial={{ opacity: 0, scale: 0.85 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 1.2 }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      aria-hidden="true"
    >
      <motion.div
        className="artifact-stage"
        style={{ rotateX, rotateY }}
      >
        {/* Ambient glow */}

        <div className="artifact-glow" />

        {/* Rotating orbital rings */}

        <div className="artifact-orbit orbit-one">
          <span />
        </div>

        <div className="artifact-orbit orbit-two">
          <span />
        </div>

        <div className="artifact-orbit orbit-three">
          <span />
        </div>

        <div className="artifact-orbit orbit-four" />

        {/* Floating particles */}

        {Array.from({ length: 24 }, (_, index) => (
          <span
            key={index}
            className="artifact-particle"
            style={{
              left: `${(index * 37 + 13) % 100}%`,
              top: `${(index * 23 + 17) % 100}%`,
              animationDelay: `${index * -0.35}s`,
              animationDuration: `${3 + index % 5}s`,
            }}
          />
        ))}

        {/* Central floating crystal */}

        <motion.div
          className="artifact-crystal"
          animate={
            reducedMotion
              ? { y: 0 }
              : {
                  y: [0, -22, 0],
                  rotate: [-3, 3, -3],
                }
          }
          transition={{
            duration: 6,
            repeat: reducedMotion ? 0 : Infinity,
            ease: "easeInOut",
          }}
        >
          <svg
            viewBox="0 0 200 240"
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              <linearGradient
                id="crystalGradient"
                x1="0%"
                y1="0%"
                x2="100%"
                y2="100%"
              >
                <stop
                  offset="0%"
                  stopColor="#ede9fe"
                />

                <stop
                  offset="45%"
                  stopColor="#a78bfa"
                />

                <stop
                  offset="100%"
                  stopColor="#4c1d95"
                />
              </linearGradient>
            </defs>

            <polygon
              points="100,5 180,75 165,175 100,235 35,175 20,75"
              fill="url(#crystalGradient)"
              stroke="#ddd6fe"
              strokeWidth="1.5"
            />

            <polygon
              points="100,5 100,120 20,75"
              fill="#ddd6fe"
            />

            <polygon
              points="100,5 180,75 100,120"
              fill="#a78bfa"
            />

            <polygon
              points="20,75 100,120 35,175"
              fill="#c4b5fd"
            />

            <polygon
              points="180,75 100,120 165,175"
              fill="#7c3aed"
            />

            <polygon
              points="35,175 100,120 100,235"
              fill="#8b5cf6"
            />

            <polygon
              points="165,175 100,120 100,235"
              fill="#4c1d95"
            />

            <path
              d="M100 5V235 M20 75L165 175 M180 75L35 175"
              stroke="#ffffff"
              strokeWidth="1"
              opacity="0.35"
              fill="none"
            />
          </svg>
        </motion.div>

        {/* Crystal platform */}

        <div className="artifact-platform" />

        {/* Floating feature cards */}

        {cards.map((card, index) => {
          const Icon = card.icon;

          return (
            <motion.div
              key={card.title}
              className={
                `artifact-glass-card ${card.className}`
              }
              animate={
                reducedMotion
                  ? { y: 0 }
                  : { y: [0, -12, 0] }
              }
              transition={{
                duration: 4 + index,
                repeat: reducedMotion ? 0 : Infinity,
                delay: index * 0.5,
                ease: "easeInOut",
              }}
            >
              <div className="artifact-card-icon">
                <Icon size={23} />
              </div>

              <div>
                <strong>{card.title}</strong>
                <small>{card.subtitle}</small>
              </div>
            </motion.div>
          );
        })}

        {/* Bottom caption */}

        <div className="artifact-caption">
          <Sparkles size={14} />
          <span>THE ART OF DISCOVERY</span>
        </div>

      </motion.div>
    </motion.div>
  );
}
