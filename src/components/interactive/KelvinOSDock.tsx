import React, { useEffect, useRef, useState } from 'react';
import { experiences, profile, skillDomains } from '../../data/profile';
import {
  OS_EVENTS,
  emitOsEvent,
  getCrt,
  getTheme,
  toggleCrt,
  toggleTheme,
  type ProjectSummary,
} from '../../lib/osBus';
import { PENTATONIC_PADS, SYNTH_TRACKS, synthEngine } from '../../lib/synthEngine';
import { MaruSprite, type MaruMood } from './MaruSprite';
import { PixelDiscIcon, PixelTerminalIcon } from './PixelIcons';

interface Props {
  projects: ProjectSummary[];
}

interface TermLine {
  id: number;
  kind: 'normal' | 'cmd' | 'accent' | 'warn' | 'err';
  text: string;
  href?: string;
  linkLabel?: string;
}

const MARU_QUIPS = [
  'Purr... I’m Maru! Drag the desktop windows or press ⌘K.',
  'Fun fact: Japan Bridge Coach runs real MuJoCo physics!',
  'Daily News Bot wakes up at 08:00 HKT while I nap.',
  'Try ♪ SYNTH — I’ll put on my emerald headphones!',
  'Type `neofetch` or `maru` in CLI to say hi.',
  'Toggle ZINE MODE for warm sketchbook paper vibes.',
  'Meow! 100% static Astro + React — zero backend needed.',
];

const QUICK_COMMANDS = ['ls', 'open bridge', 'open news', 'neofetch', 'maru', 'exp', 'synth', 'theme', 'crt', 'help'];

