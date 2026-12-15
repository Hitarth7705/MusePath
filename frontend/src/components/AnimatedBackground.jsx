import React, { memo } from "react";
import "./AnimatedBackground.css";

function AnimatedBackground() {

  return (
    <div className="mp-animated-background" aria-hidden="true">
      {["one", "two", "three", "four"].map((name) => (
        <div key={name} className={`mp-bg-blob mp-blob-${name}`} />
      ))}
      <div className="mp-bg-grid" />
      <div className="mp-bg-dots" />
      {["one", "two", "three"].map((name) => (
        <div key={name} className={`mp-bg-orbit mp-orbit-${name}`}>
          {name !== "three" && <span />}
        </div>
      ))}
      {["one", "two", "three", "four"].map((name) => (
        <div key={name} className={`mp-bg-shape mp-shape-${name}`} />
      ))}
      <svg className="mp-bg-arch" viewBox="0 0 180 300" fill="none" stroke="currentColor" strokeWidth="1" focusable="false">
        <path d="M10 290V95a80 80 0 0 1 160 0v195M22 290V95a68 68 0 0 1 136 0v195M36 290V95a54 54 0 0 1 108 0v195M0 290H180" />
      </svg>
      <svg className="mp-bg-crystal" viewBox="0 0 200 240" focusable="false">
        <polygon points="100,5 180,75 165,175 100,235 35,175 20,75" fill="#B89B5E" fillOpacity="0.12" stroke="#B89B5E" strokeWidth="1" />
        <polygon points="100,5 100,120 20,75" fill="#D9C59A" fillOpacity="0.3" />
        <polygon points="180,75 100,120 165,175" fill="#B89B5E" fillOpacity="0.2" />
        <polygon points="35,175 100,120 100,235" fill="#D9C59A" fillOpacity="0.25" />
        <path d="M100 5V235 M20 75L165 175 M180 75L35 175" stroke="#B89B5E" strokeWidth="1" fill="none" />
      </svg>
      <svg className="mp-bg-waves" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" focusable="false">
        {Array.from({ length: 12 }, (_, index) => (
          <path key={index} d={`M -100 ${420 + index * 24} C 350 ${100 + index * 24}, 950 ${850 + index * 24}, 1540 ${250 + index * 24}`} fill="none" stroke="currentColor" strokeWidth="1" />
        ))}
      </svg>
      {Array.from({ length: 24 }, (_, index) => (
        <span key={index} className="mp-bg-particle" style={{
          left: `${(index * 37 + 7) % 100}%`,
          top: `${(index * 23 + 11) % 100}%`,
          width: `${3 + (index % 5)}px`,
          height: `${3 + (index % 5)}px`,
          animationDelay: `${index * -0.7}s`,
          animationDuration: `${8 + (index % 7)}s`,
        }} />
      ))}
    </div>
  );
}
export default memo(AnimatedBackground);
