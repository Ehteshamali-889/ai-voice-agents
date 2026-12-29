/**
 * Tells speech apart from steady background noise (fan, hum, hiss).
 *
 * The noise floor is the quietest level heard in the last few seconds. Speech has short
 * gaps between syllables and words, so its floor stays low. Constant noise has no gaps,
 * so it becomes the floor and is ignored.
 */
const WINDOW_MS = 3000;
const MARGIN = 0.1; // how far above the floor speech must be (levels are 0..1)
const MINIMUM = 0.15; // never treat near silence as speech
const ATTACK_MS = 60; // ignore clicks shorter than this
const HOLD_MS = 350; // keep open across the gaps inside a sentence

export function createVoiceGate() {
  let history: { at: number; level: number }[] = [];
  let loudSince: number | null = null;
  let openUntil = 0;

  return (level: number, now: number): boolean => {
    history.push({ at: now, level });
    history = history.filter((sample) => now - sample.at <= WINDOW_MS);
    const floor = history.reduce((low, sample) => Math.min(low, sample.level), 1);

    if (level > Math.max(MINIMUM, floor + MARGIN)) {
      loudSince ??= now;
      if (now - loudSince >= ATTACK_MS) openUntil = now + HOLD_MS;
    } else {
      loudSince = null;
    }
    return now < openUntil;
  };
}
