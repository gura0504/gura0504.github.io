import React, { useEffect, useRef, useState } from 'react';
import { OS_EVENTS, emitOsEvent } from '../../../lib/osBus';
import { PENTATONIC_PADS, SYNTH_TRACKS, synthEngine } from '../../../lib/synthEngine';
import { useDraggable } from '../../../lib/useDraggable';
import { PixelDiscIcon } from '../PixelIcons';

interface SynthWindowProps {
  open: boolean;
  isPlaying: boolean;
  trackIndex: number;
  onClose: () => void;
  onPlayingChange: (playing: boolean) => void;
  onTrackChange: (idx: number) => void;
}

export const SynthWindow: React.FC<SynthWindowProps> = ({
  open,
  isPlaying,
  trackIndex,
  onClose,
  onPlayingChange,
  onTrackChange,
}) => {
  const [volume, setVolume] = useState(synthEngine.getVolume());
  const [sfxOn, setSfxOn] = useState(synthEngine.isSfxEnabled());
  const [litPad, setLitPad] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const { pos, dragHandlers } = useDraggable({
    initialX: 64,
    initialY: 110,
    invertX: true,
    getBounds: () => ({
      minX: 12,
      maxX: Math.max(12, window.innerWidth - 340),
      minY: 64,
      maxY: Math.max(64, window.innerHeight - 220),
    }),
  });

  // Synth Spectrum Visualizer Animation Loop
  useEffect(() => {
    if (!open) return;
    let rafId = 0;

    const renderFrame = () => {
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const w = canvas.width;
          const h = canvas.height;
          ctx.fillStyle = '#05070b';
          ctx.fillRect(0, 0, w, h);

          ctx.fillStyle = 'rgba(45, 212, 191, 0.08)';
          for (let y = 0; y < h; y += 4) {
            ctx.fillRect(0, y, w, 1);
          }

          const freq = synthEngine.getFrequencyData();
          const barCount = 20;
          const gap = 4;
          const barW = Math.floor((w - gap * (barCount + 1)) / barCount);

          for (let i = 0; i < barCount; i++) {
            const rawVal = freq[i] ?? 0;
            const idleFloor = isPlaying ? 10 : 4;
            const barH = Math.max(idleFloor, Math.round((rawVal / 255) * (h - 14)));
            const x = gap + i * (barW + gap);
            const y = h - barH - 4;

            ctx.fillStyle = i > 14 ? '#f43f5e' : i > 9 ? '#f59e0b' : '#34d399';
            for (let by = h - 6; by > y; by -= 5) {
              ctx.fillRect(x, by - 3, barW, 3);
            }
          }
        }
      }
      rafId = window.requestAnimationFrame(renderFrame);
    };

    rafId = window.requestAnimationFrame(renderFrame);
    return () => window.cancelAnimationFrame(rafId);
  }, [open, isPlaying]);

  // Playable keyboard pads when synth window is open and inputs aren't focused
  useEffect(() => {
    if (!open) return;
    const onPadKey = (e: KeyboardEvent) => {
      const activeTag = document.activeElement?.tagName;
      if (activeTag === 'INPUT' || activeTag === 'TEXTAREA') return;
      const pad = PENTATONIC_PADS.find((p) => p.key === e.key.toUpperCase());
      if (pad) {
        synthEngine.playPadNote(pad.freq);
        setLitPad(pad.key);
        window.setTimeout(() => setLitPad(null), 160);
      }
    };
    window.addEventListener('keydown', onPadKey);
    return () => window.removeEventListener('keydown', onPadKey);
  }, [open]);

  if (!open) return null;

  const handleTogglePlay = () => {
    const next = synthEngine.toggle();
    onPlayingChange(next);
    emitOsEvent(OS_EVENTS.SYNTH_STATE, { playing: next, trackIndex });
  };

  const handleSelectTrack = (idx: number) => {
    onTrackChange(idx);
    synthEngine.setTrack(idx);
    if (!synthEngine.isPlaying()) {
      synthEngine.start();
      onPlayingChange(true);
      emitOsEvent(OS_EVENTS.SYNTH_STATE, { playing: true, trackIndex: idx });
    }
  };

  return (
    <div
      id="kelvin-sounds-synth"
      role="dialog"
      aria-label="KELVIN SOUNDS Lo-Fi Chiptune Synth"
      className="os-window os-window--active synth-window"
      style={{ right: `${pos.x}px`, top: `${pos.y}px` }}
    >
      <div className="os-window-bar" {...dragHandlers}>
        <span className="os-window-title">
          <PixelDiscIcon size={14} />
          <span>KELVIN SOUNDS // MIDNIGHT DECK</span>
        </span>
        <span className="os-window-controls">
          <button
            type="button"
            className="os-win-btn os-win-btn--close"
            onClick={onClose}
            aria-label="Close synth deck"
          >
            X
          </button>
        </span>
      </div>

      <div className="synth-body">
        <div className="synth-header-strip">
          <span>WEB AUDIO PROCEDURAL SYNTH</span>
          <span>{SYNTH_TRACKS[trackIndex].bpm} BPM</span>
        </div>

        <span className="spectrum-bar" aria-hidden="true" />

        <canvas
          ref={canvasRef}
          width={360}
          height={76}
          className="synth-viz-canvas"
          aria-label="Live audio spectrum visualizer"
        />

        <div className="synth-tracks" role="group" aria-label="Select lo-fi track">
          {SYNTH_TRACKS.map((trk, idx) => (
            <button
              key={trk.id}
              type="button"
              className={`synth-track-btn ${trackIndex === idx ? 'synth-track-btn--active' : ''}`}
              onClick={() => handleSelectTrack(idx)}
            >
              <div>{trk.code}</div>
              <div className="synth-track-sub">{trk.name}</div>
            </button>
          ))}
        </div>

        <div className="synth-transport">
          <button
            type="button"
            id="synth-play-toggle"
            className="ink-btn synth-play-btn"
            onClick={handleTogglePlay}
          >
            {isPlaying ? '■ STOP' : '▶ PLAY'}
          </button>

          <label className="synth-volume">
            <span>VOL</span>
            <input
              type="range"
              min={0}
              max={0.6}
              step={0.02}
              value={volume}
              onChange={(e) => {
                const v = Number(e.target.value);
                setVolume(v);
                synthEngine.setVolume(v);
              }}
              aria-label="Synth volume"
            />
          </label>

          <button
            type="button"
            className="maru-mini-btn synth-sfx-btn"
            onClick={() => {
              const next = !sfxOn;
              setSfxOn(next);
              synthEngine.setSfxEnabled(next);
            }}
          >
            SFX:{sfxOn ? 'ON' : 'OFF'}
          </button>
        </div>

        <div>
          <div className="synth-pads-head">
            <span>PENTATONIC JAM PADS</span>
            <span className="synth-hint-desktop">CLICK OR KEYS [A-K]</span>
            <span className="synth-hint-mobile">TAP PADS TO JAM</span>
          </div>
          <div className="synth-pads">
            {PENTATONIC_PADS.map((pad) => (
              <button
                key={pad.key}
                type="button"
                className={`synth-pad ${litPad === pad.key ? 'synth-pad--lit' : ''}`}
                onClick={() => {
                  synthEngine.playPadNote(pad.freq);
                  setLitPad(pad.key);
                  window.setTimeout(() => setLitPad(null), 150);
                }}
                aria-label={`Play note ${pad.label}`}
              >
                <strong>{pad.key}</strong>
                <span className="synth-pad-note">{pad.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
