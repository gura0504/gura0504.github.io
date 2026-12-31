import React, { useEffect, useState } from 'react';
import {
  OS_EVENTS,
  emitOsEvent,
  getCrt,
  getTheme,
  onOsEvent,
  toggleCrt,
  toggleTheme,
  type ThemeMode,
} from '../../lib/osBus';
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

const SECTION_LABELS: Record<string, string> = {
  top: 'DESKTOP',
  projects: 'PROJECTS',
  experience: 'EXPERIENCE',
  skills: 'STACK',
  about: 'ABOUT',
  contact: 'CONTACT',
};

export const NavigationShell: React.FC = () => {
  const [visible, setVisible] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('DESKTOP');
  const [theme, setThemeState] = useState<ThemeMode>('midnight');
  const [crt, setCrtState] = useState(false);

  // Mount-once observers & OS bus listeners (no unnecessary teardown on drawer toggle)
  useEffect(() => {
    setThemeState(getTheme());
    setCrtState(getCrt());

    const onScroll = () => {
      setVisible(window.scrollY > window.innerHeight * 0.55);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });

    const offTheme = onOsEvent(OS_EVENTS.THEME_CHANGE, ({ theme: next }) => setThemeState(next));
    const offCrt = onOsEvent(OS_EVENTS.CRT_CHANGE, ({ crt: next }) => setCrtState(next));

    const sections = Object.keys(SECTION_LABELS)
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => Boolean(el));

    const observer = new IntersectionObserver(
      (entries) => {
        const best = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (best?.target?.id && SECTION_LABELS[best.target.id]) {
          setActiveSection(SECTION_LABELS[best.target.id]);
        }
      },
      { threshold: [0.15, 0.45], rootMargin: '-15% 0px -45% 0px' }
    );

    sections.forEach((el) => observer.observe(el));

    return () => {
      window.removeEventListener('scroll', onScroll);
      offTheme();
      offCrt();
      observer.disconnect();
    };
  }, []);

  // Dedicated Escape & body-scroll effect for drawer
  useEffect(() => {
    if (!drawerOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [drawerOpen]);

  const navItems = [
    { href: '#top', label: 'TOP DESKTOP', icon: <PixelHomeIcon /> },
    { href: '#projects', label: 'PROJECTS', icon: <PixelGamepadIcon /> },
    { href: '#experience', label: 'EXPERIENCE', icon: <PixelBriefcaseIcon /> },
    { href: '#skills', label: 'TECH STACK', icon: <PixelChipIcon /> },
    { href: '#about', label: 'ABOUT DESK', icon: <PixelUserIcon /> },
    { href: '/resume', label: 'PRINT RESUME', icon: <PixelDocIcon /> },
  ];

  return (
    <>
      <header className={`top-nav ${visible ? 'top-nav--visible' : ''}`} aria-label="Site navigation">
        <div className="top-nav-inner">
          <div className="top-nav-left">
            <button
              type="button"
              id="nav-drawer-trigger"
              className="hamburger-btn"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation drawer"
              aria-expanded={drawerOpen}
            >
              <span />
              <span />
              <span />
            </button>
            <a href="#top" className="brand-mark">
              KELVIN<span className="brand-mark-accent">.OS</span>
            </a>
            <span className="top-nav-badge" aria-live="polite">
              {activeSection}
            </span>
          </div>

          <div className="top-nav-actions">
            <a
              href="/life"
              id="nav-sideb-link"
              className="nav-tool-btn nav-sideb-btn"
              title="Flip to Side B // After Hours (Hobbies & Live Archive)"
            >
              ♪ SIDE B
            </a>
            <button
              type="button"
              id="nav-theme-toggle"
              className="nav-tool-btn"
              onClick={() => setThemeState(toggleTheme())}
              aria-pressed={theme === 'zine'}
              title="Toggle Midnight OS / Zine Paper mode"
            >
              {theme === 'midnight' ? 'ZINE MODE' : 'MIDNIGHT'}
            </button>
            <button
              type="button"
              id="nav-crt-toggle"
              className="nav-tool-btn"
              onClick={() => setCrtState(toggleCrt())}
              aria-pressed={crt}
              title="Toggle retro CRT scanlines"
            >
              CRT:{crt ? 'ON' : 'OFF'}
            </button>
            <button
              type="button"
              id="nav-terminal-trigger"
              className="nav-tool-btn"
              onClick={() => emitOsEvent(OS_EVENTS.TOGGLE_TERMINAL)}
              title="Open KELVIN.OS Command Terminal (⌘K)"
            >
              <PixelTerminalIcon size={14} />
              <span>CLI</span>
            </button>
          </div>
        </div>
      </header>

      <div
        className={`drawer-backdrop ${drawerOpen ? 'drawer-backdrop--open' : ''}`}
        onClick={() => setDrawerOpen(false)}
        aria-hidden={!drawerOpen}
      />

      <aside
        className={`nav-drawer ${drawerOpen ? 'nav-drawer--open' : ''}`}
        aria-label="Full navigation drawer"
        aria-hidden={!drawerOpen}
      >
        <div className="nav-drawer-top">
          <div className="nav-drawer-head">
            <span className="drawer-brand-title">KELVIN.OS // MENU</span>
            <button
              type="button"
              className="drawer-close-btn"
              onClick={() => setDrawerOpen(false)}
              aria-label="Close navigation drawer"
            >
              X
            </button>
          </div>

          <ul className="drawer-links">
            {navItems.map((item) => (
              <li key={item.href}>
                <a
                  href={item.href}
                  className="drawer-link"
                  onClick={() => setDrawerOpen(false)}
                >
                  <span className="drawer-link-label">
                    {item.icon}
                    <span>{item.label}</span>
                  </span>
                  <span className="drawer-link-arrow">→</span>
                </a>
              </li>
            ))}
          </ul>

          <a
            href="/life"
            className="drawer-sideb-link"
            onClick={() => setDrawerOpen(false)}
          >
            <span>♪ SIDE B // AFTER HOURS</span>
            <span>→</span>
          </a>

          <div className="drawer-tools">
            <button
              type="button"
              className="drawer-tool-btn"
              onClick={() => {
                setDrawerOpen(false);
                emitOsEvent(OS_EVENTS.OPEN_TERMINAL);
              }}
            >
              <PixelTerminalIcon size={14} />
              <span>TERMINAL</span>
            </button>
            <button
              type="button"
              className="drawer-tool-btn"
              onClick={() => {
                setDrawerOpen(false);
                emitOsEvent(OS_EVENTS.OPEN_SYNTH);
              }}
            >
              <PixelDiscIcon size={14} />
              <span>SYNTH</span>
            </button>
            <button
              type="button"
              className="drawer-tool-btn"
              onClick={() => setThemeState(toggleTheme())}
            >
              <span>{theme === 'midnight' ? 'ZINE PAPER' : 'MIDNIGHT'}</span>
            </button>
            <button
              type="button"
              className="drawer-tool-btn"
              onClick={() => setCrtState(toggleCrt())}
            >
              <span>CRT: {crt ? 'ON' : 'OFF'}</span>
            </button>
          </div>
        </div>

        <div className="drawer-footer">
          <span>WONG HOI HIM, KELVIN</span>
          <span>HONG KONG · emofz0504@gmail.com</span>
          <a
            href="https://github.com/gura0504"
            target="_blank"
            rel="noopener noreferrer"
            className="drawer-github-link"
          >
            github.com/gura0504 ↗
          </a>
        </div>
      </aside>
    </>
  );
};
