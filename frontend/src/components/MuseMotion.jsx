import React, { useEffect } from "react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
} from "framer-motion";
import { useLocation } from "react-router-dom";

// Page entrance animation
export function PageMotion({ children }) {
  const location = useLocation();
  const reducedMotion = useReducedMotion();

  return (
    <motion.div
      key={location.pathname}
      initial={reducedMotion ? false : {
        opacity: 0,
        y: 18,
      }}
      animate={{
        opacity: 1,
        y: 0,
      }}
      transition={{
        duration: reducedMotion ? 0 : 0.4,
        ease: [0.22, 1, 0.36, 1],
      }}
      className="muse-page"
    >
      {children}
    </motion.div>
  );
}

// Reusable scroll reveal
export function Reveal({
  children,
  delay = 0,
  className = "",
}) {
  const reducedMotion = useReducedMotion();

  return (
    <motion.div
      className={className}
      initial={reducedMotion ? false : {
        opacity: 0,
        y: 30,
      }}
      whileInView={{
        opacity: 1,
        y: 0,
      }}
      viewport={{
        once: true,
        amount: 0.15,
      }}
      transition={{
        duration: reducedMotion ? 0 : 0.6,
        delay: reducedMotion ? 0 : delay,
        ease: [0.22, 1, 0.36, 1],
      }}
    >
      {children}
    </motion.div>
  );
}

// Automatically animate existing page elements
export function MotionObserver() {
  const location = useLocation();

  useEffect(() => {
    if (
      window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches
    ) return;

    const selector = [
      ".feature",
      ".exhibit-card",
      ".intro-top",
      ".section-heading",
      ".page-head",
      ".highlight-list > div",
      ".aside-box",
      ".tour-side",
      ".mp-panel",
      ".mp-resource-card",
    ].join(",");

    const seen = new WeakSet();

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("muse-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08 }
    );

    function observeElements() {
      document.querySelectorAll(selector)
        .forEach((element, index) => {
          if (seen.has(element)) return;

          seen.add(element);

          element.style.setProperty(
            "--reveal-delay",
            `${(index % 4) * 70}ms`
          );

          element.classList.add("muse-reveal");
          observer.observe(element);
        });
    }

    observeElements();

    const mutationObserver = new MutationObserver(
      observeElements
    );

    mutationObserver.observe(
      document.getElementById("root"),
      {
        childList: true,
        subtree: true,
      }
    );

    return () => {
      observer.disconnect();
      mutationObserver.disconnect();

      document.querySelectorAll(".muse-reveal")
        .forEach((element) => {
          element.classList.remove(
            "muse-reveal",
            "muse-visible"
          );
        });
    };
  }, [location.pathname]);

  return null;
}

// Scroll progress and ambient background
export function MuseAmbient() {
  const { scrollYProgress } = useScroll();
  const reducedMotion = useReducedMotion();

  const scaleX = useSpring(scrollYProgress, {
    stiffness: 150,
    damping: 30,
    restDelta: 0.001,
  });

  return (
    <>
      <motion.div
        className="muse-scroll-progress"
        style={{
          scaleX: reducedMotion
            ? scrollYProgress
            : scaleX,
        }}
        aria-hidden="true"
      />

      <div
        className="muse-ambient"
        aria-hidden="true"
      >
        <span className="muse-orb muse-orb-one" />
        <span className="muse-orb muse-orb-two" />
        <span className="muse-orb muse-orb-three" />
      </div>
    </>
  );
}