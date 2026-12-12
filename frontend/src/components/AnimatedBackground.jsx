
import React, { memo } from "react";
import { useLocation } from "react-router-dom";
import "./AnimatedBackground.css";

function AnimatedBackground() {
    const { pathname } = useLocation();

  // Preserve the homepage and admin panel.
  if (
    pathname === "/") {
    return null;
  }

  return (
    <div
      className="mp-animated-background"
      aria-hidden="true"
    >
      {/* Ambient gradient blobs */}

      <div className="mp-bg-blob mp-blob-one" />
      <div className="mp-bg-blob mp-blob-two" />
      <div className="mp-bg-blob mp-blob-three" />
      <div className="mp-bg-blob mp-blob-four" />

      {/* Background textures */}

      <div className="mp-bg-grid" />
      <div className="mp-bg-dots" />

      {/* Rotating orbital rings */}

      <div className="mp-bg-orbit mp-orbit-one">
        <span />
      </div>

      <div className="mp-bg-orbit mp-orbit-two">
        <span />
      </div>

      <div className="mp-bg-orbit mp-orbit-three" />

      {/* Floating geometric shapes */}

      <div className="mp-bg-shape mp-shape-one" />
      <div className="mp-bg-shape mp-shape-two" />
      <div className="mp-bg-shape mp-shape-three" />
      <div className="mp-bg-shape mp-shape-four" />

      {/* Floating transparent crystal */}

      <svg
        className="mp-bg-crystal"
        viewBox="0 0 200 240"
      >
        <polygon
          points="100,5 180,75 165,175 100,235 35,175 20,75"
          fill="#a78bfa"
          fillOpacity="0.12"
          stroke="#8b5cf6"
          strokeWidth="1"
        />

        <polygon
          points="100,5 100,120 20,75"
          fill="#c4b5fd"
          fillOpacity="0.3"
        />

        <polygon
          points="180,75 100,120 165,175"
          fill="#8b5cf6"
          fillOpacity="0.2"
        />

        <polygon
          points="35,175 100,120 100,235"
          fill="#a78bfa"
          fillOpacity="0.25"
        />

        <path
          d="M100 5V235 M20 75L165 175 M180 75L35 175"
          stroke="#8b5cf6"
          strokeWidth="1"
          fill="none"
        />
      </svg>

      {/* Animated wave patterns */}

      <svg
        className="mp-bg-waves"
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
      >
        {Array.from({ length: 12 }, (_, index) => (
          <path
            key={index}
            d={`
              M -100 ${420 + index * 24}
              C 350 ${100 + index * 24},
                950 ${850 + index * 24},
                1540 ${250 + index * 24}
            `}
            fill="none"
            stroke="currentColor"
            strokeWidth="1"
          />
        ))}
      </svg>

      {/* Floating particles */}

      {Array.from({ length: 24 }, (_, index) => (
        <span
          key={index}
          className="mp-bg-particle"
          style={{
            left: `${(index * 37 + 7) % 100}%`,
            top: `${(index * 23 + 11) % 100}%`,
            width: `${3 + (index % 5)}px`,
            height: `${3 + (index % 5)}px`,
            animationDelay: `${index * -0.7}s`,
            animationDuration: `${8 + (index % 7)}s`,
          }}
        />
      ))}
    </div>
  );
}
export default memo(AnimatedBackground);