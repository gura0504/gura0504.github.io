import React, { useEffect, useRef, useState } from 'react';
import { profile } from '../../data/profile';
import {
  OS_EVENTS,
  emitOsEvent,
  getCrt,
  getTheme,
  onOsEvent,
  toggleCrt,
  toggleTheme,
  type HeroWindowTarget,
  type MaruShaftStats,
  type ProjectSummary,
  type ThemeMode,
} from '../../lib/osBus';
import { synthEngine } from '../../lib/synthEngine';
import { DEFAULT_MARU_STATS, loadMaruStats } from './maru/maruState';
import {
  PixelBriefcaseIcon,
  PixelChipIcon,
  PixelDiscIcon,
  PixelDocIcon,
  PixelGamepadIcon,
  PixelHomeIcon,
  PixelTerminalIcon,
  PixelUserIcon,
} from './PixelIcons';

const MARU_WINDOW_SLUG = 'maru-shaft';

interface Props {
  projects: ProjectSummary[];
}

interface FloatingWinState {
  slug: string;
  x: number;
  y: number;
  z: number;
  closed: boolean;
}

interface ArrangedWindowLayout {
  slug: string;
  startLeft: number;
  startTop: number;
  startWidth: number;
  targetLeft: number;
  targetTop: number;
  targetWidth: number;
}

const PHRASES = profile.typewriterPhrases;

function getDefaultDesktopPositions(
  desktopProjects: ProjectSummary[],
  maruUnlocked: boolean
): FloatingWinState[] {
  if (maruUnlocked) {
    // Approved Option B — ZUTOMAYO Overlapping Cascade Stack along right edge
    const base = desktopProjects.map((p, idx) => ({
      slug: p.slug,
      x: idx === 0 ? 2 : -80,
      y: idx === 0 ? -16 : 154,
      z: 26 + idx,
      closed: false,
    }));
    base.push({
      slug: MARU_WINDOW_SLUG,
      x: -10,
      y: 326,
      z: 28,
      closed: false,
    });
    return base;
  }

  return desktopProjects.map((p, idx) => ({
    slug: p.slug,
    x: idx === 0 ? 0 : -64,
    y: idx === 0 ? -4 : 334,
    z: 26 + idx,
    closed: false,
  }));
}

const HeroMaruCoverCanvas: React.FC<{ cleared: boolean; theme: ThemeMode }> = ({ cleared, theme }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    let rafId = 0;

    void import('../../game/maru-shaft/renderer').then(({ renderCartridgeCover }) => {
      if (cancelled) return;
      const draw = (now: number) => {
        if (cancelled) return;
        const canvas = canvasRef.current;
        if (canvas) {
          const ctx = canvas.getContext('2d');
          if (ctx) {
            renderCartridgeCover(ctx, canvas.width, canvas.height, now / 1000, theme, cleared);
          }
        }
        rafId = window.requestAnimationFrame(draw);
      };
      rafId = window.requestAnimationFrame(draw);
    });

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
    };
  }, [cleared, theme]);

  return (
    <canvas
      ref={canvasRef}
      width={272}
      height={144}
      className="hero-win-thumb pixelated hero-maru-thumb"
      aria-label={
        cleared
          ? 'Pixel art scene of Maru sleeping happily on a Hong Kong rooftop at dawn'
          : 'Animated pixel preview of MARU_SHAFT.EXE'
      }
    />
  );
};

