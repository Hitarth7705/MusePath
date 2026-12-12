
import React, {
  memo,
  useState,
} from "react";

import { Landmark } from "lucide-react";

import "./ExhibitImage.css";

function ExhibitImage({
  src,
  alt = "Museum exhibit",
  className = "",
  priority = false,
  loading,
  width,
  height,
  srcSet,
  sizes,
  style,
  onError,
  ...props
}) {
  const [failedSource, setFailedSource] =
    useState(null);

  const [loadedSource, setLoadedSource] =
    useState(null);

  const failed =
    !src || failedSource === src;

  const loaded =
    loadedSource === src;

  return (
    <div
      className={`mp-optimized-image ${className}`}
      style={style}
    >
      {failed ? (
        <div
          className="mp-image-fallback"
          role="img"
          aria-label={alt}
        >
          <Landmark
            size={38}
            strokeWidth={1.3}
            aria-hidden="true"
          />

          <span>MusePath Collection</span>
        </div>
      ) : (
        <>
          {!loaded && (
            <div
              className="mp-image-placeholder"
              aria-hidden="true"
            />
          )}

          <img
            {...props}
            key={src}
            src={src}
            alt={alt}
            width={width}
            height={height}
            srcSet={srcSet}
            sizes={sizes}
            loading={
              priority
                ? "eager"
                : loading || "lazy"
            }
            decoding="async"
            fetchpriority={
              priority ? "high" : "auto"
            }
            className={
              loaded
                ? "mp-image-loaded"
                : "mp-image-loading"
            }
            onLoad={(event) => {
              setLoadedSource(src);

              props.onLoad?.(event);
            }}
            onError={(event) => {
              setFailedSource(src);

              onError?.(event);
            }}
          />
        </>
      )}
    </div>
  );
}

export default memo(ExhibitImage);
