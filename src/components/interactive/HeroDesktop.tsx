import React, { useEffect, useRef, useState } from 'react';
import { profile } from '../../data/profile';
import {
  OS_EVENTS,
  emitOsEvent,
  getCrt,
  getTheme,
  toggleCrt,
  toggleTheme,
  type ProjectSummary,
  type ThemeMode,
} from '../../lib/osBus';
import { synthEngine } from '../../lib/synthEngine';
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

const PHRASES = profile.typewriterPhrases;

export const HeroDesktop: React.FC<Props> = ({ projects }) => {
  const desktopProjects = projects.filter((p) => p.featuredOnDesktop).slice(0, 2);
  const stageRef = useRef<HTMLDivElement | null>(null);

  // Live HKT Clock (ZTMY SOUNDS LST ticker tribute)
  const [hktTime, setHktTime] = useState('HKT --:--:--');

  // Typewriter state
  const [phraseIdx, setPhraseIdx] = useState(0);
  const [typed, setTyped] = useState('');
  const [deleting, setDeleting] = useState(false);

  // Synced Theme / CRT / Synth states
  const [theme, setThemeState] = useState<ThemeMode>('midnight');
  const [crt, setCrtState] = useState(false);
  const [synthPlaying, setSynthPlaying] = useState(false);

  // Floating Win95 Project Windows (draggable on desktop)
  const [wins, setWins] = useState<FloatingWinState[]>(() =>
    desktopProjects.map((p, idx) => ({
      slug: p.slug,
      x: idx === 0 ? 0 : -64,
      y: idx === 0 ? -4 : 334,
      z: 26 + idx,
      closed: false,
    }))
  );
  const [activeWin, setActiveWin] = useState<string>(desktopProjects[1]?.slug ?? desktopProjects[0]?.slug ?? '');
  const dragRef = useRef<{
    slug: string;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);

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

  // Listen to shared OS events
  useEffect(() => {
    setThemeState(getTheme());
    setCrtState(getCrt());
    setSynthPlaying(synthEngine.isPlaying());

    const onTheme = (e: Event) => {
      const detail = (e as CustomEvent<{ theme: ThemeMode }>).detail;
      if (detail?.theme) setThemeState(detail.theme);
    };
    const onCrt = (e: Event) => {
      const detail = (e as CustomEvent<{ crt: boolean }>).detail;
      if (typeof detail?.crt === 'boolean') setCrtState(detail.crt);
    };
    const onSynth = (e: Event) => {
      const detail = (e as CustomEvent<{ playing: boolean }>).detail;
      if (typeof detail?.playing === 'boolean') setSynthPlaying(detail.playing);
    };

    window.addEventListener(OS_EVENTS.THEME_CHANGE, onTheme);
    window.addEventListener(OS_EVENTS.CRT_CHANGE, onCrt);
    window.addEventListener(OS_EVENTS.SYNTH_STATE, onSynth);
    return () => {
      window.removeEventListener(OS_EVENTS.THEME_CHANGE, onTheme);
      window.removeEventListener(OS_EVENTS.CRT_CHANGE, onCrt);
      window.removeEventListener(OS_EVENTS.SYNTH_STATE, onSynth);
    };
  }, []);

  const bringToFront = (slug: string) => {
    setActiveWin(slug);
    setWins((prev) => {
      const maxZ = Math.max(...prev.map((w) => w.z), 26);
      return prev.map((w) => (w.slug === slug ? { ...w, z: maxZ + 1 } : w));
    });
  };

  const handleDragStart = (e: React.PointerEvent, slug: string) => {
    if (window.innerWidth <= 1180) return;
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
    setWins((prev) =>
      prev.map((w, idx) => ({
        ...w,
        closed: false,
        x: idx === 0 ? 0 : -64,
        y: idx === 0 ? -4 : 334,
        z: 26 + idx,
      }))
    );
  };

  const anyClosed = wins.some((w) => w.closed);

  return (
    <section className="hero-desktop" id="top" aria-label="KELVIN.OS Interactive Desktop">
      {/* Obsidian Left Command Rail (Desktop) */}
      <aside className="hero-rail" aria-label="Desktop command rail">
        <div>
          <div className="hero-rail-brand">
            <span className="hero-rail-badge">● KELVIN.OS // v2.6</span>
            <div className="hero-rail-clock" aria-live="off">
              <span>{hktTime}</span>
              <span style={{ color: '#34d399' }}>HK</span>
            </div>
          </div>

          <div className="hero-rail-divider" style={{ marginBlock: '1rem' }} />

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

          <div className="hero-rail-divider" style={{ marginBlock: '1rem' }} />

          <div className="hero-rail-controls">
            <button
              type="button"
              id="rail-terminal-btn"
              className="rail-cmd-btn"
              onClick={() => emitOsEvent(OS_EVENTS.OPEN_TERMINAL)}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
                <PixelTerminalIcon size={14} />
                <span>TERMINAL</span>
              </span>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', opacity: 0.7 }}>⌘K</span>
            </button>
            <button
              type="button"
              id="rail-theme-btn"
              className="rail-cmd-btn"
              onClick={() => setThemeState(toggleTheme())}
              aria-pressed={theme === 'zine'}
            >
              <span>THEME</span>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: '#34d399' }}>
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
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: crt ? '#34d399' : '#828ea3' }}>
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
            <span className="hero-telemetry-chip hero-telemetry-chip--desktop">2 LIVE PORTALS</span>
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
              className="ink-btn ink-btn-secondary"
              id="hero-open-terminal"
              style={{ background: 'rgba(10, 12, 16, 0.86)', color: '#f3f1ea', borderColor: '#e6e3da' }}
              onClick={() => emitOsEvent(OS_EVENTS.OPEN_TERMINAL)}
            >
              &gt;_ OPEN TERMINAL
            </button>
            <a
              href="/resume"
              className="ink-btn ink-btn-secondary"
              style={{ background: 'rgba(230, 227, 218, 0.92)', color: '#0a0c10', borderColor: '#0a0c10' }}
            >
              RESUME
            </a>
          </div>
        </div>

        {/* Draggable Retro-OS Project Dialog Windows (ZUTOMAYO Hero Signature) */}
        <div className="hero-windows-layer" aria-label="Featured live project shortcuts">
          {desktopProjects.map((project, idx) => {
            const winState = wins.find((w) => w.slug === project.slug);
            if (!winState || winState.closed) return null;
            const isActive = activeWin === project.slug;

            return (
              <div
                key={project.slug}
                className={`os-window hero-float-win ${isActive ? 'os-window--active' : ''}`}
                style={{
                  right: `${28 - winState.x}px`,
                  top: `${112 + winState.y}px`,
                  zIndex: winState.z,
                }}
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
                    <span style={{ color: '#34d399' }}>♥</span>
                    <span>
                      {project.codename} [{project.releaseDate}]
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

                <div className="hero-win-body">
                  <img
                    src={project.coverImage}
                    alt={project.coverAlt}
                    className="hero-win-thumb pixelated"
                    loading={idx === 0 ? 'eager' : 'lazy'}
                  />
                  <div className="hero-win-meta">
                    <span>{project.badgeLabel}</span>
                    <span style={{ color: '#047857', fontWeight: 700 }}>● {project.status}</span>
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
              </div>
            );
          })}
        </div>

        {/* Bottom Stage Strip */}
        <div className="hero-stage-bottom">
          <a href="#projects" className="hero-scroll-cue">
            <span>SCROLL TO LAUNCHPAD</span>
            <span>▼</span>
          </a>

          {anyClosed && (
            <button
              type="button"
              className="restore-windows-btn"
              onClick={restoreWindows}
            >
              ↺ RESTORE WINDOWS
            </button>
          )}
        </div>
      </div>
    </section>
  );
};