export const HeroDesktop: React.FC<Props> = ({ projects }) => {
  const desktopProjects = projects.filter((p) => p.featuredOnDesktop).slice(0, 2);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const winElsRef = useRef<Record<string, HTMLDivElement | null>>({});

  // Live HKT Clock (ZTMY SOUNDS LST ticker tribute)
  const [hktTime, setHktTime] = useState('HKT --:--:--');

  // Typewriter state
  const [phraseIdx, setPhraseIdx] = useState(0);
  const [typed, setTyped] = useState('');
  const [deleting, setDeleting] = useState(false);

  // Synced Theme / CRT / Synth / MARU unlock states (SSR-safe default, hydrated in useEffect)
  const [theme, setThemeState] = useState<ThemeMode>('midnight');
  const [crt, setCrtState] = useState(false);
  const [synthPlaying, setSynthPlaying] = useState(false);
  const [maruStats, setMaruStats] = useState<MaruShaftStats>(DEFAULT_MARU_STATS);

  // Floating Win95 Project Windows (draggable on desktop)
  const [wins, setWins] = useState<FloatingWinState[]>(() =>
    getDefaultDesktopPositions(desktopProjects, false)
  );
  const [activeWin, setActiveWin] = useState<string>(
    desktopProjects[1]?.slug ?? desktopProjects[0]?.slug ?? ''
  );

  // MARU_SHAFT.EXE Intro FLIP Rearrangement State
  const [arrangedMap, setArrangedMap] = useState<Record<string, ArrangedWindowLayout> | null>(null);
  const [arrangedSettled, setArrangedSettled] = useState(false);
  const [arrangedHidden, setArrangedHidden] = useState(false);

  const dragRef = useRef<{
    slug: string;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);

  const mountSecretWindow = (nextStats: MaruShaftStats) => {
    setMaruStats(nextStats);
    if (!nextStats.unlocked) return;
    setWins((prev) => {
      if (prev.some((w) => w.slug === MARU_WINDOW_SLUG)) return prev;
      return getDefaultDesktopPositions(desktopProjects, true);
    });
    setActiveWin(MARU_WINDOW_SLUG);
  };

  // Clock ticker
  useEffect(() => {
    const fmt = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Hong_Kong',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    });
    const updateClock = () => setHktTime(`HKT ${fmt.format(new Date())}`);
    updateClock();
    const id = window.setInterval(updateClock, 1000);
    return () => window.clearInterval(id);
  }, []);

  // Typewriter effect
  useEffect(() => {
    const current = PHRASES[phraseIdx];
    let delay = deleting ? 42 : 78;

    if (!deleting && typed === current) {
      delay = 1900;
    } else if (deleting && typed === '') {
      delay = 320;
    }

    const timer = window.setTimeout(() => {
      if (!deleting && typed === current) {
        setDeleting(true);
      } else if (deleting && typed === '') {
        setDeleting(false);
        setPhraseIdx((prev) => (prev + 1) % PHRASES.length);
      } else if (deleting) {
        setTyped(current.slice(0, typed.length - 1));
      } else {
        setTyped(current.slice(0, typed.length + 1));
      }
    }, delay);

    return () => window.clearTimeout(timer);
  }, [phraseIdx, typed, deleting]);

  // Listen to shared typed OS events + MARU_SHAFT unlock & window rearrangement choreography
  useEffect(() => {
    setThemeState(getTheme());
    setCrtState(getCrt());
    setSynthPlaying(synthEngine.isPlaying());
    mountSecretWindow(loadMaruStats());

    let rafId = 0;

    const unsubs = [
      onOsEvent(OS_EVENTS.THEME_CHANGE, ({ theme: next }) => setThemeState(next)),
      onOsEvent(OS_EVENTS.CRT_CHANGE, ({ crt: next }) => setCrtState(next)),
      onOsEvent(OS_EVENTS.SYNTH_STATE, ({ playing }) => setSynthPlaying(playing)),
      onOsEvent(OS_EVENTS.MARU_SHAFT_STATS, (next) => mountSecretWindow(next)),
      onOsEvent(OS_EVENTS.MARU_SHAFT_ARRANGE_WINDOWS, ({ targets, hiddenAfterHandoff }) => {
        if (hiddenAfterHandoff) {
          setArrangedHidden(true);
          return;
        }

        // Measure current on-screen rects of the live desktop windows for smooth FLIP glide
        const nextMap: Record<string, ArrangedWindowLayout> = {};
        targets.forEach((t: HeroWindowTarget, idx: number) => {
          const el = winElsRef.current[t.slug];
          const rect = el?.getBoundingClientRect();
          nextMap[t.slug] = {
            slug: t.slug,
            startLeft: rect && rect.width > 0 ? Math.round(rect.left) : window.innerWidth - 320 - idx * 48,
            startTop: rect && rect.height > 0 ? Math.round(rect.top) : 104 + idx * 170,
            startWidth: rect && rect.width > 0 ? Math.round(rect.width) : 296,
            targetLeft: t.left,
            targetTop: t.top,
            targetWidth: t.width,
          };
        });

        setArrangedHidden(false);
        setArrangedSettled(false);
        setArrangedMap(nextMap);

        rafId = window.requestAnimationFrame(() => {
          rafId = window.requestAnimationFrame(() => {
            setArrangedSettled(true);
          });
        });
      }),
      onOsEvent(OS_EVENTS.MARU_SHAFT_RESTORE_WINDOWS, () => {
        setArrangedHidden(false);
        setArrangedSettled(false);
        setArrangedMap(null);
      }),
    ];

    return () => {
      window.cancelAnimationFrame(rafId);
      unsubs.forEach((off) => off());
    };
  }, []);

  const bringToFront = (slug: string) => {
    if (arrangedMap) return;
    setActiveWin(slug);
    setWins((prev) => {
      const maxZ = Math.max(...prev.map((w) => w.z), 26);
      return prev.map((w) => (w.slug === slug ? { ...w, z: maxZ + 1 } : w));
    });
  };

  const handleDragStart = (e: React.PointerEvent, slug: string) => {
    if (arrangedMap || window.innerWidth <= 1180) return;
    if ((e.target as HTMLElement).closest('button, a')) return;
    const targetWin = wins.find((w) => w.slug === slug);
    if (!targetWin) return;
    bringToFront(slug);
    dragRef.current = {
      slug,
      startX: e.clientX,
      startY: e.clientY,
      origX: targetWin.x,
      origY: targetWin.y,
    };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handleDragMove = (e: React.PointerEvent) => {
    if (!dragRef.current) return;
    const { slug, startX, startY, origX, origY } = dragRef.current;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    const stageW = stageRef.current?.clientWidth ?? 1000;
    const stageH = stageRef.current?.clientHeight ?? 700;
    const clampedX = Math.max(-stageW + 360, Math.min(24, origX + dx));
    const clampedY = Math.max(-40, Math.min(stageH - 290, origY + dy));

    setWins((prev) =>
      prev.map((w) => (w.slug === slug ? { ...w, x: clampedX, y: clampedY } : w))
    );
  };

  const handleDragEnd = () => {
    dragRef.current = null;
  };

  const closeWindow = (slug: string) => {
    synthEngine.playSfx('click');
    setWins((prev) => prev.map((w) => (w.slug === slug ? { ...w, closed: true } : w)));
  };

  const restoreWindows = () => {
    synthEngine.playSfx('window');
    setWins(getDefaultDesktopPositions(desktopProjects, maruStats.unlocked));
    setActiveWin(maruStats.unlocked ? MARU_WINDOW_SLUG : (desktopProjects[1]?.slug ?? desktopProjects[0]?.slug ?? ''));
  };

  const anyClosed = wins.some((w) => w.closed);
  const maruWinState = wins.find((w) => w.slug === MARU_WINDOW_SLUG);
  const maruArranged = arrangedMap?.[MARU_WINDOW_SLUG] ?? null;
  const showMaruWindow =
    maruStats.unlocked &&
    (arrangedMap ? Boolean(maruArranged) : Boolean(maruWinState && !maruWinState.closed));

  return (
    <section className="hero-desktop" id="top" aria-label="KELVIN.OS Interactive Desktop">
      {/* Obsidian Left Command Rail (Desktop) */}
      <aside className="hero-rail" aria-label="Desktop command rail">
        <div>
          <div className="hero-rail-brand">
            <span className="hero-rail-badge">● KELVIN.OS // v2.8</span>
            <div className="hero-rail-clock" aria-live="off">
              <span>{hktTime}</span>
              <span className="rail-accent-text">HK</span>
            </div>
            <div className="cassette-switch" role="navigation" aria-label="Switch between Side A Work and Side B Life">
              <span className="cassette-side-link cassette-side-link--active-a" aria-current="page">
                ● A: WORK
              </span>
              <a href="/life" className="cassette-side-link">
                ♪ B: LIFE
              </a>
            </div>
          </div>

          <div className="hero-rail-divider hero-rail-divider--spacious" />

          <nav aria-label="Primary sections">
            <ul className="hero-rail-nav">
              <li>
                <a href="#top" className="hero-rail-link">
                  <PixelHomeIcon />
                  <span>TOP</span>
                </a>
              </li>
              <li>
                <a href="#projects" className="hero-rail-link">
                  <PixelGamepadIcon />
                  <span>PROJECTS</span>
                </a>
              </li>
              <li>
                <a href="#experience" className="hero-rail-link">
                  <PixelBriefcaseIcon />
                  <span>EXPERIENCE</span>
                </a>
              </li>
              <li>
                <a href="#skills" className="hero-rail-link">
                  <PixelChipIcon />
                  <span>TECH STACK</span>
                </a>
              </li>
              <li>
                <a href="#about" className="hero-rail-link">
                  <PixelUserIcon />
                  <span>ABOUT</span>
                </a>
              </li>
              <li>
                <a href="/resume" className="hero-rail-link">
                  <PixelDocIcon />
                  <span>RESUME</span>
                </a>
              </li>
            </ul>
          </nav>

          <div className="hero-rail-divider hero-rail-divider--dashed" />

          <a href="/life" className="rail-sideb-link" id="rail-sideb-link">
            <span>♪ SIDE B // LIFE</span>
            <span>→</span>
          </a>

          <div className="hero-rail-divider hero-rail-divider--spacious" />

          <div className="hero-rail-controls">
            <button
              type="button"
              id="rail-terminal-btn"
              className="rail-cmd-btn"
              onClick={() => emitOsEvent(OS_EVENTS.OPEN_TERMINAL)}
            >
              <span className="rail-cmd-label">
                <PixelTerminalIcon size={14} />
                <span>TERMINAL</span>
              </span>
              <span className="rail-cmd-meta">⌘K</span>
            </button>
            <button
              type="button"
              id="rail-theme-btn"
              className="rail-cmd-btn"
              onClick={() => setThemeState(toggleTheme())}
              aria-pressed={theme === 'zine'}
            >
              <span>THEME</span>
              <span className="rail-cmd-meta rail-accent-text">
                {theme === 'midnight' ? 'DARK' : 'ZINE'}
              </span>
            </button>
            <button
              type="button"
              id="rail-crt-btn"
              className="rail-cmd-btn"
              onClick={() => setCrtState(toggleCrt())}
              aria-pressed={crt}
            >
              <span>CRT SCAN</span>
              <span className={`rail-cmd-meta ${crt ? 'rail-accent-text' : ''}`}>
                {crt ? 'ON' : 'OFF'}
              </span>
            </button>
          </div>
        </div>

        <div className="hero-rail-footer">
          <div className="hero-rail-socials">
            <a
              href={profile.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="rail-social-btn"
            >
              GITHUB ↗
            </a>
            <a href={`mailto:${profile.email}`} className="rail-social-btn">
              EMAIL
            </a>
          </div>
          <span>© 2026 {profile.handle.toUpperCase()}</span>
        </div>
      </aside>

      {/* Main Animated Pixel-Art Desk Stage */}
      <div className="hero-stage" ref={stageRef}>
        <div className="hero-bg-pixel pixelated" aria-hidden="true" />
        <div className="hero-bg-scrim" aria-hidden="true" />

        {/* Top Bar: Telemetry + ZUTOMAYO-inspired Rotating Pixel Play Disc */}
        <div className="hero-stage-top">
          <div className="hero-telemetry">
            <span className="hero-telemetry-chip">GURA0504.GITHUB.IO</span>
            <span className="hero-telemetry-chip">HK · 4+ YRS EXP</span>
            <span className="hero-telemetry-chip hero-telemetry-chip--desktop">
              {maruStats.unlocked ? `★ ${projects.length + 1} PORTALS` : `${projects.length} LIVE PORTALS`}
            </span>
          </div>

          <button
            type="button"
            id="hero-play-disc"
            className="play-disc-btn"
            onClick={() => emitOsEvent(OS_EVENTS.TOGGLE_SYNTH)}
            aria-label={synthPlaying ? 'Open KELVIN SOUNDS synth (playing)' : 'Open KELVIN SOUNDS lo-fi synth'}
          >
            <span className={`play-disc-vinyl ${synthPlaying ? 'play-disc-vinyl--spinning' : ''}`}>
              <PixelDiscIcon size={20} />
            </span>
            <span className="play-disc-meta">
              <span className="play-disc-label">KELVIN SOUNDS</span>
              <span className="play-disc-sub">{synthPlaying ? '♪ PLAYING' : 'LO-FI SYNTH'}</span>
            </span>
          </button>
        </div>

        {/* Center Headline */}
        <div className="hero-headline-block">
          <div className="hero-eyebrow">// MIDNIGHT DEVELOPER PORTAL</div>
          <h1 className="hero-title">
            Kelvin Wong
            <span className="hero-title-pixel">WONG HOI HIM · GURA0504</span>
          </h1>
          <p className="hero-typewriter" aria-live="polite">
            &gt; {typed}
            <span className="hero-cursor" aria-hidden="true" />
          </p>
          <p className="hero-summary">{profile.heroSummary}</p>

          <div className="hero-cta-row">
            <a href="#projects" className="ink-btn" id="hero-explore-projects">
              LAUNCH PROJECTS ↓
            </a>
            <button
              type="button"
              className="ink-btn ink-btn-secondary hero-cta-terminal"
              id="hero-open-terminal"
              onClick={() => emitOsEvent(OS_EVENTS.OPEN_TERMINAL)}
            >
              &gt;_ OPEN TERMINAL
            </button>
            <a href="/resume" className="ink-btn ink-btn-secondary hero-cta-resume">
              RESUME
            </a>
          </div>
        </div>

        {/* Draggable Retro-OS Project Dialog Windows (Option B Cascade when MARU_SHAFT.EXE unlocked) */}
        <div className="hero-windows-layer" aria-label="Featured live project shortcuts">
          {desktopProjects.map((project, idx) => {
            const winState = wins.find((w) => w.slug === project.slug);
            const arranged = arrangedMap?.[project.slug] ?? null;
            if (!arranged && (!winState || winState.closed)) return null;
            const isActive = activeWin === project.slug || Boolean(arranged);

            const windowStyle: React.CSSProperties = arranged
              ? {
                  position: 'fixed',
                  left: `${arrangedSettled ? arranged.targetLeft : arranged.startLeft}px`,
                  top: `${arrangedSettled ? arranged.targetTop : arranged.startTop}px`,
                  right: 'auto',
                  width: `${arrangedSettled ? arranged.targetWidth : arranged.startWidth}px`,
                  zIndex: 820 + idx,
                  opacity: arrangedHidden ? 0 : 1,
                }
              : {
                  right: `${28 - (winState?.x ?? 0)}px`,
                  top: `${112 + (winState?.y ?? 0)}px`,
                  zIndex: winState?.z ?? 26 + idx,
                };

            return (
              <div
                key={project.slug}
                ref={(el) => {
                  winElsRef.current[project.slug] = el;
                }}
                className={`os-window hero-float-win ${isActive ? 'os-window--active' : ''} ${
                  arranged ? 'hero-float-win--arranged' : ''
                } ${arranged && arrangedSettled ? 'hero-float-win--shelf' : ''}`}
                style={windowStyle}
                onMouseDown={() => bringToFront(project.slug)}
              >
                <div
                  className="os-window-bar"
                  onPointerDown={(e) => handleDragStart(e, project.slug)}
                  onPointerMove={handleDragMove}
                  onPointerUp={handleDragEnd}
                  title="Drag window"
                >
                  <span className="os-window-title">
                    <span className="rail-accent-text">♥</span>
                    <span>
                      {arranged
                        ? project.codename.replace(/\.(EXE|SH)$/i, '')
                        : `${project.codename} [${project.releaseDate}]`}
                    </span>
                  </span>
                  <span className="os-window-controls">
                    <button
                      type="button"
                      className="os-win-btn os-win-btn--close"
                      onClick={() => closeWindow(project.slug)}
                      aria-label={`Close ${project.title} window`}
                    >
                      X
                    </button>
                  </span>
                </div>

                {!arranged && (
                  <div className="hero-win-body">
                    <img
                      src={project.coverImage}
                      alt={project.coverAlt}
                      className="hero-win-thumb pixelated"
                      loading={idx === 0 ? 'eager' : 'lazy'}
                    />
                    <div className="hero-win-meta">
                      <span>{project.badgeLabel}</span>
                      <span className="hero-win-status">● {project.status}</span>
                    </div>
                    <p className="hero-win-desc">
                      <strong>{project.title}</strong> — {project.subtitle}
                    </p>
                    <div className="hero-win-actions">
                      <a
                        href={project.liveUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="os-bevel-btn os-bevel-btn--primary"
                      >
                        LAUNCH (Y)
                      </a>
                      <a href={`#project-${project.slug}`} className="os-bevel-btn">
                        INFO (N)
                      </a>
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          {/* 3rd Unlocked Secret Floating Window — Option B ZUTOMAYO Cascade */}
          {showMaruWindow && (
            <div
              id="hero-win-maru-shaft"
              ref={(el) => {
                winElsRef.current[MARU_WINDOW_SLUG] = el;
              }}
              className={`os-window hero-float-win hero-float-win--secret ${
                activeWin === MARU_WINDOW_SLUG || Boolean(maruArranged) ? 'os-window--active' : ''
              } ${maruArranged ? 'hero-float-win--arranged' : ''} ${
                maruArranged && arrangedSettled ? 'hero-float-win--shelf' : ''
              }`}
              style={
                maruArranged
                  ? {
                      position: 'fixed',
                      left: `${arrangedSettled ? maruArranged.targetLeft : maruArranged.startLeft}px`,
                      top: `${arrangedSettled ? maruArranged.targetTop : maruArranged.startTop}px`,
                      right: 'auto',
                      width: `${arrangedSettled ? maruArranged.targetWidth : maruArranged.startWidth}px`,
                      zIndex: 822,
                      opacity: arrangedHidden ? 0 : 1,
                    }
                  : {
                      right: `${28 - (maruWinState?.x ?? -10)}px`,
                      top: `${112 + (maruWinState?.y ?? 326)}px`,
                      zIndex: maruWinState?.z ?? 28,
                    }
              }
              onMouseDown={() => bringToFront(MARU_WINDOW_SLUG)}
            >
              <div
                className="os-window-bar"
                onPointerDown={(e) => handleDragStart(e, MARU_WINDOW_SLUG)}
                onPointerMove={handleDragMove}
                onPointerUp={handleDragEnd}
                title="Drag window"
              >
                <span className="os-window-title">
                  <span className="maru-shaft-star">★</span>
                  <span>{maruArranged ? 'MARU_SHAFT' : 'MARU_SHAFT.EXE [SECRET]'}</span>
                </span>
                <span className="os-window-controls">
                  <button
                    type="button"
                    className="os-win-btn os-win-btn--close"
                    onClick={() => closeWindow(MARU_WINDOW_SLUG)}
                    aria-label="Close MARU_SHAFT.EXE window"
                  >
                    X
                  </button>
                </span>
              </div>

              {!maruArranged && (
                <div className="hero-win-body">
                  <div className="hero-maru-cover-wrap">
                    <HeroMaruCoverCanvas cleared={maruStats.cleared} theme={theme} />
                    <span className="hero-maru-badge">
                      {maruStats.cleared ? '★ 100 🐟 CLEAR' : 'SECRET GAME'}
                    </span>
                  </div>
                  <div className="hero-win-meta">
                    <span>
                      BEST B{String(Math.max(1, maruStats.bestFloor)).padStart(2, '0')}F · {maruStats.bestFish} 🐟
                    </span>
                    <span className="hero-win-status">
                      ★ {maruStats.cleared ? 'CLEARED' : 'UNLOCKED'}
                    </span>
                  </div>
                  <p className="hero-win-desc">
                    <strong>MARU-OS Shaft</strong> — NS-SHAFT Mini-Game
                  </p>
                  <div className="hero-win-actions">
                    <button
                      type="button"
                      id="hero-play-maru-win"
                      className="os-bevel-btn os-bevel-btn--secret"
                      onClick={() => emitOsEvent(OS_EVENTS.MARU_SHAFT_LAUNCH, { source: 'cartridge' })}
                    >
                      ▶ PLAY (Y)
                    </button>
                    <a href="#project-maru-shaft" className="os-bevel-btn">
                      INFO (N)
                    </a>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Bottom Stage Strip */}
        <div className="hero-stage-bottom">
          <a href="#projects" className="hero-scroll-cue">
            <span>SCROLL TO LAUNCHPAD</span>
            <span>▼</span>
          </a>

          {anyClosed && !arrangedMap && (
            <button type="button" className="restore-windows-btn" onClick={restoreWindows}>
              ↺ RESTORE WINDOWS
            </button>
          )}
        </div>
      </div>
    </section>
  );
};
