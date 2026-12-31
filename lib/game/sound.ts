/**
 * Zero-dependency Web Audio API synthesizer for Oxyain soft game SFX,
 * ambient racing soundtrack, and discipline-specific live racing audio.
 * SSR-safe: gracefully no-ops on server or when muted.
 */
type RaceDiscipline = "racing" | "sprinting" | "bike";

const MUTE_STORAGE_KEY = "oxyain_sound_muted";

const SOUNDTRACK_CHORDS: number[][] = [
  // Am9
  [220.0, 261.63, 329.63, 392.0, 493.88],
  // Fmaj7
  [174.61, 220.0, 261.63, 329.63],
  // Cmaj7
  [196.0, 246.94, 261.63, 329.63],
  // G6
  [196.0, 246.94, 293.66, 329.63],
];

const SOUNDTRACK_BASS_ROOTS: number[] = [110.0, 87.31, 130.81, 98.0];
const SOUNDTRACK_ARP_NOTES: number[] = [
  440.0, 523.25, 659.25, 493.88,
  349.23, 440.0, 523.25, 659.25,
  392.0, 493.88, 523.25, 659.25,
  392.0, 493.88, 587.33, 440.0,
];

interface ActiveRaceAudio {
  discipline: RaceDiscipline;
  busGain: GainNode;
  engineOscA: OscillatorNode | null;
  engineOscB: OscillatorNode | null;
  engineFilter: BiquadFilterNode | null;
  engineGain: GainNode | null;
  windSource: AudioBufferSourceNode | null;
  windFilter: BiquadFilterNode | null;
  windGain: GainNode | null;
  noiseBuffer: AudioBuffer | null;
  sequencerId: number | null;
  step: number;
  paused: boolean;
  speedKmh: number;
  isBoosting: boolean;
}

class OxyainSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private warmFilter: BiquadFilterNode | null = null;
  private muted = false;
  private muteHydrated = false;
  private muteListeners = new Set<(muted: boolean) => void>();
  private raceAudio: ActiveRaceAudio | null = null;
  private desiredRaceDiscipline: RaceDiscipline | null = null;
  private desiredRacePaused = false;

  private hydrateMute(): void {
    if (this.muteHydrated || typeof window === "undefined") return;
    this.muteHydrated = true;
    try {
      const saved = window.localStorage.getItem(MUTE_STORAGE_KEY);
      if (saved === "1" || saved === "true") {
        this.muted = true;
      }
    } catch {
      // ignore storage errors
    }
  }

  private ensureContext(): AudioContext | null {
    this.hydrateMute();
    if (this.muted || typeof window === "undefined") {
      return null;
    }
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) {
      return null;
    }
    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.warmFilter = this.ctx.createBiquadFilter();
      this.warmFilter.type = "lowpass";
      this.warmFilter.frequency.setValueAtTime(1850, this.ctx.currentTime);
      this.warmFilter.Q.setValueAtTime(0.6, this.ctx.currentTime);

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(
        this.muted ? 0.0001 : 1.0,
        this.ctx.currentTime,
      );

      this.warmFilter.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === "suspended") {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private getBus(): AudioNode | null {
    const ctx = this.ensureContext();
    if (!ctx || !this.warmFilter) return null;
    return this.warmFilter;
  }

  private createSoftNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * 1.5);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    // Pink-ish smoothed noise for gentle wind & brushed percussion
    let last = 0;
    for (let i = 0; i < length; i += 1) {
      const white = Math.random() * 2 - 1;
      last = last * 0.86 + white * 0.14;
      data[i] = last;
    }
    return buffer;
  }

  public setMuted(muted: boolean): void {
    this.muteHydrated = true;
    this.muted = muted;

    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(MUTE_STORAGE_KEY, muted ? "1" : "0");
      } catch {
        // ignore storage errors
      }
    }

    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(
        muted ? 0.0001 : 1.0,
        now,
        0.02,
      );
    }

    if (muted) {
      if (this.raceAudio && this.raceAudio.sequencerId !== null) {
        window.clearInterval(this.raceAudio.sequencerId);
        this.raceAudio.sequencerId = null;
      }
    } else if (this.desiredRaceDiscipline && !this.desiredRacePaused) {
      this.startRaceAudio(this.desiredRaceDiscipline);
    }

    this.muteListeners.forEach((listener) => {
      try {
        listener(muted);
      } catch {
        // ignore listener errors
      }
    });
  }

  public isMuted(): boolean {
    this.hydrateMute();
    return this.muted;
  }

  public subscribeMute(listener: (muted: boolean) => void): () => void {
    this.muteListeners.add(listener);
    return () => {
      this.muteListeners.delete(listener);
    };
  }

  /* ==================== SOFT SOUND EFFECTS ==================== */

  public playCorrectBoost(streak: number): void {
    const ctx = this.ensureContext();
    const bus = this.getBus();
    if (!ctx || !bus) return;

    const now = ctx.currentTime;
    const pentatonic = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
    const baseHz = pentatonic[Math.min(Math.max(0, streak), pentatonic.length - 1)];
    const notes = [baseHz, baseHz * 1.25, baseHz * 1.5];

    notes.forEach((freq, idx) => {
      const start = now + idx * 0.045;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.045, start + 0.022);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.28);

      osc.connect(gain);
      gain.connect(bus);
      osc.start(start);
      osc.stop(start + 0.3);
    });
  }

  public playWrongStumble(): void {
    const ctx = this.ensureContext();
    const bus = this.getBus();
    if (!ctx || !bus) return;

    const now = ctx.currentTime;
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.setValueAtTime(550, now);
    lp.connect(bus);

    const tones = [196, 156];
    tones.forEach((freq, idx) => {
      const start = now + idx * 0.085;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, start);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.9, start + 0.14);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.04, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.18);

      osc.connect(gain);
      gain.connect(lp);
      osc.start(start);
      osc.stop(start + 0.2);
    });
  }

  public playLaneShift(): void {
    const ctx = this.ensureContext();
    const bus = this.getBus();
    if (!ctx || !bus) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(370, now + 0.065);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.026, now + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);

    osc.connect(gain);
    gain.connect(bus);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  public playSoftTick(): void {
    const ctx = this.ensureContext();
    const bus = this.getBus();
    if (!ctx || !bus) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(520, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.018, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);

    osc.connect(gain);
    gain.connect(bus);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  public playVictoryFanfare(isWinner = true): void {
    const ctx = this.ensureContext();
    const bus = this.getBus();
    if (!ctx || !bus) return;

    const now = ctx.currentTime;
    const chord = isWinner
      ? [523.25, 659.25, 783.99, 987.77, 1174.66]
      : [440, 523.25, 659.25];

    chord.forEach((freq, idx) => {
      const start = now + idx * 0.075;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.048, start + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.55);

      osc.connect(gain);
      gain.connect(bus);
      osc.start(start);
      osc.stop(start + 0.58);
    });
  }

  /* ==================== 3D RACING SOUNDTRACK & ENGINE AUDIO ==================== */

  private scheduleSequencerStep(active: ActiveRaceAudio): void {
    if (this.muted || active.paused || !this.ctx || !this.warmFilter) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const step = active.step % 32; // 4 chords × 8 eighth-notes (~114 BPM)
    const chordIdx = Math.floor(step / 8);
    const localStep = step % 8;

    // Warm chord pad swell on start of each bar
    if (localStep === 0) {
      const chord = SOUNDTRACK_CHORDS[chordIdx];
      chord.forEach((freq) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.014, now + 0.28);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.05);
        osc.connect(gain);
        gain.connect(active.busGain);
        osc.start(now);
        osc.stop(now + 2.1);
      });
    }

    // Mellow pulsing root bass on even eighth notes
    if (localStep % 2 === 0) {
      const bassHz = SOUNDTRACK_BASS_ROOTS[chordIdx];
      const bassOsc = ctx.createOscillator();
      const bassLp = ctx.createBiquadFilter();
      const bassGain = ctx.createGain();
      bassOsc.type = "sine";
      bassOsc.frequency.setValueAtTime(bassHz, now);
      bassLp.type = "lowpass";
      bassLp.frequency.setValueAtTime(320, now);

      bassGain.gain.setValueAtTime(0.0001, now);
      bassGain.gain.linearRampToValueAtTime(0.026, now + 0.025);
      bassGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);

      bassOsc.connect(bassLp);
      bassLp.connect(bassGain);
      bassGain.connect(active.busGain);
      bassOsc.start(now);
      bassOsc.stop(now + 0.44);
    }

    // Subtle soft arpeggio shimmer on alternating steps
    if (localStep === 2 || localStep === 5 || (active.isBoosting && localStep === 7)) {
      const note = SOUNDTRACK_ARP_NOTES[(chordIdx * 4 + Math.floor(localStep / 2)) % SOUNDTRACK_ARP_NOTES.length];
      const arpOsc = ctx.createOscillator();
      const arpGain = ctx.createGain();
      arpOsc.type = "sine";
      arpOsc.frequency.setValueAtTime(note, now);
      arpGain.gain.setValueAtTime(0.0001, now);
      arpGain.gain.linearRampToValueAtTime(active.isBoosting ? 0.017 : 0.011, now + 0.018);
      arpGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);
      arpOsc.connect(arpGain);
      arpGain.connect(active.busGain);
      arpOsc.start(now);
      arpOsc.stop(now + 0.36);
    }

    // Ultra-soft brushed pulse (or track-stride cadence for sprinting)
    if (active.noiseBuffer && (localStep % 2 === 1 || active.discipline === "sprinting")) {
      const brush = ctx.createBufferSource();
      brush.buffer = active.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.setValueAtTime(
        active.discipline === "sprinting" ? 720 : 2100,
        now,
      );
      bp.Q.setValueAtTime(1.1, now);

      const speedNorm = Math.min(1, Math.max(0.2, active.speedKmh / 200));
      const brushPeak =
        active.discipline === "sprinting"
          ? 0.012 + speedNorm * 0.014
          : localStep % 4 === 3
            ? 0.012
            : 0.008;

      const bGain = ctx.createGain();
      bGain.gain.setValueAtTime(0.0001, now);
      bGain.gain.linearRampToValueAtTime(brushPeak, now + 0.012);
      bGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);

      brush.connect(bp);
      bp.connect(bGain);
      bGain.connect(active.busGain);
      brush.start(now);
      brush.stop(now + 0.11);
    }

    active.step += 1;
  }

  private ensureSequencer(active: ActiveRaceAudio): void {
    if (active.sequencerId !== null || typeof window === "undefined") return;
    this.scheduleSequencerStep(active);
    active.sequencerId = window.setInterval(() => {
      this.scheduleSequencerStep(active);
    }, 263); // ~114 BPM eighth-note pulse
  }

  public startRaceAudio(discipline: RaceDiscipline): void {
    this.desiredRaceDiscipline = discipline;
    this.desiredRacePaused = false;

    if (this.muted || typeof window === "undefined") return;
    const ctx = this.ensureContext();
    const bus = this.getBus();
    if (!ctx || !bus) return;

    if (this.raceAudio && this.raceAudio.discipline === discipline) {
      this.raceAudio.paused = false;
      this.raceAudio.busGain.gain.cancelScheduledValues(ctx.currentTime);
      this.raceAudio.busGain.gain.setTargetAtTime(1.0, ctx.currentTime, 0.08);
      this.ensureSequencer(this.raceAudio);
      return;
    }

    // Stop any previous discipline audio cleanly
    this.teardownRaceNodes();

    const busGain = ctx.createGain();
    busGain.gain.setValueAtTime(0.0001, ctx.currentTime);
    busGain.gain.setTargetAtTime(1.0, ctx.currentTime, 0.15);
    busGain.connect(bus);

    const noiseBuffer = this.createSoftNoiseBuffer(ctx);

    let engineOscA: OscillatorNode | null = null;
    let engineOscB: OscillatorNode | null = null;
    let engineFilter: BiquadFilterNode | null = null;
    let engineGain: GainNode | null = null;

    if (discipline === "racing" || discipline === "bike") {
      engineFilter = ctx.createBiquadFilter();
      engineFilter.type = "lowpass";
      engineFilter.frequency.setValueAtTime(
        discipline === "racing" ? 260 : 340,
        ctx.currentTime,
      );
      engineFilter.Q.setValueAtTime(1.2, ctx.currentTime);

      engineGain = ctx.createGain();
      engineGain.gain.setValueAtTime(
        discipline === "racing" ? 0.022 : 0.018,
        ctx.currentTime,
      );

      engineOscA = ctx.createOscillator();
      engineOscB = ctx.createOscillator();

      if (discipline === "racing") {
        // Warm GT dual-oscillator purr
        engineOscA.type = "triangle";
        engineOscA.frequency.setValueAtTime(58, ctx.currentTime);
        engineOscB.type = "sawtooth";
        engineOscB.frequency.setValueAtTime(58.8, ctx.currentTime);
      } else {
        // Sleeker twin-cylinder superbike hum
        engineOscA.type = "triangle";
        engineOscA.frequency.setValueAtTime(84, ctx.currentTime);
        engineOscB.type = "sine";
        engineOscB.frequency.setValueAtTime(168, ctx.currentTime);
      }

      engineOscA.connect(engineFilter);
      engineOscB.connect(engineFilter);
      engineFilter.connect(engineGain);
      engineGain.connect(busGain);
      engineOscA.start();
      engineOscB.start();
    }

    // Continuous soft breeze / slipstream
    const windSource = ctx.createBufferSource();
    windSource.buffer = noiseBuffer;
    windSource.loop = true;

    const windFilter = ctx.createBiquadFilter();
    windFilter.type = "bandpass";
    windFilter.frequency.setValueAtTime(
      discipline === "sprinting" ? 480 : 540,
      ctx.currentTime,
    );
    windFilter.Q.setValueAtTime(0.7, ctx.currentTime);

    const windGain = ctx.createGain();
    windGain.gain.setValueAtTime(0.01, ctx.currentTime);

    windSource.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(busGain);
    windSource.start();

    this.raceAudio = {
      discipline,
      busGain,
      engineOscA,
      engineOscB,
      engineFilter,
      engineGain,
      windSource,
      windFilter,
      windGain,
      noiseBuffer,
      sequencerId: null,
      step: 0,
      paused: false,
      speedKmh: 40,
      isBoosting: false,
    };

    this.ensureSequencer(this.raceAudio);
  }

  public updateRaceTelemetry(speedKmh: number, isBoosting: boolean): void {
    const active = this.raceAudio;
    if (!active || active.paused || this.muted || !this.ctx) return;

    active.speedKmh = speedKmh;
    active.isBoosting = isBoosting;

    const now = this.ctx.currentTime;
    const norm = Math.max(0, Math.min(1, speedKmh / 240));
    const boostLift = isBoosting ? 1.18 : 1.0;

    if (active.discipline === "racing" && active.engineOscA && active.engineOscB && active.engineFilter && active.engineGain) {
      const baseHz = (52 + norm * 76) * boostLift;
      active.engineOscA.frequency.setTargetAtTime(baseHz, now, 0.08);
      active.engineOscB.frequency.setTargetAtTime(baseHz * 1.014, now, 0.08);
      active.engineFilter.frequency.setTargetAtTime(
        (220 + norm * 380) * (isBoosting ? 1.25 : 1.0),
        now,
        0.1,
      );
      active.engineGain.gain.setTargetAtTime(
        0.02 + norm * 0.016 + (isBoosting ? 0.008 : 0),
        now,
        0.1,
      );
    } else if (active.discipline === "bike" && active.engineOscA && active.engineOscB && active.engineFilter && active.engineGain) {
      const baseHz = (78 + norm * 97) * boostLift;
      active.engineOscA.frequency.setTargetAtTime(baseHz, now, 0.07);
      active.engineOscB.frequency.setTargetAtTime(baseHz * 2.0, now, 0.07);
      active.engineFilter.frequency.setTargetAtTime(
        (280 + norm * 520) * (isBoosting ? 1.2 : 1.0),
        now,
        0.1,
      );
      active.engineGain.gain.setTargetAtTime(
        0.018 + norm * 0.014 + (isBoosting ? 0.006 : 0),
        now,
        0.1,
      );
    }

    if (active.windFilter && active.windGain) {
      active.windFilter.frequency.setTargetAtTime(
        420 + norm * 480 + (isBoosting ? 180 : 0),
        now,
        0.12,
      );
      active.windGain.gain.setTargetAtTime(
        0.009 + norm * 0.012 + (isBoosting ? 0.006 : 0),
        now,
        0.12,
      );
    }
  }

  public pauseRaceAudio(): void {
    this.desiredRacePaused = true;
    const active = this.raceAudio;
    if (!active) return;
    active.paused = true;
    if (active.sequencerId !== null && typeof window !== "undefined") {
      window.clearInterval(active.sequencerId);
      active.sequencerId = null;
    }
    if (this.ctx) {
      active.busGain.gain.cancelScheduledValues(this.ctx.currentTime);
      active.busGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.04);
    }
  }

  public resumeRaceAudio(): void {
    this.desiredRacePaused = false;
    if (this.muted) return;
    if (this.raceAudio && this.ctx) {
      this.raceAudio.paused = false;
      this.raceAudio.busGain.gain.cancelScheduledValues(this.ctx.currentTime);
      this.raceAudio.busGain.gain.setTargetAtTime(1.0, this.ctx.currentTime, 0.08);
      this.ensureSequencer(this.raceAudio);
    } else if (this.desiredRaceDiscipline) {
      this.startRaceAudio(this.desiredRaceDiscipline);
    }
  }

  private teardownRaceNodes(): void {
    const active = this.raceAudio;
    if (!active) return;
    this.raceAudio = null;

    if (active.sequencerId !== null && typeof window !== "undefined") {
      window.clearInterval(active.sequencerId);
    }

    const stopNode = (node: OscillatorNode | AudioBufferSourceNode | null) => {
      if (!node) return;
      try {
        node.stop();
        node.disconnect();
      } catch {
        // ignore already-stopped nodes
      }
    };

    if (this.ctx) {
      const now = this.ctx.currentTime;
      try {
        active.busGain.gain.cancelScheduledValues(now);
        active.busGain.gain.setTargetAtTime(0.0001, now, 0.03);
      } catch {
        // ignore closed context
      }
    }

    stopNode(active.engineOscA);
    stopNode(active.engineOscB);
    stopNode(active.windSource);
    try {
      active.engineFilter?.disconnect();
      active.engineGain?.disconnect();
      active.windFilter?.disconnect();
      active.windGain?.disconnect();
      active.busGain.disconnect();
    } catch {
      // ignore disconnect errors
    }
  }

  public stopRaceAudio(): void {
    this.desiredRaceDiscipline = null;
    this.desiredRacePaused = false;
    this.teardownRaceNodes();
  }
}

export const soundFX = new OxyainSoundEngine();
