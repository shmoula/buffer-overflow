/** Web Audio only: no files, no music. Every value comes from the tuning module. */
import { expandCycle, thumpGain, waveSamples } from "./tone";
import { TUNING } from "./tuning";

/** Each of the 16 steps is repeated this many times in the looping buffer. */
const STEP_REPEAT = 16;
const CYCLE_LENGTH = 16 * STEP_REPEAT;
/** C4 E4 G4 C5, 0.12 s each. */
const CLEAR_NOTES = [261.63, 329.63, 392.0, 523.25];
const CLEAR_NOTE_SECONDS = 0.12;
/** A tiny ramp at the end of a sound so it doesn't click. */
const RELEASE = 0.01;

type ContextClass = typeof AudioContext;

export interface Sound {
  /** Start or resume audio. Call it on a tap or key press, and when the app comes back. */
  unlock(): void;
  setMuted(muted: boolean): void;
  /** The steady drawing tone made from this wave, or null to stop it. Safe to call every frame. */
  drawing(wave: readonly number[] | null): void;
  commit(wave: readonly number[], noise: number): void;
  listenerHeard(): void;
  seen(): void;
  fell(): void;
  roomClear(wave: readonly number[]): void;
}

export function createSound(muted: boolean): Sound {
  let isMuted = muted;
  let context: AudioContext | null = null;
  let master: GainNode | null = null;
  let noiseBuffer: AudioBuffer | null = null;
  let tone: { source: AudioScheduledSourceNode; gain: GainNode; key: string } | null = null;

  function ensure(): AudioContext | null {
    if (context) return context;
    const Ctor: ContextClass | undefined =
      window.AudioContext ?? (window as unknown as { webkitAudioContext?: ContextClass }).webkitAudioContext;
    if (!Ctor) return null;
    try {
      context = new Ctor();
      master = context.createGain();
      master.gain.value = isMuted ? 0 : 1;
      master.connect(context.destination);
    } catch {
      context = null;
      master = null;
    }
    return context;
  }

  /** The context when sound is on and the browser has one. */
  function ready(): { ctx: AudioContext; out: GainNode } | null {
    if (isMuted) return null;
    const ctx = ensure();
    if (!ctx || !master) return null;
    // iOS suspends or "interrupts" audio when the app is left; any new sound tries to wake it.
    if (ctx.state !== "running") void ctx.resume().catch(() => undefined);
    return { ctx, out: master };
  }

  function waveBuffer(ctx: AudioContext, wave: readonly number[]): AudioBuffer {
    const data = expandCycle(waveSamples(wave), STEP_REPEAT);
    const buffer = ctx.createBuffer(1, CYCLE_LENGTH, ctx.sampleRate);
    buffer.copyToChannel(Float32Array.from(data), 0);
    return buffer;
  }

  /** A looping source that plays the wave at `frequency`, or a plain square tone when the wave is flat. */
  function instrument(
    ctx: AudioContext,
    wave: readonly number[],
    frequency: number,
    squareWhenFlat: boolean,
  ): AudioScheduledSourceNode {
    const samples = waveSamples(wave);
    if (samples.every((s) => s === 0)) {
      // A flat wave makes no tone. Only the room clear tune uses a plain square instead.
      if (!squareWhenFlat) return ctx.createBufferSource();
      const square = ctx.createOscillator();
      square.type = "square";
      square.frequency.value = frequency;
      return square;
    }
    const source = ctx.createBufferSource();
    source.buffer = waveBuffer(ctx, wave);
    source.loop = true;
    source.playbackRate.value = (frequency * CYCLE_LENGTH) / ctx.sampleRate;
    return source;
  }

  function stopDrawing(): void {
    if (!tone) return;
    try {
      tone.source.stop();
    } catch {
      // Already stopped.
    }
    tone.source.disconnect();
    tone.gain.disconnect();
    tone = null;
  }

  function envelope(ctx: AudioContext, out: GainNode, gain: number, start: number, seconds: number): GainNode {
    const node = ctx.createGain();
    node.gain.setValueAtTime(gain, start);
    node.gain.setValueAtTime(gain, Math.max(start, start + seconds - RELEASE));
    node.gain.linearRampToValueAtTime(0, start + seconds);
    node.connect(out);
    return node;
  }

  function oscillator(
    ctx: AudioContext,
    out: GainNode,
    type: OscillatorType,
    frequency: number,
    gain: number,
    start: number,
    seconds: number,
  ): OscillatorNode {
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.value = frequency;
    osc.connect(envelope(ctx, out, gain, start, seconds));
    osc.start(start);
    osc.stop(start + seconds);
    return osc;
  }

  return {
    unlock() {
      if (isMuted) return;
      const ctx = ensure();
      if (ctx && ctx.state !== "running") void ctx.resume().catch(() => undefined);
    },

    setMuted(value) {
      isMuted = value;
      if (value) stopDrawing();
      if (master && context) master.gain.setValueAtTime(value ? 0 : 1, context.currentTime);
    },

    drawing(wave) {
      if (!wave) {
        stopDrawing();
        return;
      }
      const key = wave.join(",");
      if (tone?.key === key) return;
      const audio = ready();
      if (!audio) return;
      const { ctx, out } = audio;
      stopDrawing();
      const source = instrument(ctx, wave, TUNING.sound.drawing.frequency, false);
      const gain = ctx.createGain();
      gain.gain.value = TUNING.sound.drawing.gain;
      source.connect(gain);
      gain.connect(out);
      source.start();
      tone = { source, gain, key };
    },

    commit(wave, noise) {
      const audio = ready();
      if (!audio) return;
      const { ctx, out } = audio;
      const now = ctx.currentTime;
      const { gain, fadeSeconds } = TUNING.sound.commit;
      const source = instrument(ctx, wave, TUNING.sound.drawing.frequency, false);
      const node = ctx.createGain();
      node.gain.setValueAtTime(gain, now);
      node.gain.linearRampToValueAtTime(0, now + fadeSeconds);
      source.connect(node);
      node.connect(out);
      source.start(now);
      source.stop(now + fadeSeconds);
      const { type, frequency, seconds } = TUNING.sound.thump;
      oscillator(ctx, out, type, frequency, thumpGain(noise), now, seconds);
    },

    listenerHeard() {
      const audio = ready();
      if (!audio) return;
      const { ctx, out } = audio;
      const { type, frequencies, seconds, gain } = TUNING.sound.listenerBeeps;
      frequencies.forEach((frequency, i) => oscillator(ctx, out, type, frequency, gain, ctx.currentTime + i * seconds, seconds));
    },

    seen() {
      const audio = ready();
      if (!audio) return;
      const { ctx, out } = audio;
      const { seconds, gain } = TUNING.sound.seen;
      if (!noiseBuffer) {
        noiseBuffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * seconds), ctx.sampleRate);
        const data = noiseBuffer.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      }
      const source = ctx.createBufferSource();
      source.buffer = noiseBuffer;
      source.connect(envelope(ctx, out, gain, ctx.currentTime, seconds));
      source.start();
    },

    fell() {
      const audio = ready();
      if (!audio) return;
      const { ctx, out } = audio;
      const { type, fromFrequency, toFrequency, seconds, gain } = TUNING.sound.fell;
      const now = ctx.currentTime;
      const osc = oscillator(ctx, out, type, fromFrequency, gain, now, seconds);
      osc.frequency.setValueAtTime(fromFrequency, now);
      osc.frequency.linearRampToValueAtTime(toFrequency, now + seconds);
    },

    roomClear(wave) {
      const audio = ready();
      if (!audio) return;
      const { ctx, out } = audio;
      const { gain } = TUNING.sound.clear;
      CLEAR_NOTES.forEach((frequency, i) => {
        const start = ctx.currentTime + i * CLEAR_NOTE_SECONDS;
        const source = instrument(ctx, wave, frequency, true);
        source.connect(envelope(ctx, out, gain, start, CLEAR_NOTE_SECONDS));
        source.start(start);
        source.stop(start + CLEAR_NOTE_SECONDS);
      });
    },
  };
}
