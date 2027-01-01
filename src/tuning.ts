/**
 * Every value the owner may want to adjust while play-testing.
 * Each one is marked (tune). Everything else in the game is fixed by the rules.
 */
export const TUNING = {
  /** (tune) Walking speed in tiles per second. */
  walkSpeed: 4,
  /** (tune) How long the editor stays locked after a commit, in seconds of world time. */
  lockSeconds: 1,
  /** (tune) Reach = reachBase + noise / reachNoiseDivisor, in tiles. */
  reachBase: 1,
  /** (tune) See reachBase. */
  reachNoiseDivisor: 2,
  /** (tune) The head is lit when across / down is at least this. */
  lightRatioMin: 0.4,
  /** (tune) The head is lit when across / down is at most this. */
  lightRatioMax: 1.2,
  /** (tune) Seconds of world time lit without a break before the hacker is seen. */
  seenSeconds: 0.4,
  /** (tune) Seconds a listener stays in Heard. */
  heardSeconds: 0.5,
  /** (tune) Listener flying speed in tiles per second. */
  flySpeed: 2,
  /** (tune) Seconds a listener stays in Look. */
  lookSeconds: 2,
  /** (tune) Silver target (noise) for rooms 1 to 6. */
  silverTargets: [8, 10, 4, 28, 16, 12],
  /** (tune) Failed tries in a room before hint 2 and before hint 3. */
  hintSteps: [3, 6],
  /** (tune) Sound. Gains are Web Audio gain values from 0 to 1. */
  sound: {
    /** (tune) Steady tone while drawing. */
    drawing: { gain: 0.3, frequency: 131 },
    /** (tune) The same tone, louder, on commit. */
    commit: { gain: 0.6, fadeSeconds: 0.4 },
    /** (tune) Thump on commit: gain = min(gainMax, gainBase + gainPerNoise × noise). */
    thump: { type: "sine", frequency: 60, seconds: 0.15, gainBase: 0.15, gainPerNoise: 0.01, gainMax: 0.5 },
    /** (tune) Two beeps when a listener hears. */
    listenerBeeps: { type: "square", frequencies: [660, 880], seconds: 0.08, gain: 0.12 },
    /** (tune) White noise when seen. */
    seen: { seconds: 0.5, gain: 0.2 },
    /** (tune) Falling tone when fell. */
    fell: { type: "square", fromFrequency: 440, toFrequency: 110, seconds: 0.5, gain: 0.15 },
    /** (tune) Room clear tune. */
    clear: { gain: 0.2, notes: [261.63, 329.63, 392.0, 523.25], noteSeconds: 0.12 },
  },
} as const;
