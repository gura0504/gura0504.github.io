import React, { useEffect, useState } from 'react';
import { hobbyModules, sideBMeta, type HobbyModuleId } from '../../../data/life';
import {
  OS_EVENTS,
  getCrt,
  getTheme,
  onOsEvent,
  toggleCrt,
  toggleTheme,
  type ThemeMode,
} from '../../../lib/osBus';
import { LivePosterViewer } from './LivePosterViewer';
import type { LiveYearArchive } from './liveArchiveUtils';

interface LifeHubProps {
  liveArchives: LiveYearArchive[];
}

export const LifeHub: React.FC<LifeHubProps> = ({ liveArchives }) => {
  const [activeTab, setActiveTab] = useState<HobbyModuleId>('live');
  const [theme, setThemeState] = useState<ThemeMode>('midnight');
  const [crt, setCrtState] = useState(false);

  useEffect(() => {
    setThemeState(getTheme());
    setCrtState(getCrt());
    const unsubs = [
      onOsEvent(OS_EVENTS.THEME_CHANGE, ({ theme: next }) => setThemeState(next)),
      onOsEvent(OS_EVENTS.CRT_CHANGE, ({ crt: next }) => setCrtState(next)),
    ];
    return () => unsubs.forEach((off) => off());
  }, []);

  const currentModule = hobbyModules.find((m) => m.id === activeTab) ?? hobbyModules[0];

  return (
    <div className="life-shell">
      {/* Side B Top Navigation Bar */}
      <header className="life-topbar no-print" aria-label="Side B navigation">
        <div className="life-topbar-inner">
          <div className="life-topbar-left">
            <a href="/" className="life-back-btn">
              ← SIDE A <span className="life-back-sub">(WORK)</span>
            </a>
            <a href="/life" className="brand-mark life-brand">
              KELVIN<span className="brand-mark-accent">.OS</span>
            </a>
            <span className="life-side-badge">SIDE B // LIFE</span>
          </div>

          <div className="life-topbar-right">
            <div className="cassette-switch cassette-switch--nav" role="navigation" aria-label="Switch between Side A Work and Side B Life">
              <a href="/" className="cassette-side-link">
                A: WORK
              </a>
              <span className="cassette-side-link cassette-side-link--active-b" aria-current="page">
                ● B: LIFE
              </span>
            </div>

            <button
              type="button"
              id="life-theme-toggle"
              className="nav-tool-btn"
              onClick={() => setThemeState(toggleTheme())}
              aria-pressed={theme === 'zine'}
            >
              {theme === 'midnight' ? 'ZINE' : 'DARK'}
            </button>

            <button
              type="button"
              id="life-crt-toggle"
              className="nav-tool-btn life-crt-btn"
              onClick={() => setCrtState(toggleCrt())}
              aria-pressed={crt}
            >
              CRT:{crt ? 'ON' : 'OFF'}
            </button>
          </div>
        </div>
      </header>

      <span className="spectrum-bar no-print" aria-hidden="true" />

      <main id="main-content" className="container life-main">
        {/* Side B Header & Scalable Hobby Directory Tabs */}
        <section className="life-head no-print" aria-labelledby="life-heading">
          <div className="life-head-copy">
            <div className="section-kicker-row">
              <span className="section-badge">{sideBMeta.badge}</span>
              <span className="section-index">{sideBMeta.kicker}</span>
            </div>
            <h1 id="life-heading" className="section-title">
              {sideBMeta.title}
            </h1>
            <p className="section-subtitle">{sideBMeta.subtitle}</p>
          </div>

          <nav className="life-tabs" role="tablist" aria-label="Personal hobby logs">
            {hobbyModules.map((mod) => {
              const selected = activeTab === mod.id;
              return (
                <button
                  key={mod.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  className={`life-tab ${selected ? 'life-tab--active' : ''} ${
                    mod.status === 'PLANNED' ? 'life-tab--planned' : ''
                  }`}
                  onClick={() => setActiveTab(mod.id)}
                >
                  <span className="life-tab-code">{mod.code}.</span>
                  <span>{mod.label}</span>
                  {mod.status === 'PLANNED' && <span className="life-tab-soon">SOON</span>}
                </button>
              );
            })}
          </nav>
        </section>

        {/* Active Hobby Module */}
        {activeTab === 'live' ? (
          <LivePosterViewer archives={liveArchives} />
        ) : (
          <section className="life-planned-bay" aria-label={`${currentModule.label} planned module`}>
            <div className="life-planned-code">
              [{currentModule.code} // {currentModule.label} · BAY READY]
            </div>
            <h2 className="life-planned-title">{currentModule.tagline}</h2>
            <p className="life-planned-desc">{currentModule.description}</p>
            <div className="life-planned-note">{currentModule.roadmapNote}</div>
            <button
              type="button"
              className="ink-btn"
              onClick={() => setActiveTab('live')}
            >
              ← BACK TO 01. LIVE_LOG
            </button>
          </section>
        )}
      </main>

      <footer className="life-footer no-print">
        <div className="container life-footer-inner">
          <span>KELVIN.OS // SIDE B · AFTER HOURS</span>
          <div className="life-footer-links">
            <a href="/">← SIDE A: WORK PORTFOLIO</a>
            <a href="/resume">PRINTABLE RESUME</a>
          </div>
        </div>
      </footer>
    </div>
  );
};
