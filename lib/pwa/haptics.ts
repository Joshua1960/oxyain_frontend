export type HapticKind = "light" | "medium" | "success";

export function triggerHaptic(kind: HapticKind = "light"): void {
  if (typeof window === "undefined") return;
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
  if (typeof navigator === "undefined" || typeof navigator.vibrate !== "function") {
    return;
  }
  try {
    if (kind === "success") {
      navigator.vibrate([12, 36, 18]);
    } else if (kind === "medium") {
      navigator.vibrate(14);
    } else {
      navigator.vibrate(8);
    }
  } catch {
    // Ignore unsupported vibration errors
  }
}
