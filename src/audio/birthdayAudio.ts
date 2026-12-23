/**
 * Rich Web Audio orchestral birthday instrumental & synchronized SFX engine.
 * Synthesizes warm felt piano, lush bowed orchestral strings, celesta/music box,
 * harp arpeggios, soft timpani/chimes, and procedural concert-hall convolution reverb.
 * Designed for iPhone Safari compatibility (unlocks cleanly on first user gesture).
 */

type NoteEvent = {
  /** Beat offset in quarter-note beats (3/4 waltz feel) */
  beat: number;
  /** MIDI note number */
  midi: number;
  /** Duration in beats */
  dur: number;
  /** Velocity 0..1 */
  vel: number;
};

type ChordEvent = {
  beat: number;
  dur: number;
  midis: number[];
  bass: number;
};

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// Happy Birthday orchestral waltz arrangement in F Major (3/4 time, warm romantic voicings)
// Followed by an emotional original celestial coda so the loop flows seamlessly forever.
const MELODY_SCORE: NoteEvent[] = [
  // Pickup + Phrase 1: "Happy birthday to you"
  { beat: 0.0, midi: 60, dur: 0.65, vel: 0.72 },
  { beat: 0.66, midi: 60, dur: 0.34, vel: 0.62 },
  { beat: 1.0, midi: 62, dur: 1.0, vel: 0.85 },
  { beat: 2.0, midi: 60, dur: 1.0, vel: 0.8 },
  { beat: 3.0, midi: 65, dur: 1.0, vel: 0.9 },
  { beat: 4.0, midi: 64, dur: 2.0, vel: 0.82 },

  // Phrase 2: "Happy birthday to you"
  { beat: 6.0, midi: 60, dur: 0.65, vel: 0.72 },
  { beat: 6.66, midi: 60, dur: 0.34, vel: 0.64 },
  { beat: 7.0, midi: 62, dur: 1.0, vel: 0.86 },
  { beat: 8.0, midi: 60, dur: 1.0, vel: 0.82 },
  { beat: 9.0, midi: 67, dur: 1.0, vel: 0.94 },
  { beat: 10.0, midi: 65, dur: 2.0, vel: 0.86 },

  // Phrase 3: "Happy birthday dear RIM"
  { beat: 12.0, midi: 60, dur: 0.65, vel: 0.78 },
  { beat: 12.66, midi: 60, dur: 0.34, vel: 0.7 },
  { beat: 13.0, midi: 72, dur: 1.0, vel: 1.0 },
  { beat: 14.0, midi: 69, dur: 1.0, vel: 0.92 },
  { beat: 15.0, midi: 65, dur: 1.0, vel: 0.86 },
  { beat: 16.0, midi: 64, dur: 1.0, vel: 0.82 },
  { beat: 17.0, midi: 62, dur: 1.6, vel: 0.88 },

  // Phrase 4: "Happy birthday to you"
  { beat: 18.0, midi: 70, dur: 0.65, vel: 0.84 },
  { beat: 18.66, midi: 70, dur: 0.34, vel: 0.76 },
  { beat: 19.0, midi: 69, dur: 1.0, vel: 0.92 },
  { beat: 20.0, midi: 65, dur: 1.0, vel: 0.84 },
  { beat: 21.0, midi: 67, dur: 1.0, vel: 0.9 },
  { beat: 22.0, midi: 65, dur: 2.2, vel: 0.9 },

  // Warm celestial orchestral interlude (original romantic waltz)
  { beat: 24.0, midi: 69, dur: 1.5, vel: 0.72 },
  { beat: 25.5, midi: 72, dur: 0.5, vel: 0.68 },
  { beat: 26.0, midi: 74, dur: 1.0, vel: 0.78 },
  { beat: 27.0, midi: 72, dur: 1.5, vel: 0.76 },
  { beat: 28.5, midi: 69, dur: 0.5, vel: 0.66 },
  { beat: 29.0, midi: 67, dur: 1.0, vel: 0.72 },
  { beat: 30.0, midi: 69, dur: 1.0, vel: 0.76 },
  { beat: 31.0, midi: 72, dur: 1.0, vel: 0.82 },
  { beat: 32.0, midi: 67, dur: 1.0, vel: 0.7 },
  { beat: 33.0, midi: 65, dur: 2.5, vel: 0.74 },
];

