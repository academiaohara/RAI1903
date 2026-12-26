import type { SoundId } from "./types";

const MUSIC_VOLUME = 0.32;
/** 132 BPM in eighth notes. */
const STEP_SECONDS = 60 / 132 / 2;
const midi = (note: number) => 440 * 2 ** ((note - 69) / 12);
/** Our own stadium-anthem style tune in C major: 4 bars of 8 eighths, null = rest. */
const LEAD: (number | null)[] = [
  72, null, 76, 79, 81, 79, 76, null, 74, null, 77, 81, 79, 77, 74, null,
  72, null, 76, 79, 84, 83, 81, 79, 77, 76, 74, 76, 72, null, null, null,
];
const BASS = [48, 48, 55, 55, 50, 50, 55, 55, 48, 48, 57, 57, 53, 55, 48, 48];

/**
 * Tiny Web Audio synthesizer for match sounds: no files, no dependencies.
 * Created lazily on the first user gesture (browsers block audio before that).
 */
export class HeadsAudio {
  private context: AudioContext | null = null;
  private master: GainNode | null = null;
  private crowd: { source: AudioBufferSourceNode; gain: GainNode } | null = null;
  private noise: AudioBuffer | null = null;
  /** Music has its own bus so effects and music can be muted separately. */
  private musicBus: GainNode | null = null;
  private musicTimer: number | null = null;
  private musicStep = 0;
  private musicNext = 0;
  muted = false;
  musicMuted = false;

