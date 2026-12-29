import React, { useMemo, useState } from 'react';
import type { ProjectSummary } from '../../lib/osBus';
import { OS_EVENTS, emitOsEvent } from '../../lib/osBus';

interface Props {
  projects: ProjectSummary[];
}

export const ProjectLaunchpad: React.FC<Props> = ({ projects }) => {
  const categories = useMemo(() => {
    const unique = Array.from(new Set(projects.map((p) => p.category)));
    return ['ALL', ...unique];
  }, [projects]);

  const [selected, setSelected] = useState<string>('ALL');

  const visibleProjects = useMemo(() => {
    if (selected === 'ALL') return projects;
    return projects.filter((p) => p.category === selected);
  }, [projects, selected]);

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

          {/* Future-ready Slot 03 Cartridge Card when viewing ALL */}
          {selected === 'ALL' && (
            <aside className="project-card project-card--standby" aria-label="Upcoming project slot">
              <div className="project-meta-row">
                <span>[NEXT.BUILD]</span>
                <span className="status-tag" style={{ opacity: 0.72 }}>
                  STANDBY
                </span>
              </div>

              <div className="pixel-bubble pixel-bubble--tail" style={{ opacity: 0.88 }}>
                <h3 className="project-bubble-title">Slot 03 // Incoming</h3>
                <div className="project-bubble-codename">CARTRIDGE_READY · OPEN BAY</div>
              </div>

              <div className="project-slot-empty">
                <div className="slot-empty-visual">
                  <span style={{ fontSize: '1.15rem', letterSpacing: '0.1em' }}>[ INSERT CARTRIDGE ]</span>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem' }}>
                    src/content/projects/*.json
                  </span>
                </div>

                <p className="project-summary">
                  Built on Astro Content Collections—dropping a single JSON cartridge into this repo automatically deploys a new portal card and CLI shortcut here.
                </p>

                <button
                  type="button"
                  className="ink-btn ink-btn-secondary"
                  onClick={() => emitOsEvent(OS_EVENTS.RUN_COMMAND, { command: 'ls' })}
                >
                  &gt;_ INSPECT VIA TERMINAL
                </button>
              </div>
            </aside>
          )}
        </div>
      </div>
    </section>
  );
};