export const KelvinOSDock: React.FC<Props> = ({ projects }) => {
  // Maru-OS Companion state
  const [pets, setPets] = useState(0);
  const [catMood, setCatMood] = useState<MaruMood>('idle');
  const [quip, setQuip] = useState('Meow! I’m Maru — tap me to pet, or open >_ CLI / ♪ SYNTH.');
  const [heartKey, setHeartKey] = useState(0);
  const [bubbleCollapsed, setBubbleCollapsed] = useState(false);
  const [showTopBtn, setShowTopBtn] = useState(false);

  // Terminal Window state
  const [termOpen, setTermOpen] = useState(false);
  const [termPos, setTermPos] = useState({ x: 40, y: 84 });
  const [termInput, setTermInput] = useState('');
  const [cmdHistory, setCmdHistory] = useState<string[]>([]);
  const [historyCursor, setHistoryCursor] = useState(-1);
  const [lines, setLines] = useState<TermLine[]>([
    { id: 1, kind: 'accent', text: 'KELVIN.OS v2.6.0 — Interactive Project Launcher & Operator Shell' },
    { id: 2, kind: 'normal', text: 'Type `help` or click a quick command chip below. Press Esc to close.' },
  ]);
  const lineIdRef = useRef(3);
  const termEndRef = useRef<HTMLDivElement | null>(null);
  const termInputRef = useRef<HTMLInputElement | null>(null);
  const termDragRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null);

  // Synth Window state
  const [synthOpen, setSynthOpen] = useState(false);
  const [synthPos, setSynthPos] = useState({ x: 64, y: 110 });
  const [isPlaying, setIsPlaying] = useState(false);
  const [trackIndex, setTrackIndex] = useState(0);
  const [volume, setVolume] = useState(synthEngine.getVolume());
  const [sfxOn, setSfxOn] = useState(true);
  const [litPad, setLitPad] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const synthDragRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null);

  const appendLines = (items: Omit<TermLine, 'id'>[]) => {
    setLines((prev) => [
      ...prev.slice(-80),
      ...items.map((item) => ({ ...item, id: lineIdRef.current++ })),
    ]);
  };

  // Keep terminal scrolled to bottom
  useEffect(() => {
    termEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [lines, termOpen]);

  // Focus input on desktop when opening terminal; keep keyboard closed & collapse cat dock on mobile
  useEffect(() => {
    if (termOpen) {
      setCatMood(isPlaying ? 'vibing' : 'coding');
      if (window.innerWidth > 640) {
        window.setTimeout(() => termInputRef.current?.focus(), 60);
      } else {
        setBubbleCollapsed(true);
      }
    } else if (!isPlaying) {
      setCatMood('idle');
    }
  }, [termOpen, isPlaying]);

  useEffect(() => {
    if (synthOpen && window.innerWidth <= 640) {
      setBubbleCollapsed(true);
    }
  }, [synthOpen]);

  // Show scroll-to-top micro button on cat dock and default-collapse bubble on mobile
  useEffect(() => {
    if (window.innerWidth <= 640) {
      setBubbleCollapsed(true);
    }
    const onScroll = () => setShowTopBtn(window.scrollY > 420);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Command processor
  const executeCommand = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) return;
    synthEngine.playSfx('click');

    setCmdHistory((prev) => [trimmed, ...prev.slice(0, 29)]);
    setHistoryCursor(-1);
    appendLines([{ kind: 'cmd', text: `gura0504@hk:~$ ${trimmed}` }]);

    const parts = trimmed.split(/\s+/);
    const cmd = parts[0].toLowerCase();
    const arg = parts.slice(1).join(' ').toLowerCase();

    if (cmd === 'help' || cmd === '?') {
      appendLines([
        { kind: 'accent', text: 'AVAILABLE COMMANDS:' },
        { kind: 'normal', text: '  ls / projects     List deployed apps & portals' },
        { kind: 'normal', text: '  open <bridge|news> Launch a live app in a new tab' },
        { kind: 'normal', text: '  neofetch          Display system & engineer specs' },
        { kind: 'normal', text: '  whoami            Short bio & contact details' },
        { kind: 'normal', text: '  exp / skills / edu Jump to career, stack, or education' },
        { kind: 'normal', text: '  resume            Open sanitized printable resume page' },
        { kind: 'normal', text: '  synth / play      Toggle KELVIN SOUNDS midnight lo-fi deck' },
        { kind: 'normal', text: '  theme             Switch between Midnight OS & Zine Paper' },
        { kind: 'normal', text: '  crt               Toggle retro CRT scanlines' },
        { kind: 'normal', text: '  maru / cat        Pet Maru (MARU-OS companion)' },
        { kind: 'normal', text: '  clear             Clear terminal buffer' },
      ]);
      return;
    }

    if (cmd === 'clear' || cmd === 'cls') {
      setLines([]);
      return;
    }

    if (cmd === 'ls' || cmd === 'projects') {
      appendLines([
        { kind: 'accent', text: `MOUNTED PORTALS (${projects.length} LIVE):` },
        ...projects.map((p) => ({
          kind: 'normal' as const,
          text: `  [${p.status}] ${p.codename.padEnd(18)} → ${p.title}  (run: open ${p.cliAlias})`,
          href: p.liveUrl,
          linkLabel: 'LAUNCH ↗',
        })),
      ]);
      return;
    }

    if (cmd === 'open' || cmd === 'launch') {
      const target = projects.find(
        (p) =>
          p.cliAlias === arg ||
          p.slug.includes(arg) ||
          p.title.toLowerCase().includes(arg)
      );
      if (!arg || !target) {
        appendLines([
          { kind: 'warn', text: `Usage: open <${projects.map((p) => p.cliAlias).join(' | ')}>` },
        ]);
        return;
      }
      window.open(target.liveUrl, '_blank', 'noopener,noreferrer');
      appendLines([
        {
          kind: 'accent',
          text: `Launching ${target.title} (${target.liveUrl})...`,
          href: target.liveUrl,
          linkLabel: 'OPEN AGAIN ↗',
        },
      ]);
      return;
    }

    if (cmd === 'whoami') {
      appendLines([
        { kind: 'accent', text: `${profile.fullName} (@${profile.handle})` },
        { kind: 'normal', text: `Role:      ${profile.role}` },
        { kind: 'normal', text: `Base:      ${profile.location} (UTC+8)` },
        { kind: 'normal', text: `Email:     ${profile.email}` },
        { kind: 'normal', text: `GitHub:    ${profile.githubUrl}`, href: profile.githubUrl, linkLabel: 'PROFILE ↗' },
      ]);
      return;
    }

    if (cmd === 'neofetch') {
      const compact = typeof window !== 'undefined' && window.innerWidth <= 560;
      appendLines([
        {
          kind: 'accent',
          text: compact
            ? [
                ' /\\_/\\  gura0504@kelvin-os',
                '( o.o ) ---------------------',
                ' > ^ <  OS: KELVIN.OS v2.6',
                'Base:    Hong Kong (UTC+8)',
                'Exp:     4+ Yrs Full Stack',
                'Degree:  CUHK BEng InfoEng',
                'Portals: bridge-coach, news-bot',
                `Mode:    ${getTheme().toUpperCase()} | CRT:${getCrt() ? 'ON' : 'OFF'}`,
              ].join('\n')
            : [
                '  /\\_/\\   gura0504@kelvin-os',
                ' ( o.o )  --------------------------',
                '  > ^ <   OS:       KELVIN.OS v2.6 (Astro + React 19)',
                '          Host:     Hong Kong (HKT · UTC+8)',
                '          Exp:      4+ Years (GCIS, RHEL, Full Stack)',
                '          Degree:   CUHK BEng InfoEng (Minor CS)',
                '          Portals:  japan-bridge-coach, daily-news-bot',
                `          Theme:    ${getTheme().toUpperCase()} | CRT: ${getCrt() ? 'ON' : 'OFF'}`,
              ].join('\n'),
        },
      ]);
      return;
    }

    if (cmd === 'exp' || cmd === 'experience') {
      document.getElementById('experience')?.scrollIntoView({ behavior: 'smooth' });
      appendLines([
        { kind: 'accent', text: 'CAREER TIMELINE:' },
        ...experiences.map((e) => ({
          kind: 'normal' as const,
          text: `  [${e.period}] ${e.role} @ ${e.company}`,
        })),
      ]);
      return;
    }

    if (cmd === 'skills' || cmd === 'stack') {
      document.getElementById('skills')?.scrollIntoView({ behavior: 'smooth' });
      appendLines([
        { kind: 'accent', text: 'SKILL DOMAINS:' },
        ...skillDomains.map((d) => ({
          kind: 'normal' as const,
          text: `  ${d.code} ${d.title}: ${d.items.slice(0, 5).join(', ')}...`,
        })),
      ]);
      return;
    }

    if (cmd === 'edu' || cmd === 'education') {
      appendLines([
        { kind: 'accent', text: profile.education.degree },
        { kind: 'normal', text: `${profile.education.institution} (${profile.education.period})` },
      ]);
      return;
    }

    if (cmd === 'resume' || cmd === 'cv') {
      appendLines([
        { kind: 'accent', text: 'Opening sanitized printable resume (/resume)...', href: '/resume', linkLabel: 'OPEN /RESUME' },
      ]);
      window.location.href = '/resume';
      return;
    }

    if (cmd === 'theme') {
      const next = toggleTheme();
      appendLines([{ kind: 'accent', text: `Theme switched to ${next.toUpperCase()} mode.` }]);
      return;
    }

    if (cmd === 'crt') {
      const next = toggleCrt();
      appendLines([{ kind: 'accent', text: `CRT phosphor scanlines ${next ? 'ENABLED' : 'DISABLED'}.` }]);
      return;
    }

    if (cmd === 'synth' || cmd === 'play' || cmd === 'music') {
      setSynthOpen(true);
      if (cmd === 'play' && !synthEngine.isPlaying()) {
        const playing = synthEngine.toggle();
        setIsPlaying(playing);
        emitOsEvent(OS_EVENTS.SYNTH_STATE, { playing });
      }
      appendLines([{ kind: 'accent', text: 'KELVIN SOUNDS Midnight Lo-Fi Synth Deck mounted.' }]);
      return;
    }

    if (cmd === 'maru' || cmd === 'cat' || cmd === 'meow' || cmd === 'pet') {
      handlePetCat();
      appendLines([{ kind: 'accent', text: '  /\\_/\\  Purrrr~ (+1 pet to Maru-OS!)' }]);
      return;
    }

    appendLines([
      { kind: 'err', text: `Command not found: ${cmd}. Type \`help\` for available commands.` },
    ]);
  };

  // Global keyboard shortcuts & OS Bus listeners
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setTermOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setTermOpen(false);
      }
    };

    const onOpenTerm = () => setTermOpen(true);
    const onToggleTerm = () => setTermOpen((prev) => !prev);
    const onOpenSynth = () => setSynthOpen(true);
    const onToggleSynth = () => setSynthOpen((prev) => !prev);
    const onRunCmd = (e: Event) => {
      const detail = (e as CustomEvent<{ command: string }>).detail;
      setTermOpen(true);
      if (detail?.command) {
        window.setTimeout(() => executeCommand(detail.command), 80);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener(OS_EVENTS.OPEN_TERMINAL, onOpenTerm);
    window.addEventListener(OS_EVENTS.TOGGLE_TERMINAL, onToggleTerm);
    window.addEventListener(OS_EVENTS.OPEN_SYNTH, onOpenSynth);
    window.addEventListener(OS_EVENTS.TOGGLE_SYNTH, onToggleSynth);
    window.addEventListener(OS_EVENTS.RUN_COMMAND, onRunCmd);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener(OS_EVENTS.OPEN_TERMINAL, onOpenTerm);
      window.removeEventListener(OS_EVENTS.TOGGLE_TERMINAL, onToggleTerm);
      window.removeEventListener(OS_EVENTS.OPEN_SYNTH, onOpenSynth);
      window.removeEventListener(OS_EVENTS.TOGGLE_SYNTH, onToggleSynth);
      window.removeEventListener(OS_EVENTS.RUN_COMMAND, onRunCmd);
    };
  }, [projects, isPlaying]);

  // Synth Spectrum Visualizer Animation Loop
  useEffect(() => {
    if (!synthOpen) return;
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

          // Subtle horizontal phosphor bars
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
            // Stepped pixel blocks for authentic retro meter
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
  }, [synthOpen, isPlaying]);

  // Playable keyboard pads when synth window is open and terminal isn't focused
  useEffect(() => {
    if (!synthOpen) return;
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
  }, [synthOpen]);

  const handlePetCat = () => {
    const nextPets = pets + 1;
    setPets(nextPets);
    setHeartKey((k) => k + 1);
    setCatMood('happy');
    setBubbleCollapsed(false);
    setQuip(MARU_QUIPS[nextPets % MARU_QUIPS.length]);
    synthEngine.playSfx('chirp');
    window.setTimeout(() => {
      setCatMood(synthEngine.isPlaying() ? 'vibing' : termOpen ? 'coding' : 'idle');
    }, 1400);
  };

  const handleTogglePlay = () => {
    const next = synthEngine.toggle();
    setIsPlaying(next);
    setCatMood(next ? 'vibing' : 'idle');
    emitOsEvent(OS_EVENTS.SYNTH_STATE, { playing: next });
  };

  const handleSelectTrack = (idx: number) => {
    setTrackIndex(idx);
    synthEngine.setTrack(idx);
    if (!synthEngine.isPlaying()) {
      synthEngine.start();
      setIsPlaying(true);
      setCatMood('vibing');
      emitOsEvent(OS_EVENTS.SYNTH_STATE, { playing: true });
    }
  };

  const handleTermSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    executeCommand(termInput);
    setTermInput('');
  };

  const handleTermKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowUp' && cmdHistory.length > 0) {
      e.preventDefault();
      const nextIdx = Math.min(cmdHistory.length - 1, historyCursor + 1);
      setHistoryCursor(nextIdx);
      setTermInput(cmdHistory[nextIdx]);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (historyCursor <= 0) {
        setHistoryCursor(-1);
        setTermInput('');
      } else {
        const nextIdx = historyCursor - 1;
        setHistoryCursor(nextIdx);
        setTermInput(cmdHistory[nextIdx]);
      }
    } else if (e.key === 'Tab') {
      e.preventDefault();
      const match = QUICK_COMMANDS.find((c) => c.startsWith(termInput.toLowerCase()));
      if (match) setTermInput(match);
    }
  };

  // Drag handlers for Terminal
  const startTermDrag = (e: React.PointerEvent) => {
    if (window.innerWidth <= 640 || (e.target as HTMLElement).closest('button')) return;
    termDragRef.current = { startX: e.clientX, startY: e.clientY, origX: termPos.x, origY: termPos.y };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const moveTermDrag = (e: React.PointerEvent) => {
    if (!termDragRef.current) return;
    const { startX, startY, origX, origY } = termDragRef.current;
    setTermPos({
      x: Math.max(12, Math.min(window.innerWidth - 360, origX + (e.clientX - startX))),
      y: Math.max(64, Math.min(window.innerHeight - 240, origY + (e.clientY - startY))),
    });
  };

  // Drag handlers for Synth
  const startSynthDrag = (e: React.PointerEvent) => {
    if (window.innerWidth <= 640 || (e.target as HTMLElement).closest('button')) return;
    synthDragRef.current = { startX: e.clientX, startY: e.clientY, origX: synthPos.x, origY: synthPos.y };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const moveSynthDrag = (e: React.PointerEvent) => {
    if (!synthDragRef.current) return;
    const { startX, startY, origX, origY } = synthDragRef.current;
    setSynthPos({
      x: Math.max(12, Math.min(window.innerWidth - 340, origX + (e.clientX - startX))),
      y: Math.max(64, Math.min(window.innerHeight - 220, origY + (e.clientY - startY))),
    });
  };

  return (
    <>
      {/* 1. Draggable KELVIN.OS Command Terminal Window */}
      {termOpen && (
        <div
          id="kelvin-os-terminal"
          role="dialog"
          aria-label="KELVIN.OS Interactive Terminal"
          className="os-window os-window--active terminal-window"
          style={{ left: `${termPos.x}px`, top: `${termPos.y}px` }}
        >
          <div
            className="os-window-bar"
            onPointerDown={startTermDrag}
            onPointerMove={moveTermDrag}
            onPointerUp={() => (termDragRef.current = null)}
          >
            <span className="os-window-title">
              <PixelTerminalIcon size={14} />
              <span>KELVIN.OS // TERMINAL (⌘K)</span>
            </span>
            <span className="os-window-controls">
              <button
                type="button"
                className="os-win-btn os-win-btn--close"
                onClick={() => setTermOpen(false)}
                aria-label="Close terminal"
              >
                X
              </button>
            </span>
          </div>

          <div className="terminal-body" onClick={() => termInputRef.current?.focus()}>
            {lines.map((line) => (
              <div key={line.id} className={`term-line term-line--${line.kind}`}>
                <span>{line.text}</span>
                {line.href && (
                  <>
                    {' '}
                    <a
                      href={line.href}
                      target={line.href.startsWith('http') ? '_blank' : undefined}
                      rel={line.href.startsWith('http') ? 'noopener noreferrer' : undefined}
                      className="term-link"
                    >
                      [{line.linkLabel ?? 'OPEN'}]
                    </a>
                  </>
                )}
              </div>
            ))}
            <div ref={termEndRef} />
          </div>

          <div className="term-chips" aria-label="Quick commands">
            {QUICK_COMMANDS.map((cmd) => (
              <button
                key={cmd}
                type="button"
                className="term-chip"
                onClick={() => executeCommand(cmd)}
              >
                {cmd}
              </button>
            ))}
          </div>

          <form className="term-input-row" onSubmit={handleTermSubmit}>
            <label htmlFor="kelvin-term-input" className="term-prompt">
              <span className="term-prompt-host">gura0504@hk:</span>~$
            </label>
            <input
              ref={termInputRef}
              id="kelvin-term-input"
              type="text"
              className="term-input"
              value={termInput}
              onChange={(e) => setTermInput(e.target.value)}
              onKeyDown={handleTermKeyDown}
              placeholder="help, ls, open bridge..."
              autoComplete="off"
              spellCheck={false}
            />
          </form>
        </div>
      )}

      {/* 2. Draggable KELVIN SOUNDS Web Audio Midnight Synth Window */}
      {synthOpen && (
        <div
          id="kelvin-sounds-synth"
          role="dialog"
          aria-label="KELVIN SOUNDS Lo-Fi Chiptune Synth"
          className="os-window os-window--active synth-window"
          style={{ right: `${synthPos.x}px`, top: `${synthPos.y}px` }}
        >
          <div
            className="os-window-bar"
            onPointerDown={startSynthDrag}
            onPointerMove={moveSynthDrag}
            onPointerUp={() => (synthDragRef.current = null)}
          >
            <span className="os-window-title">
              <PixelDiscIcon size={14} />
              <span>KELVIN SOUNDS // MIDNIGHT DECK</span>
            </span>
            <span className="os-window-controls">
              <button
                type="button"
                className="os-win-btn os-win-btn--close"
                onClick={() => setSynthOpen(false)}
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
                  <div style={{ fontSize: '0.7rem', opacity: 0.85 }}>{trk.name}</div>
                </button>
              ))}
            </div>

            <div className="synth-transport">
              <button
                type="button"
                id="synth-play-toggle"
                className="ink-btn"
                style={{ padding: '0.45rem 0.9rem' }}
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
                className="maru-mini-btn"
                style={{ borderColor: '#34d399' }}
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
              <div
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.68rem',
                  color: '#9ba5b8',
                  marginBottom: '0.4rem',
                  display: 'flex',
                  justifyContent: 'space-between',
                }}
              >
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
                    <span style={{ fontSize: '0.58rem', opacity: 0.7 }}>{pad.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 3. Corner Maru-OS Companion Dock (Silver Classic Tabby American Shorthair) */}
      <div className="maru-dock" aria-label="MARU-OS Companion Dock">
        <div className="maru-widget">
          <button
            type="button"
            id="maru-mascot-btn"
            className="maru-sprite-btn"
            onClick={handlePetCat}
            title="Pet Maru!"
            aria-label={`Pet Maru (MARU-OS companion). Petted ${pets} times.`}
          >
            {heartKey > 0 && (
              <span key={heartKey} className="maru-heart-pop" aria-hidden="true">
                ♥
              </span>
            )}
            <MaruSprite mood={catMood} size={76} />
          </button>

          {!bubbleCollapsed ? (
            <div className="maru-bubble">
              <div className="maru-quip">
                {quip}{' '}
                {pets > 0 && (
                  <span style={{ color: '#be123c', fontFamily: 'var(--font-mono)', fontSize: '0.72rem' }}>
                    [♥×{pets}]
                  </span>
                )}
              </div>
              <div className="maru-controls">
                <button
                  type="button"
                  id="dock-cli-btn"
                  className={`maru-mini-btn ${termOpen ? 'maru-mini-btn--active' : ''}`}
                  onClick={() => setTermOpen((prev) => !prev)}
                >
                  &gt;_ CLI
                </button>
                <button
                  type="button"
                  id="dock-synth-btn"
                  className={`maru-mini-btn ${synthOpen || isPlaying ? 'maru-mini-btn--active' : ''}`}
                  onClick={() => setSynthOpen((prev) => !prev)}
                >
                  ♪ {isPlaying ? 'ON AIR' : 'SYNTH'}
                </button>
                {showTopBtn && (
                  <button
                    type="button"
                    className="maru-mini-btn maru-mini-btn--ghost"
                    onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                    aria-label="Back to top"
                  >
                    ↑ TOP
                  </button>
                )}
                <button
                  type="button"
                  className="maru-mini-btn maru-mini-btn--ghost"
                  onClick={() => setBubbleCollapsed(true)}
                  aria-label="Minimize Maru speech bubble"
                  title="Minimize"
                >
                  _
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              className="maru-mini-btn"
              onClick={() => setBubbleCollapsed(false)}
              aria-label="Expand MARU-OS dock"
            >
              MARU-OS ▲
            </button>
          )}
        </div>
      </div>
    </>
  );
};
