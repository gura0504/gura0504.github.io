import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  OS_EVENTS,
  emitOsEvent,
  getTheme,
  onOsEvent,
  type MaruShaftTriggerSource,
  type ProjectSummary,
  type ThemeMode,
} from '../../lib/osBus';
import { maruVoice } from '../../lib/maruVoice';
import { synthEngine } from '../../lib/synthEngine';
import { getMaruRank, loadMaruStats, saveMaruStats } from '../../components/interactive/maru/maruState';
import { createInitialGameState, getHudSnapshot, stepGameState } from './engine';
import { renderEndingScene, renderShaftFrame } from './renderer';
import { MARU_GAME_SPRITES, drawPixelGrid } from './sprites';
import {
  FISH_CLEAR_TARGET,
  FIXED_DT,
  GAME_HEIGHT,
  GAME_WIDTH,
  MAX_HP,
  type GameState,
  type HudSnapshot,
  type InputState,
} from './types';

interface MaruShaftOverlayProps {
  active: boolean;
  source: MaruShaftTriggerSource;
  projects: ProjectSummary[];
  onExit: (summary: { floor: number; fish: number; cleared: boolean }) => void;
}

type OverlayStage = 'intro' | 'playing' | 'paused' | 'gameover' | 'clear';

const INITIAL_HUD: HudSnapshot = {
  status: 'playing',
  hp: MAX_HP,
  maxHp: MAX_HP,
  floor: 1,
  fish: 0,
  fishTarget: FISH_CLEAR_TARGET,
  reason: '',
};

