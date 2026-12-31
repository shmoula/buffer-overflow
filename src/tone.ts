/** Turning a wave into sound: plain functions, no audio. */
import { TUNING } from "./tuning";

/** The wave's 16 levels form one cycle: 16 equal steps, the average removed, times 1/8. A flat wave is silence. */
export function waveSamples(wave: readonly number[]): number[] {
  if (wave.length === 0) return [];
  const average = wave.reduce((sum, level) => sum + level, 0) / wave.length;
  return wave.map((level) => (level - average) / 8 || 0);
}

/** Repeat every step `repeat` times, so a longer buffer keeps the hard steps. */
export function expandCycle(samples: readonly number[], repeat: number): number[] {
  return samples.flatMap((sample) => Array<number>(repeat).fill(sample));
}

/** Gain of the commit thump: it grows with noise and stops at the cap. */
export function thumpGain(noise: number): number {
  const { gainBase, gainPerNoise, gainMax } = TUNING.sound.thump;
  return Math.min(gainMax, gainBase + gainPerNoise * noise);
}
