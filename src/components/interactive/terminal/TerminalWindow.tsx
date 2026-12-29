import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  OS_EVENTS,
  emitOsEvent,
  getCrt,
  getTheme,
  onOsEvent,
  toggleCrt,
  toggleTheme,
  type ProjectSummary,
} from '../../../lib/osBus';
import { synthEngine } from '../../../lib/synthEngine';
import { useDraggable } from '../../../lib/useDraggable';
import { loadMaruStats } from '../maru/maruState';
import { PixelTerminalIcon } from '../PixelIcons';
import { QUICK_COMMANDS, evaluateTerminalCommand, type TermLine } from './commands';

interface TerminalWindowProps {
  open: boolean;
  projects: ProjectSummary[];
  onClose: () => void;
  onOpenSynth: (autoPlay: boolean) => void;
  onPetMaru: () => void;
}

export const TerminalWindow: React.FC<TerminalWindowProps> = ({
  open,
  projects,
  onClose,
  onOpenSynth,
  onPetMaru,
}) => {
  const [termInput, setTermInput] = useState('');
  const [cmdHistory, setCmdHistory] = useState<string[]>([]);
  const [historyCursor, setHistoryCursor] = useState(-1);
  const [lines, setLines] = useState<TermLine[]>([
    { id: 1, kind: 'accent', text: 'KELVIN.OS v2.7.0 — Interactive Project Launcher & Operator Shell' },
    { id: 2, kind: 'normal', text: 'Type `help` or click a quick command chip below. Press Esc to close.' },
  ]);

  const lineIdRef = useRef(3);
  const termEndRef = useRef<HTMLDivElement | null>(null);
  const termInputRef = useRef<HTMLInputElement | null>(null);

  const { pos, dragHandlers } = useDraggable({
    initialX: 40,
    initialY: 84,
    getBounds: () => ({
      minX: 12,
      maxX: Math.max(12, window.innerWidth - 360),
      minY: 64,
      maxY: Math.max(64, window.innerHeight - 240),
    }),
  });

  const appendLines = useCallback((items: Omit<TermLine, 'id'>[]) => {
    if (items.length === 0) return;
    setLines((prev) => [
      ...prev.slice(-80),
      ...items.map((item) => ({ ...item, id: lineIdRef.current++ })),
    ]);
  }, []);

  const executeCommand = useCallback(
    (raw: string) => {
      const trimmed = raw.trim();
      if (!trimmed) return;
      synthEngine.playSfx('click');

      setCmdHistory((prev) => [trimmed, ...prev.slice(0, 29)]);
      setHistoryCursor(-1);
      appendLines([{ kind: 'cmd', text: `gura0504@hk:~$ ${trimmed}` }]);

      const result = evaluateTerminalCommand(trimmed, {
        projects,
        maruStats: loadMaruStats(),
        theme: getTheme(),
        crt: getCrt(),
        compactViewport: typeof window !== 'undefined' && window.innerWidth <= 560,
      });

      for (const eff of result.effects) {
        if (eff.type === 'clear') {
          setLines([]);
          return;
        }
        if (eff.type === 'openUrl') {
          window.open(eff.url, '_blank', 'noopener,noreferrer');
        } else if (eff.type === 'navigate') {
          window.location.href = eff.url;
        } else if (eff.type === 'scrollTo') {
          document.getElementById(eff.id)?.scrollIntoView({ behavior: 'smooth' });
        } else if (eff.type === 'toggleTheme') {
          toggleTheme();
        } else if (eff.type === 'toggleCrt') {
          toggleCrt();
        } else if (eff.type === 'openSynth') {
          onOpenSynth(eff.autoPlay);
        } else if (eff.type === 'petMaru') {
          onPetMaru();
        } else if (eff.type === 'launchMaruShaft') {
          onClose();
          emitOsEvent(OS_EVENTS.MARU_SHAFT_LAUNCH, { source: 'terminal' });
        }
      }

      appendLines(result.lines);
    },
    [appendLines, onClose, onOpenSynth, onPetMaru, projects]
  );

  // Listen to external RUN_COMMAND events cleanly without stale closures
  const executeRef = useRef(executeCommand);
  executeRef.current = executeCommand;

  useEffect(() => {
    return onOsEvent(OS_EVENTS.RUN_COMMAND, (detail) => {
      if (detail?.command) {
        window.setTimeout(() => executeRef.current(detail.command), 80);
      }
    });
  }, []);

  useEffect(() => {
    if (open) {
      termEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [lines, open]);

  useEffect(() => {
    if (open && window.innerWidth > 640) {
      const id = window.setTimeout(() => termInputRef.current?.focus(), 60);
      return () => window.clearTimeout(id);
    }
  }, [open]);

  if (!open) return null;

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

  return (
    <div
      id="kelvin-os-terminal"
      role="dialog"
      aria-label="KELVIN.OS Interactive Terminal"
      className="os-window os-window--active terminal-window"
      style={{ left: `${pos.x}px`, top: `${pos.y}px` }}
    >
      <div className="os-window-bar" {...dragHandlers}>
        <span className="os-window-title">
          <PixelTerminalIcon size={14} />
          <span>KELVIN.OS // TERMINAL (⌘K)</span>
        </span>
        <span className="os-window-controls">
          <button
            type="button"
            className="os-win-btn os-win-btn--close"
            onClick={onClose}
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
          placeholder="help, ls -a, open bridge..."
          autoComplete="off"
          spellCheck={false}
        />
      </form>
    </div>
  );
};
