import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  OS_EVENTS,
  emitOsEvent,
  getTheme,
  onOsEvent,
  type MaruShaftStats,
  type ProjectSummary,
  type ThemeMode,
} from '../../lib/osBus';
import {
  DEFAULT_MARU_STATS,
  MARU_CLEAR_FISH_TARGET,
  getMaruRank,
  loadMaruStats,
} from './maru/maruState';

interface Props {
  projects: ProjectSummary[];
}

const UnlockedMaruCover: React.FC<{ cleared: boolean; theme: ThemeMode }> = ({ cleared, theme }) => {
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
      width={320}
      height={200}
      className="project-cover-img pixelated maru-cart-cover"
      aria-label={
        cleared
          ? 'Pixel art scene of Maru sleeping happily on a Hong Kong rooftop at dawn after eating 100 fish'
          : 'Pixel art preview of MARU_SHAFT.EXE NS-SHAFT mini-game'
      }
    />
  );
};

export const ProjectLaunchpad: React.FC<Props> = ({ projects }) => {
  const categories = useMemo(() => {
    const unique = Array.from(new Set(projects.map((p) => p.category)));
    return ['ALL', ...unique];
  }, [projects]);

  const [selected, setSelected] = useState<string>('ALL');
  const [maruStats, setMaruStats] = useState<MaruShaftStats>(DEFAULT_MARU_STATS);
  const [theme, setTheme] = useState<ThemeMode>('midnight');

  useEffect(() => {
    setMaruStats(loadMaruStats());
    setTheme(getTheme());
    const unsubs = [
      onOsEvent(OS_EVENTS.MARU_SHAFT_STATS, (next) => setMaruStats(next)),
      onOsEvent(OS_EVENTS.THEME_CHANGE, ({ theme: next }) => setTheme(next)),
    ];
    return () => unsubs.forEach((off) => off());
  }, []);

  const visibleProjects = useMemo(() => {
    if (selected === 'ALL') return projects;
    return projects.filter((p) => p.category === selected);
  }, [projects, selected]);

  // Dynamic final cartridge bay — always Slot (projects.length + 1), never bound to Slot 03
  const lastSlotLabel = `Slot ${String(projects.length + 1).padStart(2, '0')}`;
  const showLastCartridge = selected === 'ALL' || (maruStats.unlocked && selected === 'Interactive');
  const rankLabel = getMaruRank(maruStats.bestFloor, maruStats.cleared);

  return (
    <section className="section" id="projects" aria-labelledby="projects-heading">
      <div className="container">
        <div className="section-head">
          <div className="section-head-main">
            <div className="section-kicker-row">
              <span className="section-badge">PROJECT LAUNCHPAD</span>
              <span className="section-index">01 // LIVE PORTALS</span>
            </div>
            <h2 id="projects-heading" className="section-title">
              Interactive Builds &amp; Deployed Apps
            </h2>
            <p className="section-subtitle">
              Select a cartridge below to launch live apps hosted on gura0504.github.io or inspect their source repositories.
            </p>
          </div>

          <div className="filter-bar" role="tablist" aria-label="Filter projects by category">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={selected === cat}
                className={`filter-tab ${selected === cat ? 'filter-tab--active' : ''}`}
                onClick={() => setSelected(cat)}
              >
                {cat.toUpperCase()}
              </button>
            ))}
          </div>
        </div>

        <div className="projects-grid">
          {visibleProjects.map((project) => (
            <article key={project.slug} className="project-card" id={`project-${project.slug}`}>
              <div className="project-meta-row">
                <span>[{project.releaseDate}]</span>
                <span className="status-tag">● {project.status}</span>
              </div>

              {/* ZUTOMAYO /release/ stepped-pixel RPG speech bubble header */}
              <div className="pixel-bubble pixel-bubble--tail">
                <h3 className="project-bubble-title">{project.title}</h3>
                <div className="project-bubble-codename">
                  {project.codename} · {project.subtitle}
                </div>
              </div>

              <div className="project-card-frame">
                <a
                  href={project.liveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="project-cover-wrap"
                  aria-label={`Launch ${project.title}`}
                >
                  <img
                    src={project.coverImage}
                    alt={project.coverAlt}
                    className="project-cover-img pixelated"
                    loading="lazy"
                  />
                  <span className="project-cover-badge">{project.badgeLabel}</span>
                </a>

                <div className="project-body">
                  <p className="project-summary">{project.summary}</p>
                  <ul className="project-highlights">
                    {project.highlights.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                  <div className="tech-tags" aria-label={`Tech stack for ${project.title}`}>
                    {project.stack.map((tech) => (
                      <span key={tech} className="tech-tag">
                        {tech}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="project-actions">
                  <a
                    href={project.liveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="ink-btn"
                  >
                    LAUNCH APP ↗
                  </a>
                  <a
                    href={project.repoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="ink-btn ink-btn-secondary"
                  >
                    SOURCE
                  </a>
                </div>
              </div>
            </article>
          ))}

          {/* Dynamic Last Cartridge Bay — Locked mystery hint until MARU-OS awakens, then unlocks MARU_SHAFT.EXE */}
          {showLastCartridge &&
            (maruStats.unlocked ? (
              <article
                className="project-card project-card--secret"
                id="project-maru-shaft"
                aria-label="Unlocked secret game MARU_SHAFT.EXE"
              >
                <div className="project-meta-row">
                  <span>[{lastSlotLabel.toUpperCase()} · SECRET]</span>
                  <span className="status-tag status-tag--secret">
                    ★ {maruStats.cleared ? 'CLEARED' : 'UNLOCKED'}
                  </span>
                </div>

                <div className="pixel-bubble pixel-bubble--tail">
                  <h3 className="project-bubble-title">MARU_SHAFT.EXE</h3>
                  <div className="project-bubble-codename">
                    MARU-OS SECRET GAME · {rankLabel}
                  </div>
                </div>

                <div className="project-card-frame project-card-frame--secret">
                  <button
                    type="button"
                    className="project-cover-wrap maru-cover-trigger"
                    onClick={() => emitOsEvent(OS_EVENTS.MARU_SHAFT_LAUNCH, { source: 'cartridge' })}
                    aria-label="Play MARU_SHAFT.EXE"
                  >
                    <UnlockedMaruCover cleared={maruStats.cleared} theme={theme} />
                    <span className="project-cover-badge">
                      {maruStats.cleared ? '★ 100 🐟 CLEAR' : 'EASTER EGG'}
                    </span>
                  </button>

                  <div className="project-body">
                    <p className="project-summary">
                      Hidden NS-SHAFT arcade descent starring Maru! Dodge ceiling spikes, ride Retro-OS conveyors, and eat{' '}
                      {MARU_CLEAR_FISH_TARGET} fish treats in a single run to unlock the Hong Kong rooftop dawn ending.
                    </p>
                    <div className="maru-cart-stats">
                      <span className="maru-cart-pill">
                        BEST FLOOR: B{String(Math.max(1, maruStats.bestFloor)).padStart(2, '0')}F
                      </span>
                      <span className="maru-cart-pill">
                        BEST RUN: {maruStats.bestFish}/{MARU_CLEAR_FISH_TARGET} 🐟
                      </span>
                    </div>
                    <div className="tech-tags" aria-label="Tech stack for MARU_SHAFT.EXE">
                      <span className="tech-tag">Canvas 2D</span>
                      <span className="tech-tag">Fixed 60Hz</span>
                      <span className="tech-tag">Web Audio API</span>
                      <span className="tech-tag">Real Maru Voice</span>
                    </div>
                  </div>

                  <div className="project-actions">
                    <button
                      type="button"
                      className="ink-btn"
                      id="cartridge-play-maru"
                      onClick={() => emitOsEvent(OS_EVENTS.MARU_SHAFT_LAUNCH, { source: 'cartridge' })}
                    >
                      ▶ PLAY MARU
                    </button>
                    <button
                      type="button"
                      className="ink-btn ink-btn-secondary"
                      onClick={() => emitOsEvent(OS_EVENTS.RUN_COMMAND, { command: 'ls -a' })}
                    >
                      &gt;_ LS -A
                    </button>
                  </div>
                </div>
              </article>
            ) : (
              <aside className="project-card project-card--standby" aria-label="Mystery last project slot">
                <div className="project-meta-row">
                  <span>[{lastSlotLabel.toUpperCase()} · NEXT.BUILD]</span>
                  <span className="status-tag status-tag--dormant">SIGNAL: DORMANT</span>
                </div>

                <div className="pixel-bubble pixel-bubble--tail pixel-bubble--standby">
                  <h3 className="project-bubble-title">{lastSlotLabel} // Incoming</h3>
                  <div className="project-bubble-codename">CARTRIDGE_READY · ??? DETECTED</div>
                </div>

                <div className="project-slot-empty">
                  <div className="slot-empty-visual">
                    <span className="slot-signal-title">[ ? ? ? SIGNAL DETECTED ]</span>
                    <span className="slot-signal-clue">
                      “Rumor says petting the corner tabby rapidly wakes a hidden process…”
                    </span>
                    <span className="slot-signal-cmd">or run `ls -a` in terminal</span>
                  </div>

                  <p className="project-summary">
                    Built on Astro Content Collections—future project cartridges mount ahead of this mystery final bay.
                  </p>

                  <button
                    type="button"
                    className="ink-btn ink-btn-secondary"
                    onClick={() => emitOsEvent(OS_EVENTS.RUN_COMMAND, { command: 'ls -a' })}
                  >
                    &gt;_ INSPECT VIA TERMINAL
                  </button>
                </div>
              </aside>
            ))}
        </div>
      </div>
    </section>
  );
};
