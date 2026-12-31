import { describe, expect, test } from "vitest";
import { expandCycle, thumpGain, waveSamples } from "../src/tone";

describe("waveSamples", () => {
  test("a known wave gives 16 steps, minus the average, times 1/8", () => {
    // Average of 0..7 twice is 3.5.
    const wave = [0, 1, 2, 3, 4, 5, 6, 7, 0, 1, 2, 3, 4, 5, 6, 7];
    const samples = waveSamples(wave);
    expect(samples).toHaveLength(16);
    expect(samples[0]).toBeCloseTo(-3.5 / 8);
    expect(samples[7]).toBeCloseTo(3.5 / 8);
    expect(samples[8]).toBeCloseTo(-3.5 / 8);
  });

  test("the scale is 1/8, so a full swing stays within -1 and 1", () => {
    const samples = waveSamples([8, 0, 8, 0, 8, 0, 8, 0, 8, 0, 8, 0, 8, 0, 8, 0]);
    expect(samples[0]).toBeCloseTo(0.5);
    expect(samples[1]).toBeCloseTo(-0.5);
    for (const s of samples) expect(Math.abs(s)).toBeLessThanOrEqual(1);
  });

  test("the average is removed", () => {
    const samples = waveSamples([2, 4, 2, 4, 2, 4, 2, 4, 2, 4, 2, 4, 2, 4, 2, 4]);
    const mean = samples.reduce((a, b) => a + b, 0) / samples.length;
    expect(mean).toBeCloseTo(0);
    expect(samples[0]).toBeCloseTo(-1 / 8);
    expect(samples[1]).toBeCloseTo(1 / 8);
  });

  test("a flat wave gives silence", () => {
    expect(waveSamples(Array(16).fill(3)).every((s) => s === 0)).toBe(true);
    expect(waveSamples(Array(16).fill(0)).every((s) => s === 0)).toBe(true);
  });
});

describe("expandCycle", () => {
  test("repeats each step without smoothing", () => {
    expect(expandCycle([0.5, -0.5], 3)).toEqual([0.5, 0.5, 0.5, -0.5, -0.5, -0.5]);
  });
});

describe("thumpGain", () => {
  test("grows with noise and is capped at 0.5", () => {
    expect(thumpGain(0)).toBeCloseTo(0.15);
    expect(thumpGain(10)).toBeCloseTo(0.25);
    expect(thumpGain(1000)).toBe(0.5);
  });
});
