
import React from "react";
import { Compass } from "lucide-react";

import "./PageLoader.css";

export default function PageLoader({
  message = "Discovering your next experience...",
}) {
  return (
    <div
      className="mp-page-loader"
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <div
        className="mp-loader-symbol"
        aria-hidden="true"
      >
        <div className="mp-loader-ring" />

        <div className="mp-loader-inner-ring" />

        <Compass
          size={38}
          strokeWidth={1.6}
        />
      </div>

      <h2>
        muse<span>path.</span>
      </h2>

      <p>{message}</p>

      <div
        className="mp-loader-track"
        aria-hidden="true"
      >
        <div className="mp-loader-progress" />
      </div>
    </div>
  );
}
