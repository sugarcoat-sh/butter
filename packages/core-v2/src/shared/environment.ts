/**
 * Whether animation should resolve immediately.
 *
 * True outside a browser, when `requestAnimationFrame` is unavailable, or when
 * the user prefers reduced motion.
 */
export function prefersReducedMotion(): boolean {
  return (
    typeof window === "undefined" ||
    !window.requestAnimationFrame ||
    Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches)
  );
}
