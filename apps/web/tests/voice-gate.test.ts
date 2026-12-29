import { describe, expect, it } from "vitest";
import { createVoiceGate } from "@/lib/voice-gate";

/** Feeds one level per 20 ms and returns whether the gate was open at each step. */
function run(levels: number[]) {
  const gate = createVoiceGate();
  return levels.map((level, i) => gate(level, i * 20));
}
const steady = (level: number, count: number) => Array.from({ length: count }, () => level);

describe("voice gate", () => {
  it("ignores steady background noise, however loud", () => {
    expect(run(steady(0.45, 300)).some(Boolean)).toBe(false);
  });

  it("ignores noise that only wobbles a little", () => {
    expect(run(Array.from({ length: 300 }, (_, i) => 0.3 + (i % 5) * 0.01)).some(Boolean)).toBe(false);
  });

  it("opens for speech above the noise and closes shortly after", () => {
    const open = run([...steady(0.3, 100), ...steady(0.6, 25), ...steady(0.3, 50)]);
    expect(open[99]).toBe(false);
    expect(open[115]).toBe(true);
    expect(open.at(-1)).toBe(false);
  });

  it("ignores a single click", () => {
    expect(run([...steady(0.1, 50), 0.9, ...steady(0.1, 50)]).some(Boolean)).toBe(false);
  });
});
