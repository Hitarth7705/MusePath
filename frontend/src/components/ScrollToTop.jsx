
import { useLayoutEffect } from "react";

import {
  useLocation,
  useNavigationType,
} from "react-router-dom";

export default function ScrollToTop() {
  const { pathname, hash } = useLocation();

  const navigationType = useNavigationType();

  useLayoutEffect(() => {

    // Preserve browser back/forward behavior.
    if (navigationType === "POP") {
      return;
    }

    // Do not interfere with anchor links.
    if (hash) {
      return;
    }

    window.scrollTo({
      top: 0,
      left: 0,
      behavior: "instant",
    });

  }, [pathname, hash, navigationType]);

  return null;
}
