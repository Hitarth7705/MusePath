
import { useEffect } from "react";

export default function PerformanceManager() {
  useEffect(() => {
    const root = document.documentElement;

    function handleVisibilityChange() {
      root.classList.toggle(
        "mp-tab-hidden",
        document.hidden
      );
    }

    handleVisibilityChange();

    document.addEventListener(
      "visibilitychange",
      handleVisibilityChange
    );

    return () => {
      document.removeEventListener(
        "visibilitychange",
        handleVisibilityChange
      );

      root.classList.remove(
        "mp-tab-hidden"
      );
    };
  }, []);

  return null;
}