const CHORD_SCORE: ChordEvent[] = [
  // Fmaj7
  { beat: 1.0, dur: 3.0, midis: [53, 57, 60, 64], bass: 41 },
  // C9/E -> C7
  { beat: 4.0, dur: 3.0, midis: [52, 55, 58, 62], bass: 48 },
  // C7sus4 -> C7
  { beat: 7.0, dur: 3.0, midis: [52, 55, 58, 60], bass: 48 },
  // Fmaj9
  { beat: 10.0, dur: 3.0, midis: [53, 57, 60, 64], bass: 41 },
  // F7/A -> Bbmaj7
  { beat: 13.0, dur: 2.0, midis: [53, 57, 60, 63], bass: 45 },
  { beat: 15.0, dur: 2.0, midis: [50, 53, 58, 62], bass: 46 },
  // Gm7 -> Dm9
  { beat: 17.0, dur: 2.0, midis: [50, 55, 58, 62], bass: 43 },
  // Bbmaj7/F -> Fmaj7 -> C7 -> Fmaj9
  { beat: 19.0, dur: 2.0, midis: [53, 57, 60, 65], bass: 41 },
  { beat: 21.0, dur: 1.0, midis: [52, 55, 58, 64], bass: 48 },
  { beat: 22.0, dur: 2.0, midis: [53, 57, 60, 64], bass: 41 },
  // Interlude chords: Dm9 -> Bbmaj7 -> Gm7/C -> Fmaj9
  { beat: 24.0, dur: 3.0, midis: [53, 57, 60, 64], bass: 50 },
  { beat: 27.0, dur: 3.0, midis: [53, 57, 58, 62], bass: 46 },
  { beat: 30.0, dur: 3.0, midis: [52, 55, 58, 62], bass: 48 },
  { beat: 33.0, dur: 3.0, midis: [53, 57, 60, 64], bass: 41 },
];

const LOOP_BEATS = 36.0;
const TEMPO_BPM = 94;
const SECONDS_PER_BEAT = 60 / TEMPO_BPM;

class BirthdayAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private reverbNode: ConvolverNode | null = null;
  private reverbSend: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private isPlaying = false;
  private isMuted = false;
  private loopTimer: number | null = null;
  private nextLoopStartTime = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      // Master dynamics compressor for warm, balanced cinema sound
      const compressor = this.ctx.createDynamicsCompressor();
      compressor.threshold.value = -16;
      compressor.knee.value = 24;
      compressor.ratio.value = 3.5;
      compressor.attack.value = 0.015;
      compressor.release.value = 0.25;

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.isMuted ? 0 : 0.88;

      this.musicBus = this.ctx.createGain();
      this.musicBus.gain.value = 0.86;

      this.sfxBus = this.ctx.createGain();
      this.sfxBus.gain.value = 0.96;

      // Concert-hall procedural impulse response reverb
      this.reverbNode = this.ctx.createConvolver();
      this.reverbNode.buffer = this.createHallImpulse(2.8, 2.4);

      this.reverbSend = this.ctx.createGain();
      this.reverbSend.gain.value = 0.36;

      const reverbFilter = this.ctx.createBiquadFilter();
      reverbFilter.type = 'lowpass';
      reverbFilter.frequency.value = 4200;

      // Routing
      this.musicBus.connect(compressor);
      this.sfxBus.connect(compressor);
      this.musicBus.connect(this.reverbSend);
      this.sfxBus.connect(this.reverbSend);
      this.reverbSend.connect(this.reverbNode);
      this.reverbNode.connect(reverbFilter);
      reverbFilter.connect(compressor);

      compressor.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      this.noiseBuffer = this.createWhiteNoiseBuffer(3.0);
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }

    return this.ctx;
  }

  /**
   * Call synchronously inside the first tap handler on iPhone Safari
   * to unlock audio cleanly before scheduling sounds.
   */
  public unlock(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const buffer = ctx.createBuffer(1, 1, 22050);
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.connect(ctx.destination);
      src.start(0);
    } catch {
      // Ignore if already unlocked
    }
  }

  private createWhiteNoiseBuffer(seconds: number): AudioBuffer {
    const ctx = this.ctx!;
    const length = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
    }
    return buf;
  }

  private createHallImpulse(duration: number, decay: number): AudioBuffer {
    const ctx = this.ctx!;
    const length = Math.floor(ctx.sampleRate * duration);
    const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      let prev = 0;
      for (let i = 0; i < length; i++) {
        const t = i / length;
        const env = Math.pow(1 - t, decay) * (t < 0.015 ? t / 0.015 : 1);
        const white = Math.random() * 2 - 1;
        // Soft diffusion smoothing
        prev = prev * 0.35 + white * 0.65;
        data[i] = prev * env * 0.55;
      }
    }
    return impulse;
  }

  public getMuted(): boolean {
    return this.isMuted;
  }

  public toggleMute(): boolean {
    this.isMuted = !this.isMuted;
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(
        this.isMuted ? 0 : 0.88,
        now,
        0.08
      );
    }
    return this.isMuted;
  }

  public startMusic(): void {
    const ctx = this.ensureContext();
    if (!ctx || this.isPlaying) return;
    this.isPlaying = true;
    // Slight smooth swell at music entry so it marries gracefully with opening SFX
    if (this.musicBus) {
      const now = ctx.currentTime;
      this.musicBus.gain.cancelScheduledValues(now);
      this.musicBus.gain.setValueAtTime(0.05, now);
      this.musicBus.gain.linearRampToValueAtTime(0.84, now + 2.2);
    }
    this.nextLoopStartTime = ctx.currentTime + 0.18;
    this.scheduleNextLoop();
  }

  public setMusicIntensity(level: number): void {
    if (!this.ctx || !this.musicBus) return;
    const now = this.ctx.currentTime;
    this.musicBus.gain.cancelScheduledValues(now);
    this.musicBus.gain.setTargetAtTime(
      Math.max(0.25, Math.min(1.0, level)),
      now,
      0.55
    );
  }

  private scheduleNextLoop(): void {
    if (!this.isPlaying || !this.ctx) return;
    const ctx = this.ctx;
    const start = Math.max(ctx.currentTime + 0.05, this.nextLoopStartTime);
    this.scheduleArrangement(start);
    this.nextLoopStartTime = start + LOOP_BEATS * SECONDS_PER_BEAT;

    const msUntilNext = Math.max(
      250,
      (this.nextLoopStartTime - ctx.currentTime - 1.2) * 1000
    );
    this.loopTimer = window.setTimeout(() => {
      this.scheduleNextLoop();
    }, msUntilNext);
  }

  private scheduleArrangement(baseTime: number): void {
    // 1. Warm grand/felt piano melody + subtle celesta shimmer doubling
    for (const note of MELODY_SCORE) {
      const t = baseTime + note.beat * SECONDS_PER_BEAT;
      const d = note.dur * SECONDS_PER_BEAT;
      this.playPianoNote(t, note.midi, d, note.vel * 0.42);
      // Soft sparkling celesta an octave above on expressive notes
      if (note.midi >= 64 && note.dur >= 0.9) {
        this.playCelestaNote(t + 0.012, note.midi + 12, d * 1.15, note.vel * 0.11);
      }
    }

    // 2. Lush bowed orchestral strings + harp waltz arpeggios + warm bass & soft timpani
    for (const chord of CHORD_SCORE) {
      const t = baseTime + chord.beat * SECONDS_PER_BEAT;
      const d = chord.dur * SECONDS_PER_BEAT;

      // Orchestral string pad
      this.playStringChord(t, chord.midis, d + 0.6, 0.095);

      // Warm upright / cello bass note
      this.playBassNote(t, chord.bass, d + 0.2, 0.22);

      // Flowing harp waltz arpeggio (gentle 3/4 harp notes)
      const harpPattern = [
        chord.midis[0],
        chord.midis[1],
        chord.midis[2],
        chord.midis[3] ?? chord.midis[1] + 12,
        chord.midis[2],
        chord.midis[1],
      ];
      const steps = Math.max(2, Math.floor(chord.dur * 2));
      for (let i = 0; i < steps; i++) {
        const noteTime = t + i * (SECONDS_PER_BEAT * 0.5);
        const midi = harpPattern[i % harpPattern.length] + 12;
        this.playHarpNote(noteTime, midi, SECONDS_PER_BEAT * 1.4, 0.068);
      }

      // Gentle celebratory brushed chime on major phrase downbeats
      if ([1, 7, 13, 19, 24, 33].includes(chord.beat)) {
        this.playSoftTimpani(t, chord.bass, 0.13);
        this.playSoftBrush(t + SECONDS_PER_BEAT * 1.0, 0.025);
        this.playSoftBrush(t + SECONDS_PER_BEAT * 2.0, 0.02);
      }
    }
  }

  /** Rich felt/grand piano voice: multi-harmonic blend + hammer transient + LPF sweep */
  private playPianoNote(
    time: number,
    midi: number,
    dur: number,
    gainAmt: number
  ): void {
    const ctx = this.ctx!;
    const out = this.musicBus!;
    const freq = midiToFreq(midi);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(gainAmt, time + 0.014);
    env.gain.exponentialRampToValueAtTime(gainAmt * 0.56, time + 0.22);
    env.gain.exponentialRampToValueAtTime(0.0008, time + dur + 1.15);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(5800, freq * 6.5), time);
    filter.frequency.exponentialRampToValueAtTime(
      Math.max(480, freq * 1.7),
      time + Math.min(1.6, dur + 0.5)
    );
    filter.Q.value = 0.7;

    // Warm fundamental + slight detuned chorus string + subtle 2nd harmonic
    const osc1 = ctx.createOscillator();
    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(freq, time);

    const osc2 = ctx.createOscillator();
    osc2.type = 'sawtooth';
    osc2.frequency.setValueAtTime(freq, time);
    osc2.detune.value = 3.5;

    const osc2Gain = ctx.createGain();
    osc2Gain.gain.value = 0.28;

    const osc3 = ctx.createOscillator();
    osc3.type = 'sine';
    osc3.frequency.setValueAtTime(freq * 2, time);
    const osc3Gain = ctx.createGain();
    osc3Gain.gain.setValueAtTime(0.16, time);
    osc3Gain.gain.exponentialRampToValueAtTime(0.001, time + 0.48);

    osc1.connect(filter);
    osc2.connect(osc2Gain);
    osc2Gain.connect(filter);
    osc3.connect(osc3Gain);
    osc3Gain.connect(filter);

    filter.connect(env);
    env.connect(out);

    const stopAt = time + dur + 1.3;
    osc1.start(time);
    osc2.start(time);
    osc3.start(time);
    osc1.stop(stopAt);
    osc2.stop(stopAt);
    osc3.stop(stopAt);
  }

  /** Warm orchestral string ensemble pad */
  private playStringChord(
    time: number,
    midis: number[],
    dur: number,
    gainAmt: number
  ): void {
    const ctx = this.ctx!;
    const out = this.musicBus!;

    const chordGain = ctx.createGain();
    chordGain.gain.setValueAtTime(0.0001, time);
    chordGain.gain.linearRampToValueAtTime(gainAmt, time + 0.72);
    chordGain.gain.setValueAtTime(gainAmt * 0.92, time + Math.max(0.76, dur - 0.85));
    chordGain.gain.exponentialRampToValueAtTime(0.0008, time + dur + 0.75);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(980, time);
    filter.frequency.linearRampToValueAtTime(1450, time + dur * 0.45);
    filter.frequency.linearRampToValueAtTime(840, time + dur + 0.5);
    filter.Q.value = 0.65;

    chordGain.connect(filter);
    filter.connect(out);

    const detunes = [-7, 0, 7];
    for (const midi of midis) {
      const freq = midiToFreq(midi);
      for (const dt of detunes) {
        const osc = ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, time);
        osc.detune.value = dt;
        const nGain = ctx.createGain();
        nGain.gain.value = 1 / (midis.length * detunes.length);
        osc.connect(nGain);
        nGain.connect(chordGain);
        osc.start(time);
        osc.stop(time + dur + 0.9);
      }
    }
  }

  /** Delicate celesta / music box shimmer */
  private playCelestaNote(
    time: number,
    midi: number,
    dur: number,
    gainAmt: number
  ): void {
    const ctx = this.ctx!;
    const out = this.musicBus!;
    const freq = midiToFreq(midi);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(gainAmt, time + 0.006);
    env.gain.exponentialRampToValueAtTime(0.0006, time + dur + 1.4);

    const carrier = ctx.createOscillator();
    carrier.type = 'sine';
    carrier.frequency.setValueAtTime(freq, time);

    const overtone = ctx.createOscillator();
    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(freq * 2.0, time);
    const overGain = ctx.createGain();
    overGain.gain.setValueAtTime(0.32, time);
    overGain.gain.exponentialRampToValueAtTime(0.001, time + 0.25);

    carrier.connect(env);
    overtone.connect(overGain);
    overGain.connect(env);
    env.connect(out);

    const stopAt = time + dur + 1.5;
    carrier.start(time);
    overtone.start(time);
    carrier.stop(stopAt);
    overtone.stop(stopAt);
  }

  /** Gentle plucked harp arpeggio */
  private playHarpNote(
    time: number,
    midi: number,
    dur: number,
    gainAmt: number
  ): void {
    const ctx = this.ctx!;
    const out = this.musicBus!;
    const freq = midiToFreq(midi);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(gainAmt, time + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0008, time + dur + 0.65);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(4200, freq * 4.5), time);
    filter.frequency.exponentialRampToValueAtTime(Math.max(500, freq * 1.4), time + 0.7);

    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, time);

    osc.connect(filter);
    filter.connect(env);
    env.connect(out);
    osc.start(time);
    osc.stop(time + dur + 0.75);
  }

  /** Warm cello / acoustic bass foundation */
  private playBassNote(
    time: number,
    midi: number,
    dur: number,
    gainAmt: number
  ): void {
    const ctx = this.ctx!;
    const out = this.musicBus!;
    const freq = midiToFreq(midi);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(gainAmt, time + 0.08);
    env.gain.exponentialRampToValueAtTime(0.0008, time + dur + 0.45);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 340;

    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, time);

    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(freq, time);

    osc.connect(filter);
    filter.connect(env);
    sub.connect(env);
    env.connect(out);

    osc.start(time);
    sub.start(time);
    osc.stop(time + dur + 0.55);
    sub.stop(time + dur + 0.55);
  }

  private playSoftTimpani(time: number, midi: number, gainAmt: number): void {
    const ctx = this.ctx!;
    const out = this.musicBus!;
    const freq = midiToFreq(midi - 12);

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq * 1.18, time);
    osc.frequency.exponentialRampToValueAtTime(Math.max(46, freq), time + 0.16);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(gainAmt, time + 0.015);
    env.gain.exponentialRampToValueAtTime(0.0008, time + 0.9);

    osc.connect(env);
    env.connect(out);
    osc.start(time);
    osc.stop(time + 0.95);
  }

  private playSoftBrush(time: number, gainAmt: number): void {
    const ctx = this.ctx!;
    if (!this.noiseBuffer) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const bp = ctx.createBiquadFilter();
    bp.type = 'highpass';
    bp.frequency.value = 5200;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(gainAmt, time + 0.02);
    env.gain.exponentialRampToValueAtTime(0.0005, time + 0.16);

    src.connect(bp);
    bp.connect(env);
    env.connect(this.musicBus!);
    src.start(time);
    src.stop(time + 0.2);
  }

  // ==================== CINEMATIC SOUND EFFECTS ====================

  /** 1. Deep cinematic opening impact */
  public playOpeningImpact(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxBus) return;
    const now = ctx.currentTime;

    // Deep sub-bass cinematic drop
    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(118, now);
    sub.frequency.exponentialRampToValueAtTime(34, now + 0.85);

    const subEnv = ctx.createGain();
    subEnv.gain.setValueAtTime(0.0001, now);
    subEnv.gain.linearRampToValueAtTime(0.58, now + 0.022);
    subEnv.gain.exponentialRampToValueAtTime(0.0008, now + 1.9);

    sub.connect(subEnv);
    subEnv.connect(this.sfxBus);
    sub.start(now);
    sub.stop(now + 2.0);

    // Warm resonant low-mid hit
    if (this.noiseBuffer) {
      const hit = ctx.createBufferSource();
      hit.buffer = this.noiseBuffer;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(720, now);
      lp.frequency.exponentialRampToValueAtTime(110, now + 0.7);
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(0.32, now + 0.012);
      env.gain.exponentialRampToValueAtTime(0.0008, now + 0.9);
      hit.connect(lp);
      lp.connect(env);
      env.connect(this.sfxBus);
      hit.start(now);
      hit.stop(now + 0.95);
    }
  }

  /** 2. Slow heavy magical treasure-chest / antique envelope opening sound (~2.6s) */
  public playEnvelopeOpen(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxBus || !this.noiseBuffer) return;
    const now = ctx.currentTime;

    // Subtle wax-seal pop / release click
    const sealPop = ctx.createOscillator();
    sealPop.type = 'triangle';
    sealPop.frequency.setValueAtTime(420, now);
    sealPop.frequency.exponentialRampToValueAtTime(90, now + 0.14);
    const popEnv = ctx.createGain();
    popEnv.gain.setValueAtTime(0.24, now);
    popEnv.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    sealPop.connect(popEnv);
    popEnv.connect(this.sfxBus);
    sealPop.start(now);
    sealPop.stop(now + 0.18);

    // Resonant sweeping wooden/velvet creak unfolding slowly
    const creakSrc = ctx.createOscillator();
    creakSrc.type = 'sawtooth';
    creakSrc.frequency.setValueAtTime(92, now + 0.15);
    creakSrc.frequency.linearRampToValueAtTime(118, now + 0.72);
    creakSrc.frequency.linearRampToValueAtTime(78, now + 1.52);
    creakSrc.frequency.linearRampToValueAtTime(104, now + 2.4);
    const creakMod = ctx.createOscillator();
    creakMod.type = 'sine';
    creakMod.frequency.setValueAtTime(17, now + 0.15);
    creakMod.frequency.linearRampToValueAtTime(8, now + 2.3);
    const creakModGain = ctx.createGain();
    creakModGain.gain.value = 14;
    creakMod.connect(creakModGain);
    creakModGain.connect(creakSrc.frequency);

    const creakFilter = ctx.createBiquadFilter();
    creakFilter.type = 'bandpass';
    creakFilter.frequency.setValueAtTime(340, now + 0.15);
    creakFilter.frequency.linearRampToValueAtTime(620, now + 1.2);
    creakFilter.frequency.linearRampToValueAtTime(280, now + 2.5);
    creakFilter.Q.value = 6.5;

    const creakEnv = ctx.createGain();
    creakEnv.gain.setValueAtTime(0.0001, now + 0.14);
    creakEnv.gain.linearRampToValueAtTime(0.085, now + 0.6);
    creakEnv.gain.setValueAtTime(0.072, now + 1.6);
    creakEnv.gain.exponentialRampToValueAtTime(0.0006, now + 2.65);

    creakSrc.connect(creakFilter);
    creakFilter.connect(creakEnv);
    creakEnv.connect(this.sfxBus);
    creakSrc.start(now + 0.14);
    creakMod.start(now + 0.14);
    creakSrc.stop(now + 2.7);
    creakMod.stop(now + 2.7);

    // Billowing warm parchment & golden-light whoosh opening outward
    const whoosh = ctx.createBufferSource();
    whoosh.buffer = this.noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(180, now + 0.25);
    bp.frequency.exponentialRampToValueAtTime(2600, now + 1.8);
    bp.frequency.exponentialRampToValueAtTime(750, now + 2.75);
    bp.Q.value = 1.4;

    const whooshEnv = ctx.createGain();
    whooshEnv.gain.setValueAtTime(0.0001, now + 0.22);
    whooshEnv.gain.linearRampToValueAtTime(0.24, now + 1.35);
    whooshEnv.gain.exponentialRampToValueAtTime(0.0006, now + 2.85);

    whoosh.connect(bp);
    bp.connect(whooshEnv);
    whooshEnv.connect(this.sfxBus);
    whoosh.start(now + 0.22);
    whoosh.stop(now + 2.9);
  }

  /** 3. Magical ascending shimmer glissando */
  public playMagicShimmer(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxBus) return;
    const now = ctx.currentTime;
    // Lush Fmaj9add11 harp/celesta cascade
    const notes = [65, 69, 72, 76, 79, 81, 84, 88, 91, 93];
    notes.forEach((midi, idx) => {
      const t = now + 0.12 + idx * 0.11;
      const freq = midiToFreq(midi);
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);

      const over = ctx.createOscillator();
      over.type = 'triangle';
      over.frequency.setValueAtTime(freq * 2, t);
      const overG = ctx.createGain();
      overG.gain.value = 0.2;

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(0.075, t + 0.015);
      env.gain.exponentialRampToValueAtTime(0.0005, t + 1.6);

      osc.connect(env);
      over.connect(overG);
      overG.connect(env);
      env.connect(this.sfxBus!);
      osc.start(t);
      over.start(t);
      osc.stop(t + 1.65);
      over.stop(t + 1.65);
    });
  }

  /** 4. Soft crystalline particle sparkle scatter */
  public playParticleSparkle(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxBus) return;
    const now = ctx.currentTime;
    const pool = [84, 88, 91, 93, 96, 100];
    for (let i = 0; i < 12; i++) {
      const t = now + i * 0.12 + Math.random() * 0.09;
      const freq = midiToFreq(pool[Math.floor(Math.random() * pool.length)]);
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(0.038 + Math.random() * 0.025, t + 0.012);
      env.gain.exponentialRampToValueAtTime(0.0004, t + 0.72);

      osc.connect(env);
      env.connect(this.sfxBus);
      osc.start(t);
      osc.stop(t + 0.76);
    }
  }

  /** 5. Cinematic 2.4s sweeping transition riser + swell */
  public playSceneTransition(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxBus || !this.noiseBuffer) return;
    const now = ctx.currentTime;

    const riser = ctx.createBufferSource();
    riser.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(160, now);
    filter.frequency.exponentialRampToValueAtTime(3400, now + 1.65);
    filter.frequency.exponentialRampToValueAtTime(420, now + 2.5);
    filter.Q.value = 1.9;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.28, now + 1.4);
    env.gain.exponentialRampToValueAtTime(0.0006, now + 2.55);

    riser.connect(filter);
    filter.connect(env);
    env.connect(this.sfxBus);
    riser.start(now);
    riser.stop(now + 2.65);

    // Subtle deep warp swell
    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(62, now);
    sub.frequency.exponentialRampToValueAtTime(110, now + 1.25);
    sub.frequency.exponentialRampToValueAtTime(46, now + 2.2);

    const subEnv = ctx.createGain();
    subEnv.gain.setValueAtTime(0.0001, now);
    subEnv.gain.linearRampToValueAtTime(0.22, now + 1.15);
    subEnv.gain.exponentialRampToValueAtTime(0.0006, now + 2.35);

    sub.connect(subEnv);
    subEnv.connect(this.sfxBus);
    sub.start(now);
    sub.stop(now + 2.4);

    this.playParticleSparkle();
  }

  /** 6. Emotional triumphant bloom when the galaxy portrait completes */
  public playPortraitComplete(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxBus) return;
    const now = ctx.currentTime;
    const chord = [53, 60, 65, 69, 72, 76, 81];
    chord.forEach((midi, idx) => {
      const t = now + idx * 0.045;
      const freq = midiToFreq(midi);
      const osc = ctx.createOscillator();
      osc.type = idx < 3 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, t);
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(0.068, t + 0.25);
      env.gain.exponentialRampToValueAtTime(0.0005, t + 3.4);
      osc.connect(env);
      env.connect(this.sfxBus!);
      osc.start(t);
      osc.stop(t + 3.5);
    });
    this.playMagicShimmer();
  }

  public dispose(): void {
    this.isPlaying = false;
    if (this.loopTimer !== null) {
      window.clearTimeout(this.loopTimer);
      this.loopTimer = null;
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}

export const birthdayAudio = new BirthdayAudioEngine();
