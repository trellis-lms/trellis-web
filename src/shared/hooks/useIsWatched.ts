import { useEffect, useState, type RefObject } from "react";

/**
 * True while the element is on screen and the tab is in front, so nothing moves unseen. `minRatio` is
 * how much of it has to be showing, `rootMargin` how far outside the screen still counts.
 */
export function useIsWatched(ref: RefObject<Element | null>, minRatio = 0, rootMargin = "0px") {
  const [isOnScreen, setIsOnScreen] = useState(false);
  const [isTabVisible, setIsTabVisible] = useState(true);
  useEffect(() => {
    const node = ref.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      ([entry]) =>
        setIsOnScreen(Boolean(entry?.isIntersecting) && (entry?.intersectionRatio ?? 0) >= minRatio),
      { threshold: minRatio, rootMargin },
    );
    observer.observe(node);
    const onVisibility = () => setIsTabVisible(document.visibilityState === "visible");
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [ref, minRatio, rootMargin]);
  return isOnScreen && isTabVisible;
}