export const MaruShaftOverlay: React.FC<MaruShaftOverlayProps> = ({
  active,
  source,
  projects,
  onExit,
}) => {
  const [stage, setStage] = useState<OverlayStage>('intro');
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [bgmOn, setBgmOn] = useState(true);
  const [theme, setTheme] = useState<ThemeMode>(() => getTheme());
  const [showReadyCue, setShowReadyCue] = useState(false);
  const [mobileShelvesActive, setMobileShelvesActive] = useState(false);
  const [mobileShelvesSettled, setMobileShelvesSettled] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const leapCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef<GameState | null>(null);
  const inputRef = useRef<InputState>({ left: false, right: false });
  const bgmOnRef = useRef(true);
  const themeRef = useRef<ThemeMode>(theme);
  const prevSynthRef = useRef<{ wasPlaying: boolean; trackIndex: number } | null>(null);
  const runSavedRef = useRef(false);

  themeRef.current = theme;
  bgmOnRef.current = bgmOn;

  const wasUnlockedOnLaunchRef = useRef(false);

  const projectLabels = {
    first: (projects[0]?.codename ?? 'BRIDGE_COACH').replace(/\.(EXE|SH)$/i, ''),
    second: (projects[1]?.codename ?? 'NEWS_DIGEST').replace(/\.(EXE|SH)$/i, ''),
    third: wasUnlockedOnLaunchRef.current ? 'MARU_SHAFT' : undefined,
  };

  // Keep canvas synced with live Midnight / Zine theme toggles
  useEffect(() => {
    setTheme(getTheme());
    return onOsEvent(OS_EVENTS.THEME_CHANGE, ({ theme: next }) => setTheme(next));
  }, []);

  const restoreSynth = useCallback(() => {
    const prev = prevSynthRef.current;
    if (!prev) return;
    prevSynthRef.current = null;
    synthEngine.setTrack(prev.trackIndex);
    if (prev.wasPlaying) {
      if (!synthEngine.isPlaying()) synthEngine.start();
    } else if (synthEngine.isPlaying()) {
      synthEngine.stop();
    }
    emitOsEvent(OS_EVENTS.SYNTH_STATE, {
      playing: synthEngine.isPlaying(),
      trackIndex: synthEngine.getTrackIndex(),
    });
  }, []);

  const startArcadeBgmIfEnabled = useCallback(() => {
    if (!prevSynthRef.current) {
      prevSynthRef.current = {
        wasPlaying: synthEngine.isPlaying(),
        trackIndex: synthEngine.getTrackIndex(),
      };
    }
    if (bgmOnRef.current && synthEngine.isSfxEnabled()) {
      synthEngine.setTrack(1); // TRK 02: ARCADE (112 BPM)
      if (!synthEngine.isPlaying()) synthEngine.start();
      emitOsEvent(OS_EVENTS.SYNTH_STATE, { playing: true, trackIndex: 1 });
    }
  }, []);

  const startNewRun = useCallback(() => {
    runSavedRef.current = false;
    inputRef.current = { left: false, right: false };
    const next = createInitialGameState(projectLabels);
    stateRef.current = next;
    setHud(getHudSnapshot(next));
    setStage('playing');
    setShowReadyCue(true);
    startArcadeBgmIfEnabled();
    emitOsEvent(OS_EVENTS.MARU_SHAFT_PHASE, { phase: 'playing', floor: 1, fish: 0 });
  }, [projectLabels.first, projectLabels.second, startArcadeBgmIfEnabled]);

  const handleClose = useCallback(() => {
    restoreSynth();
    emitOsEvent(OS_EVENTS.MARU_SHAFT_RESTORE_WINDOWS);
    const snap = stateRef.current;
    const floor = snap?.floor ?? 1;
    const fish = snap?.fishCount ?? 0;
    const cleared = snap?.status === 'clear';
    if (snap && !runSavedRef.current) {
      saveMaruStats({ unlocked: true, bestFloor: floor, bestFish: fish, cleared });
      runSavedRef.current = true;
    }
    emitOsEvent(OS_EVENTS.MARU_SHAFT_PHASE, { phase: 'idle', floor, fish });
    onExit({ floor, fish, cleared });
  }, [onExit, restoreSynth]);

  // Lock page scroll while overlay is active
  useEffect(() => {
    if (!active) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [active]);

  // =========================================================================
  // INTRO CHOREOGRAPHY: Wake-Up Leap + Floating Project Window Rearrangement
  // =========================================================================
  useEffect(() => {
    if (!active) return;
    let cancelled = false;
    let rafId = 0;
    let readyTimer = 0;
    let handoffTimer = 0;
    let settleRaf = 0;

    maruVoice.preloadAll();
    const alreadyUnlocked = loadMaruStats().unlocked;
    wasUnlockedOnLaunchRef.current = alreadyUnlocked;
    saveMaruStats({ unlocked: true });
    setStage('intro');
    emitOsEvent(OS_EVENTS.MARU_SHAFT_PHASE, { phase: 'intro' });

    if (source !== 'pet-combo') {
      maruVoice.playMeow(3, { gain: 0.82, jitter: false });
    }

    const desktopHasWindows = window.innerWidth > 1180;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // If user triggered while scrolled down on desktop, jump smoothly to Hero so real windows rearrange in view
    if (desktopHasWindows && window.scrollY > 120) {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const panelW = Math.min(356, vw - 16);
    const panelH = Math.min(548, vh - 24);
    const panelLeft = Math.round((vw - panelW) / 2);
    const panelTop = Math.round((vh - panelH) / 2);

    // Canvas origin inside the centered shaft dialog (titlebar ~34px + HUD ~34px = ~68px top)
    const canvasScale = (panelW - 4) / GAME_WIDTH;
    const canvasLeft = panelLeft + 2;
    const canvasTop = panelTop + 68;

    // Exact screen coordinates of starting platforms matching createInitialGameState!
    const shelf1 = {
      slug: projects[0]?.slug ?? 'japan-bridge-coach',
      left: Math.round(canvasLeft + 112 * canvasScale),
      top: Math.round(canvasTop + 162 * canvasScale),
      width: Math.round(98 * canvasScale),
    };
    const shelf2 = {
      slug: projects[1]?.slug ?? 'daily-news-bot',
      left: Math.round(canvasLeft + 162 * canvasScale),
      top: Math.round(canvasTop + (162 + 66) * canvasScale),
      width: Math.round(98 * canvasScale),
    };
    const shelfTargets = [shelf1, shelf2];
    if (alreadyUnlocked) {
      shelfTargets.push({
        slug: 'maru-shaft',
        left: Math.round(canvasLeft + 64 * canvasScale),
        top: Math.round(canvasTop + (162 + 132) * canvasScale),
        width: Math.round(98 * canvasScale),
      });
    }

    if (prefersReducedMotion) {
      if (desktopHasWindows) {
        emitOsEvent(OS_EVENTS.MARU_SHAFT_ARRANGE_WINDOWS, {
          targets: shelfTargets,
          hiddenAfterHandoff: true,
        });
      }
      startNewRun();
      return () => {
        emitOsEvent(OS_EVENTS.MARU_SHAFT_RESTORE_WINDOWS);
      };
    }

    if (desktopHasWindows) {
      emitOsEvent(OS_EVENTS.MARU_SHAFT_ARRANGE_WINDOWS, {
        targets: shelfTargets,
        hiddenAfterHandoff: false,
      });
    } else {
      setMobileShelvesActive(true);
      setMobileShelvesSettled(false);
      settleRaf = window.requestAnimationFrame(() => {
        if (!cancelled) setMobileShelvesSettled(true);
      });
    }

    // Animate Maru's parabolic wake-up leap from corner dock onto Platform #1!
    const leapCanvas = leapCanvasRef.current;
    const maruW = desktopHasWindows ? 76 : 57;
    const maruH = desktopHasWindows ? 64 : 48;
    const pxScale = desktopHasWindows ? 4 : 3;

    if (leapCanvas) {
      leapCanvas.width = maruW;
      leapCanvas.height = maruH;
      const lctx = leapCanvas.getContext('2d');
      if (lctx) {
        lctx.clearRect(0, 0, maruW, maruH);
        drawPixelGrid(lctx, MARU_GAME_SPRITES.leap, 0, 0, pxScale);
      }
    }

    const startX = vw - maruW - 22;
    const startY = vh - maruH - 64;
    const endX = Math.round(shelf1.left + (shelf1.width - maruW) / 2);
    const endY = Math.round(shelf1.top - maruH + 4);
    const leapDuration = 760;
    const t0 = performance.now();

    const animateLeap = (now: number) => {
      if (cancelled) return;
      const u = Math.min(1, (now - t0) / leapDuration);
      const easeU = 1 - Math.pow(1 - u, 2.1);
      const x = startX + (endX - startX) * easeU;
      const arc = Math.min(180, vh * 0.24);
      const y = startY + (endY - startY) * easeU - Math.sin(u * Math.PI) * arc;

      if (leapCanvas) {
        leapCanvas.style.transform = `translate3d(${Math.round(x)}px, ${Math.round(y)}px, 0)`;
      }

      if (u < 1) {
        rafId = window.requestAnimationFrame(animateLeap);
      } else {
        // Touchdown on BRIDGE_COACH.EXE!
        maruVoice.playMeow(1, { gain: 0.72, rate: 1.04 });
        if (leapCanvas) {
          const lctx = leapCanvas.getContext('2d');
          if (lctx) {
            lctx.clearRect(0, 0, maruW, maruH);
            drawPixelGrid(lctx, MARU_GAME_SPRITES.idle, 0, pxScale, pxScale); // cute landing squish
          }
        }
        handoffTimer = window.setTimeout(() => {
          if (cancelled) return;
          setMobileShelvesActive(false);
          if (desktopHasWindows) {
            emitOsEvent(OS_EVENTS.MARU_SHAFT_ARRANGE_WINDOWS, {
              targets: shelfTargets,
              hiddenAfterHandoff: true,
            });
          }
          startNewRun();
          readyTimer = window.setTimeout(() => {
            if (!cancelled) setShowReadyCue(false);
          }, 950);
        }, 300);
      }
    };

    rafId = window.requestAnimationFrame(animateLeap);

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
      window.cancelAnimationFrame(settleRaf);
      window.clearTimeout(handoffTimer);
      window.clearTimeout(readyTimer);
    };
  }, [active, source]);

  // =========================================================================
  // FIXED 60Hz PHYSICS & CANVAS RENDER LOOP (Zero React re-renders per frame!)
  // =========================================================================
  useEffect(() => {
    if (!active || stage === 'intro') return;
    let rafId = 0;
    let lastNow = performance.now();
    let accumulator = 0;

    const handleEvents = (state: GameState) => {
      for (const ev of state.events) {
        if (ev === 'spring') {
          synthEngine.playSfx('spring');
          maruVoice.playMeow(2, { gain: 0.6 });
        } else if (ev === 'crumble') {
          synthEngine.playSfx('click');
        } else if (ev === 'fish') {
          synthEngine.playSfx('fish');
        } else if (ev === 'golden-fish') {
          synthEngine.playSfx('golden');
        } else if (ev === 'hurt') {
          synthEngine.playSfx('hurt');
          maruVoice.playMeow(3, { gain: 0.7 });
        } else if (ev === 'gameover') {
          maruVoice.playMeow(3, { gain: 0.65, rate: 0.88, jitter: false });
          saveMaruStats({
            unlocked: true,
            bestFloor: state.floor,
            bestFish: state.fishCount,
          });
          runSavedRef.current = true;
          setStage('gameover');
          emitOsEvent(OS_EVENTS.MARU_SHAFT_PHASE, {
            phase: 'gameover',
            floor: state.floor,
            fish: state.fishCount,
          });
        } else if (ev === 'clear') {
          synthEngine.playSfx('clear');
          maruVoice.playMeow(1, { gain: 0.78, rate: 1.02, jitter: false });
          saveMaruStats({
            unlocked: true,
            bestFloor: state.floor,
            bestFish: FISH_CLEAR_TARGET,
            cleared: true,
          });
          runSavedRef.current = true;
          setStage('clear');
          emitOsEvent(OS_EVENTS.MARU_SHAFT_PHASE, {
            phase: 'clear',
            floor: state.floor,
            fish: FISH_CLEAR_TARGET,
          });
        }
      }
    };

    const tick = (now: number) => {
      const frameDt = Math.min(0.05, Math.max(0, (now - lastNow) / 1000));
      lastNow = now;
      const t = now / 1000;
      const state = stateRef.current;
      const canvas = canvasRef.current;

      if (state && stage === 'playing') {
        accumulator += frameDt;
        const prevHp = state.hp;
        const prevFloor = state.floor;
        const prevFish = state.fishCount;
        const prevStatus = state.status;

        while (accumulator >= FIXED_DT && state.status === 'playing') {
          stepGameState(state, inputRef.current, FIXED_DT);
          handleEvents(state);
          accumulator -= FIXED_DT;
        }

        if (
          state.hp !== prevHp ||
          state.floor !== prevFloor ||
          state.fishCount !== prevFish ||
          state.status !== prevStatus
        ) {
          setHud(getHudSnapshot(state));
        }

        if (state.graceTimer <= 0 && showReadyCue) {
          setShowReadyCue(false);
        }
      }

      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          if (stage === 'clear') {
            renderEndingScene(ctx, GAME_WIDTH, GAME_HEIGHT, t);
          } else if (state) {
            renderShaftFrame(ctx, state, t, themeRef.current);
          }
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [active, stage, showReadyCue]);

  // =========================================================================
  // KEYBOARD CONTROLS (ArrowLeft/Right, A/D, P Pause, R Retry, Esc Exit)
  // =========================================================================
  useEffect(() => {
    if (!active) return;

    const onKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (e.key === 'Escape') {
        e.preventDefault();
        handleClose();
        return;
      }

      if (stage === 'playing' || stage === 'paused') {
        if (key === 'p') {
          e.preventDefault();
          setStage((prev) => (prev === 'playing' ? 'paused' : 'playing'));
          return;
        }
      }

      if (stage === 'gameover' || stage === 'clear') {
        if (key === 'r' || key === 'enter') {
          e.preventDefault();
          startNewRun();
        }
        return;
      }

      if (stage !== 'playing') return;
      if (e.key === 'ArrowLeft' || key === 'a') {
        e.preventDefault();
        inputRef.current.left = true;
      } else if (e.key === 'ArrowRight' || key === 'd') {
        e.preventDefault();
        inputRef.current.right = true;
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (e.key === 'ArrowLeft' || key === 'a') inputRef.current.left = false;
      if (e.key === 'ArrowRight' || key === 'd') inputRef.current.right = false;
    };

    const onBlur = () => {
      inputRef.current.left = false;
      inputRef.current.right = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [active, handleClose, stage, startNewRun]);

  // Ensure synth restores if unmounted unexpectedly
  useEffect(() => {
    return () => {
      restoreSynth();
    };
  }, [restoreSynth]);

  if (!active) return null;

  const toggleBgm = () => {
    const next = !bgmOn;
    setBgmOn(next);
    if (next) {
      synthEngine.setTrack(1);
      if (!synthEngine.isPlaying()) synthEngine.start();
    } else if (synthEngine.isPlaying()) {
      synthEngine.stop();
    }
    emitOsEvent(OS_EVENTS.SYNTH_STATE, {
      playing: synthEngine.isPlaying(),
      trackIndex: synthEngine.getTrackIndex(),
    });
  };

  const savedStats = loadMaruStats();
  const currentRank = getMaruRank(hud.floor, stage === 'clear');

  const bindTouchDir = (dir: 'left' | 'right') => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.preventDefault();
      inputRef.current[dir] = true;
      try {
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      } catch {
        // ignore pointer capture issues on synthetic events
      }
    },
    onPointerUp: () => {
      inputRef.current[dir] = false;
    },
    onPointerCancel: () => {
      inputRef.current[dir] = false;
    },
  });

  return (
    <div
      id="maru-shaft-overlay"
      className={`maru-shaft-backdrop ${stage === 'intro' ? 'maru-shaft-backdrop--intro' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label="MARU_SHAFT.EXE Secret Mini-Game"
    >
      {/* Mobile / Tablet Intro Retro-OS Shelves (glides smoothly from edges before canvas handoff) */}
      {stage === 'intro' && mobileShelvesActive && (
        <div className="maru-intro-shelves" aria-hidden="true">
          <div
            className={`maru-intro-shelf maru-intro-shelf--first ${
              mobileShelvesSettled ? 'maru-intro-shelf--settled' : ''
            }`}
          >
            <span className="maru-intro-led" />
            <span>{projectLabels.first}</span>
          </div>
          <div
            className={`maru-intro-shelf maru-intro-shelf--second ${
              mobileShelvesSettled ? 'maru-intro-shelf--settled' : ''
            }`}
          >
            <span className="maru-intro-led" />
            <span>{projectLabels.second}</span>
          </div>
        </div>
      )}

      {/* Leaping Maru Parabolic Actor during Wake-Up Intro */}
      {stage === 'intro' && (
        <canvas
          ref={leapCanvasRef}
          className="maru-leap-actor pixelated"
          aria-hidden="true"
        />
      )}

      {/* Main Retro-OS NS-SHAFT Game Window */}
      <div
        className={`os-window os-window--active maru-shaft-window ${
          stage === 'intro' ? 'maru-shaft-window--intro-hidden' : ''
        }`}
      >
        <div className="os-window-bar maru-shaft-bar">
          <span className="os-window-title">
            <span className="maru-shaft-star">★</span>
            <span>
              {stage === 'clear' ? (
                <>
                  MARU_SHAFT.EXE<span className="maru-shaft-title-sub"> // 100 FISH CLEAR</span>
                </>
              ) : (
                <>
                  MARU_SHAFT.EXE<span className="maru-shaft-title-sub"> // MARU-OS</span>
                </>
              )}
            </span>
          </span>
          <span className="os-window-controls">
            <button
              type="button"
              className="maru-shaft-tool-btn"
              onClick={toggleBgm}
              aria-pressed={bgmOn}
              title="Toggle TRK 02 Arcade BGM"
            >
              ♪ {bgmOn ? 'ON' : 'OFF'}
            </button>
            {(stage === 'playing' || stage === 'paused') && (
              <button
                type="button"
                className="maru-shaft-tool-btn"
                onClick={() => setStage((s) => (s === 'playing' ? 'paused' : 'playing'))}
                aria-label={stage === 'paused' ? 'Resume game' : 'Pause game'}
              >
                {stage === 'paused' ? '▶' : 'II'}
              </button>
            )}
            <button
              type="button"
              className="os-win-btn os-win-btn--close"
              onClick={handleClose}
              aria-label="Exit MARU_SHAFT.EXE and restore desktop"
            >
              X
            </button>
          </span>
        </div>

        {/* Classic NS-SHAFT HUD Bar: 12-Segment HP + Fish Challenge Counter + Floor */}
        <div className="maru-shaft-hud" aria-live="polite">
          <div className="maru-hp-wrap" aria-label={`Health ${hud.hp} of ${hud.maxHp}`}>
            <span className="maru-hud-label">HP</span>
            <div className="maru-hp-segments">
              {Array.from({ length: hud.maxHp }).map((_, idx) => {
                const filled = idx < hud.hp;
                const level =
                  hud.hp <= 4 ? 'low' : hud.hp <= 7 ? 'mid' : 'high';
                return (
                  <span
                    key={idx}
                    className={`maru-hp-seg ${filled ? `maru-hp-seg--${level}` : ''}`}
                  />
                );
              })}
            </div>
          </div>

          <div className="maru-hud-stats">
            <span className="maru-hud-fish" title="Collect 100 fish in a single run for the secret ending!">
              🐟 {hud.fish}/{hud.fishTarget}
            </span>
            <span className="maru-hud-floor">
              B{String(hud.floor).padStart(2, '0')}F
            </span>
          </div>
        </div>

        {/* 60fps Crisp Pixel Canvas Arena */}
        <div className="maru-shaft-stage">
          <canvas
            ref={canvasRef}
            width={GAME_WIDTH}
            height={GAME_HEIGHT}
            className="maru-shaft-canvas pixelated"
          />

          {/* Brief Ready Cue on Landing */}
          {stage === 'playing' && showReadyCue && (
            <div className="maru-shaft-toast" aria-live="polite">
              <div className="maru-shaft-toast-kicker">MARU-OS AWAKENED!</div>
              <div className="maru-shaft-toast-title">B01F // READY — GO!</div>
              <div className="maru-shaft-toast-sub">← / → or A / D · Eat 100 🐟 in 1 run to clear!</div>
            </div>
          )}

          {/* Pause Overlay */}
          {stage === 'paused' && (
            <div className="maru-shaft-modal">
              <div className="maru-modal-kicker">PROCESS SUSPENDED</div>
              <h3 className="maru-modal-title">PAUSED</h3>
              <p className="maru-modal-sub">
                Floor B{String(hud.floor).padStart(2, '0')}F · {hud.fish}/{hud.fishTarget} 🐟 collected
              </p>
              <div className="maru-modal-actions">
                <button type="button" className="ink-btn" onClick={() => setStage('playing')}>
                  ▶ RESUME
                </button>
                <button type="button" className="ink-btn ink-btn-secondary" onClick={handleClose}>
                  EXIT
                </button>
              </div>
            </div>
          )}

          {/* Game Over Overlay */}
          {stage === 'gameover' && (
            <div className="maru-shaft-modal">
              <div className="maru-modal-kicker">RANK // {currentRank}</div>
              <h3 className="maru-modal-title">
                REACHED B{String(hud.floor).padStart(2, '0')}F
              </h3>
              <p className="maru-modal-sub">
                {hud.reason}
                <br />
                Run: <strong>{hud.fish}/{hud.fishTarget} 🐟</strong> · Best:{' '}
                <strong>B{String(Math.max(savedStats.bestFloor, hud.floor)).padStart(2, '0')}F</strong>
              </p>
              <div className="maru-modal-actions">
                <button type="button" className="ink-btn" onClick={startNewRun}>
                  ↺ RETRY (R)
                </button>
                <button type="button" className="ink-btn ink-btn-secondary" onClick={handleClose}>
                  DESKTOP (ESC)
                </button>
              </div>
            </div>
          )}

          {/* Secret 100-Fish Single-Run Clear Banner (floats cleanly over Option C + Posture 2 canvas!) */}
          {stage === 'clear' && (
            <div className="maru-clear-overlay">
              <div className="maru-clear-banner">
                <div className="maru-clear-kicker">★ 100 / 100 SINGLE-RUN FEAST ★</div>
                <div className="maru-clear-title">GAME CLEAR — MARU IS FULL!</div>
                <div className="maru-clear-sub">
                  Cleared at B{String(hud.floor).padStart(2, '0')}F · HK Rooftop Dawn Unlocked
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer Controls: Touch Thumb Pads while Playing, Victory Bar on Clear */}
        {stage === 'clear' ? (
          <div className="maru-clear-footer">
            <span className="maru-clear-rank">★ LEGENDARY CHONK ★</span>
            <div className="maru-clear-actions">
              <button type="button" className="ink-btn maru-clear-btn" onClick={startNewRun}>
                ↺ PLAY AGAIN
              </button>
              <button type="button" className="maru-mini-btn" onClick={handleClose}>
                EXIT
              </button>
            </div>
          </div>
        ) : (
          <div className="maru-shaft-controls">
            <button
              type="button"
              className="maru-touch-pad"
              {...bindTouchDir('left')}
              aria-label="Move Maru left"
            >
              ◀ LEFT <span className="maru-key-hint">(A / ←)</span>
            </button>
            <button
              type="button"
              className="maru-touch-pad"
              {...bindTouchDir('right')}
              aria-label="Move Maru right"
            >
              RIGHT <span className="maru-key-hint">(D / →)</span> ▶
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default MaruShaftOverlay;