  private ensure(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (!this.context) {
      const Context = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Context) return null;
      this.context = new Context();
      this.master = this.context.createGain();
      this.master.gain.value = this.muted ? 0 : 0.55;
      this.master.connect(this.context.destination);
      this.musicBus = this.context.createGain();
      this.musicBus.gain.value = this.musicMuted ? 0 : MUSIC_VOLUME;
      this.musicBus.connect(this.context.destination);
      const length = this.context.sampleRate * 2;
      this.noise = this.context.createBuffer(1, length, this.context.sampleRate);
      const data = this.noise.getChannelData(0);
      for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
    }
    if (this.context.state === "suspended") void this.context.resume();
    return this.context;
  }

  /** Call from a click/keydown so the browser unlocks audio. */
  unlock(): void {
    this.ensure();
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.master && this.context) this.master.gain.setTargetAtTime(muted ? 0 : 0.55, this.context.currentTime, 0.05);
  }

  setMusicMuted(muted: boolean): void {
    this.musicMuted = muted;
    if (this.musicBus && this.context) this.musicBus.gain.setTargetAtTime(muted ? 0 : MUSIC_VOLUME, this.context.currentTime, 0.08);
  }

  /** Original looping chiptune (bass, lead, hi-hat) scheduled slightly ahead of time. */
  startMusic(): void {
    const ctx = this.ensure();
    if (!ctx || !this.musicBus || this.musicTimer !== null) return;
    this.musicStep = 0;
    this.musicNext = ctx.currentTime + 0.1;
    const schedule = () => {
      const context = this.context;
      if (!context || !this.musicBus) return;
      while (this.musicNext < context.currentTime + 0.25) {
        this.musicNote(this.musicStep, this.musicNext);
        this.musicNext += STEP_SECONDS;
        this.musicStep = (this.musicStep + 1) % (LEAD.length);
      }
    };
    schedule();
    this.musicTimer = window.setInterval(schedule, 60);
  }

  stopMusic(): void {
    if (this.musicTimer !== null) window.clearInterval(this.musicTimer);
    this.musicTimer = null;
  }

  private musicNote(step: number, time: number): void {
    const ctx = this.context!;
    const bus = this.musicBus!;
    const voice = (freq: number, type: OscillatorType, peak: number, length: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.exponentialRampToValueAtTime(peak, time + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + length);
      osc.connect(gain).connect(bus);
      osc.start(time);
      osc.stop(time + length + 0.02);
    };
    const lead = LEAD[step];
    if (lead !== null && lead !== undefined) voice(midi(lead), "square", 0.09, STEP_SECONDS * 1.6);
    if (step % 2 === 0) voice(midi(BASS[(step / 2) % BASS.length]!), "triangle", 0.22, STEP_SECONDS * 1.8);
    if (this.noise && step % 2 === 1) {
      const source = ctx.createBufferSource();
      source.buffer = this.noise;
      const filter = ctx.createBiquadFilter();
      filter.type = "highpass";
      filter.frequency.value = 7000;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.05, time);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.05);
      source.connect(filter).connect(gain).connect(bus);
      source.start(time, Math.random());
      source.stop(time + 0.06);
    }
  }

  startCrowd(): void {
    const ctx = this.ensure();
    if (!ctx || !this.master || !this.noise || this.crowd) return;
    const source = ctx.createBufferSource();
    source.buffer = this.noise;
    source.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 700;
    filter.Q.value = 0.6;
    const gain = ctx.createGain();
    gain.gain.value = 0.035;
    source.connect(filter).connect(gain).connect(this.master);
    source.start();
    this.crowd = { source, gain };
  }

  stopCrowd(): void {
    if (!this.crowd) return;
    try { this.crowd.source.stop(); } catch { /* already stopped */ }
    this.crowd = null;
  }

  play(id: SoundId): void {
    const ctx = this.ensure();
    if (!ctx || !this.master || this.muted) return;
    const now = ctx.currentTime;
    switch (id) {
      case "kick": this.thump(now, 150, 0.12, 0.5); this.burst(now, 1800, 0.04, 0.12); break;
      case "header": this.thump(now, 230, 0.09, 0.35); break;
      case "bounce": this.thump(now, 110, 0.08, 0.18); break;
      case "post": this.tone(now, 880, 0.35, 0.18, "triangle"); this.tone(now, 1320, 0.25, 0.1, "sine"); break;
      case "beep": this.tone(now, 660, 0.12, 0.12, "square"); break;
      case "whistle": this.whistle(now, 0.35); break;
      case "final": this.whistle(now, 0.25); this.whistle(now + 0.33, 0.25); this.whistle(now + 0.66, 0.6); break;
      case "pickup": [660, 880, 1175].forEach((freq, i) => this.tone(now + i * 0.06, freq, 0.12, 0.12, "triangle")); break;
      case "super": this.sweep(now, 220, 1400, 0.35, 0.22); this.burst(now, 900, 0.3, 0.2); break;
      case "stun": this.sweep(now, 900, 180, 0.4, 0.2); break;
      case "goal": this.cheer(now); [523, 659, 784, 1047].forEach((freq, i) => this.tone(now + 0.05 + i * 0.09, freq, 0.22, 0.13, "square")); break;
      case "crowd": this.cheer(now); break;
    }
  }

  destroy(): void {
    this.stopMusic();
    this.stopCrowd();
    void this.context?.close();
    this.context = null;
    this.master = null;
  }

  private envelope(start: number, peak: number, duration: number): GainNode {
    const gain = this.context!.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(peak, start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    gain.connect(this.master!);
    return gain;
  }

  private tone(start: number, freq: number, duration: number, peak: number, type: OscillatorType): void {
    const osc = this.context!.createOscillator();
    osc.type = type;
    osc.frequency.value = freq;
    osc.connect(this.envelope(start, peak, duration));
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  private thump(start: number, freq: number, duration: number, peak: number): void {
    const osc = this.context!.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, start);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.4, start + duration);
    osc.connect(this.envelope(start, peak, duration));
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  private sweep(start: number, from: number, to: number, duration: number, peak: number): void {
    const osc = this.context!.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(from, start);
    osc.frequency.exponentialRampToValueAtTime(to, start + duration);
    osc.connect(this.envelope(start, peak, duration));
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  private burst(start: number, freq: number, duration: number, peak: number): void {
    if (!this.noise) return;
    const source = this.context!.createBufferSource();
    source.buffer = this.noise;
    const filter = this.context!.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = freq;
    source.connect(filter).connect(this.envelope(start, peak, duration));
    source.start(start, Math.random());
    source.stop(start + duration + 0.02);
  }

  private whistle(start: number, duration: number): void {
    const osc = this.context!.createOscillator();
    const lfo = this.context!.createOscillator();
    const depth = this.context!.createGain();
    osc.type = "sine";
    osc.frequency.value = 2900;
    lfo.frequency.value = 38;
    depth.gain.value = 120;
    lfo.connect(depth).connect(osc.frequency);
    osc.connect(this.envelope(start, 0.16, duration));
    osc.start(start); lfo.start(start);
    osc.stop(start + duration + 0.02); lfo.stop(start + duration + 0.02);
  }

  private cheer(start: number): void {
    if (!this.noise) return;
    const source = this.context!.createBufferSource();
    source.buffer = this.noise;
    const filter = this.context!.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 1100;
    filter.Q.value = 0.5;
    const gain = this.context!.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.32, start + 0.15);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 2.2);
    source.connect(filter).connect(gain).connect(this.master!);
    source.start(start, Math.random());
    source.stop(start + 2.3);
  }
}
