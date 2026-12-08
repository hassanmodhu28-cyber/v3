/**
 * Best-effort vibration. iOS Safari does not expose the Vibration API for web
 * content, so the UI always pairs this with an equally strong visual cue;
 * Android devices get both.
 */
export function safeVibrate(pattern: number | number[]): void {
  if (typeof navigator === 'undefined') return;
  try {
    navigator.vibrate?.(pattern);
  } catch {
    // Permission or support issue — the visual cue covers it.
  }
}
