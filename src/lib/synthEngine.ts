// Procedural Web Audio API Midnight Lo-Fi & Chiptune Synth Engine (zero external audio files)

export interface SynthTrack {
  id: number;
  code: string;
  name: string;
  bpm: number;
  bassLine: (number | null)[];
  leadLine: (number | null)[];
  chords: number[][];
  waveform: OscillatorType;
}

export const SYNTH_TRACKS: SynthTrack[] = [
  {
    id: 0,
    code: 'TRK 01',
    name: 'MIDNIGHT',
    bpm: 84,
    // D minor 9 -> Bb maj 7 -> G min 7 -> A7
    bassLine: [73.42, null, null, 73.42, 58.27, null, null, 58.27, 98.0, null, null, 98.0, 110.0, null, 82.41, null],
    leadLine: [587.33, null, 659.25, 698.46, null, 523.25, null, 440.0, 392.0, null, 440.0, 523.25, 440.0, null, 329.63, null],
    chords: [
      [293.66, 349.23, 440.0, 523.25],
      [233.08, 293.66, 349.23, 440.0],
      [196.0, 233.08, 293.66, 349.23],
      [220.0, 277.18, 329.63, 392.0],
    ],
    waveform: 'triangle',
  },
  {
    id: 1,
    code: 'TRK 02',
    name: 'ARCADE',
    bpm: 112,
    bassLine: [146.83, null, 146.83, 174.61, 130.81, null, 130.81, 146.83, 116.54, null, 116.54, 130.81, 110.0, null, 130.81, 164.81],
    leadLine: [587.33, 698.46, 880.0, null, 783.99, 698.46, 523.25, null, 466.16, 587.33, 698.46, 587.33, 659.25, null, 587.33, null],
    chords: [
      [293.66, 349.23, 440.0],
      [261.63, 329.63, 392.0],
      [233.08, 293.66, 349.23],
      [220.0, 261.63, 329.63],
    ],
    waveform: 'square',
  },
  {
    id: 2,
    code: 'TRK 03',
    name: 'HK 2AM',
    bpm: 70,
    bassLine: [110.0, null, null, null, 87.31, null, null, null, 98.0, null, null, null, 82.41, null, null, null],
    leadLine: [440.0, null, 523.25, null, 659.25, null, null, 587.33, 523.25, null, 392.0, null, 329.63, null, 440.0, null],
    chords: [
      [220.0, 261.63, 329.63, 392.0],
      [174.61, 220.0, 261.63, 329.63],
      [196.0, 246.94, 293.66, 392.0],
      [164.81, 220.0, 246.94, 329.63],
    ],
    waveform: 'sine',
  },
];

export const PENTATONIC_PADS = [
  { key: 'A', label: 'D4', freq: 293.66 },
  { key: 'S', label: 'F4', freq: 349.23 },
  { key: 'D', label: 'G4', freq: 392.0 },
  { key: 'F', label: 'A4', freq: 440.0 },
  { key: 'G', label: 'C5', freq: 523.25 },
  { key: 'H', label: 'D5', freq: 587.33 },
  { key: 'J', label: 'F5', freq: 698.46 },
  { key: 'K', label: 'A5', freq: 880.0 },
];

class MidnightSynthEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private timerId: number | null = null;
  private step = 0;
  private trackIndex = 0;
  private volume = 0.28;
  private playing = false;
  private sfxEnabled = true;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume;

      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 64;
      this.analyser.smoothingTimeConstant = 0.78;

      this.masterGain.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public getAudioContext(): AudioContext | null {
    return this.ensureContext();
  }

  public isPlaying() {
    return this.playing;
  }

  public getTrackIndex() {
    return this.trackIndex;
  }

  public getVolume() {
    return this.volume;
  }

  public isSfxEnabled() {
    return this.sfxEnabled;
  }

  public setSfxEnabled(enabled: boolean) {
    this.sfxEnabled = enabled;
  }

  public setVolume(next: number) {
    this.volume = Math.max(0, Math.min(0.8, next));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.03);
    }
  }

  public setTrack(index: number) {
    this.trackIndex = ((index % SYNTH_TRACKS.length) + SYNTH_TRACKS.length) % SYNTH_TRACKS.length;
    this.step = 0;
    if (this.playing) {
      this.stopTimer();
      this.startTimer();
    }
  }

  public getFrequencyData(): Uint8Array {
    if (!this.analyser) return new Uint8Array(16);
    const data = new Uint8Array(this.analyser.frequencyBinCount);
    this.analyser.getByteFrequencyData(data);
    return data;
  }

  public start() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (this.playing) return;
    this.playing = true;
    this.step = 0;
    this.startTimer();
  }

  public stop() {
    this.playing = false;
    this.stopTimer();
  }

  public toggle(): boolean {
    if (this.playing) {
      this.stop();
    } else {
      this.start();
    }
    return this.playing;
  }

  private startTimer() {
    const track = SYNTH_TRACKS[this.trackIndex];
    const stepMs = (60 / track.bpm / 2) * 1000;
    this.tick();
    this.timerId = window.setInterval(() => this.tick(), stepMs);
  }

  private stopTimer() {
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  private tick() {
    if (!this.ctx || !this.masterGain) return;
    const track = SYNTH_TRACKS[this.trackIndex];
    const now = this.ctx.currentTime;
    const idx = this.step % 16;

    // Warm Pad Chord on every 4th step
    if (idx % 4 === 0) {
      const chord = track.chords[Math.floor(idx / 4) % track.chords.length];
      chord.forEach((freq) => {
        this.playVoice(freq, 'triangle', now, 1.05, 0.085, 1100);
      });
    }

    // Bass voice
    const bass = track.bassLine[idx];
    if (bass) {
      this.playVoice(bass, 'triangle', now, 0.36, 0.24, 480);
    }

    // Lead melody voice
    const lead = track.leadLine[idx];
    if (lead) {
      const gain = track.waveform === 'square' ? 0.09 : 0.14;
      this.playVoice(lead, track.waveform, now, 0.28, gain, 1900);
    }

    // Soft lo-fi percussion
    if (idx % 4 === 0) {
      this.playKick(now);
    } else if (idx % 2 === 1) {
      this.playHat(now, idx % 4 === 2 ? 0.045 : 0.024);
    }

    this.step = (this.step + 1) % 16;
  }

  private playVoice(
    freq: number,
    type: OscillatorType,
    startTime: number,
    duration: number,
    peakGain: number,
    filterCutoff: number
  ) {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(filterCutoff, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  private playKick(startTime: number) {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(125, startTime);
    osc.frequency.exponentialRampToValueAtTime(38, startTime + 0.14);

    gain.gain.setValueAtTime(0.32, startTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.18);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(startTime);
    osc.stop(startTime + 0.2);
  }

  private playHat(startTime: number, amp: number) {
    if (!this.ctx || !this.masterGain) return;
    const bufferSize = Math.floor(this.ctx.sampleRate * 0.04);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const channel = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      channel[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.35));
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(5500, startTime);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(amp, startTime);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    noise.start(startTime);
  }

  public playPadNote(freq: number) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.playVoice(freq, 'triangle', now, 0.45, 0.26, 2600);
    this.playVoice(freq * 2, 'sine', now, 0.22, 0.06, 3200);
  }

  public playSfx(kind: 'chirp' | 'click' | 'window' | 'charge' | 'fish' | 'golden' | 'spring' | 'hurt' | 'clear', pitchScale = 1) {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (kind === 'chirp') {
      this.playVoice(660 * pitchScale, 'triangle', now, 0.09, 0.16, 2400);
      this.playVoice(880 * pitchScale, 'triangle', now + 0.07, 0.12, 0.14, 2600);
    } else if (kind === 'charge') {
      this.playVoice(720 * pitchScale, 'square', now, 0.06, 0.07, 2400);
      this.playVoice(1080 * pitchScale, 'triangle', now + 0.04, 0.09, 0.1, 2800);
    } else if (kind === 'spring') {
      this.playVoice(340, 'triangle', now, 0.08, 0.15, 2200);
      this.playVoice(620, 'triangle', now + 0.05, 0.11, 0.14, 2600);
      this.playVoice(920, 'sine', now + 0.09, 0.12, 0.1, 3000);
    } else if (kind === 'fish') {
      this.playVoice(880, 'sine', now, 0.08, 0.15, 3200);
      this.playVoice(1318.5, 'triangle', now + 0.055, 0.13, 0.15, 3400);
    } else if (kind === 'golden') {
      this.playVoice(880, 'triangle', now, 0.08, 0.15, 3400);
      this.playVoice(1174.66, 'triangle', now + 0.06, 0.09, 0.15, 3400);
      this.playVoice(1567.98, 'sine', now + 0.12, 0.16, 0.16, 3600);
    } else if (kind === 'hurt') {
      this.playVoice(240, 'sawtooth', now, 0.12, 0.11, 900);
      this.playVoice(140, 'sawtooth', now + 0.08, 0.14, 0.1, 700);
    } else if (kind === 'clear') {
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
      notes.forEach((freq, idx) => {
        this.playVoice(freq, 'triangle', now + idx * 0.095, 0.28, 0.15, 3400);
      });
    } else if (kind === 'window') {
      this.playVoice(440, 'square', now, 0.06, 0.06, 1800);
      this.playVoice(587.33, 'square', now + 0.05, 0.08, 0.06, 2000);
    } else {
      this.playVoice(520, 'square', now, 0.04, 0.05, 1600);
    }
  }
}

export const synthEngine = new MidnightSynthEngine();
