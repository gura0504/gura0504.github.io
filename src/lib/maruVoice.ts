import { synthEngine } from './synthEngine';

export type MeowVariant = 1 | 2 | 3;

const MEOW_URLS: Record<MeowVariant, string> = {
  1: '/assets/audio/maru-meow-1.mp3',
  2: '/assets/audio/maru-meow-2.mp3',
  3: '/assets/audio/maru-meow-3.mp3',
};

/**
 * Zero-latency Web Audio API sampler for Maru's real recorded meows.
 * Shares AudioContext & SFX mute state with `synthEngine` and lazy-decodes
 * clips on first user interaction (0 KB downloaded until Maru is petted or played).
 */
class MaruVoiceSampler {
  private buffers = new Map<MeowVariant, AudioBuffer>();
  private inflight = new Map<MeowVariant, Promise<AudioBuffer | null>>();
  private preloaded = false;

  public preloadAll(): void {
    if (this.preloaded || typeof window === 'undefined') return;
    this.preloaded = true;
    void this.loadBuffer(1);
    void this.loadBuffer(2);
    void this.loadBuffer(3);
  }

  private async loadBuffer(variant: MeowVariant): Promise<AudioBuffer | null> {
    const existing = this.buffers.get(variant);
    if (existing) return existing;

    const pending = this.inflight.get(variant);
    if (pending) return pending;

    const promise = (async () => {
      try {
        const ctx = synthEngine.getAudioContext();
        if (!ctx) return null;
        const res = await fetch(MEOW_URLS[variant]);
        if (!res.ok) return null;
        const arr = await res.arrayBuffer();
        const decoded = await ctx.decodeAudioData(arr);
        this.buffers.set(variant, decoded);
        return decoded;
      } catch {
        return null;
      } finally {
        this.inflight.delete(variant);
      }
    })();

    this.inflight.set(variant, promise);
    return promise;
  }

  public playMeow(variant: MeowVariant, options?: { gain?: number; rate?: number; jitter?: boolean }): void {
    if (!synthEngine.isSfxEnabled()) return;
    const ctx = synthEngine.getAudioContext();
    if (!ctx) return;

    const cached = this.buffers.get(variant);
    if (cached) {
      this.triggerBuffer(ctx, cached, options);
      return;
    }

    // First-time load: decode then play immediately (or fall back to chirp if offline)
    void this.loadBuffer(variant).then((buf) => {
      if (buf && synthEngine.isSfxEnabled()) {
        this.triggerBuffer(ctx, buf, options);
      } else if (synthEngine.isSfxEnabled()) {
        synthEngine.playSfx('chirp');
      }
    });
  }

  private triggerBuffer(
    ctx: AudioContext,
    buffer: AudioBuffer,
    options?: { gain?: number; rate?: number; jitter?: boolean }
  ): void {
    try {
      const src = ctx.createBufferSource();
      const gainNode = ctx.createGain();

      src.buffer = buffer;
      const baseRate = options?.rate ?? 1;
      const jitter = options?.jitter === false ? 0 : (Math.random() - 0.5) * 0.06;
      src.playbackRate.value = Math.max(0.75, Math.min(1.25, baseRate + jitter));

      gainNode.gain.value = options?.gain ?? 0.72;
      src.connect(gainNode);
      gainNode.connect(ctx.destination);
      src.start(0);
    } catch {
      // Ignore playback errors in restricted autoplay contexts
    }
  }
}

export const maruVoice = new MaruVoiceSampler();
