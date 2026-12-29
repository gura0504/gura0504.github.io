export type ThemeMode = 'midnight' | 'zine';

export interface ProjectSummary {
  order: number;
  slug: string;
  codename: string;
  cliAlias: string;
  title: string;
  subtitle: string;
  releaseDate: string;
  category: 'Interactive' | 'Automation' | 'Systems' | 'Tool';
  status: 'LIVE' | 'ACTIVE' | 'WIP';
  summary: string;
  highlights: string[];
  stack: string[];
  liveUrl: string;
  repoUrl: string;
  coverImage: string;
  coverAlt: string;
  featuredOnDesktop: boolean;
  badgeLabel: string;
}

export const OS_EVENTS = {
  OPEN_TERMINAL: 'kelvin-os:open-terminal',
  TOGGLE_TERMINAL: 'kelvin-os:toggle-terminal',
  TOGGLE_SYNTH: 'kelvin-os:toggle-synth',
  OPEN_SYNTH: 'kelvin-os:open-synth',
  SYNTH_STATE: 'kelvin-os:synth-state',
  THEME_CHANGE: 'kelvin-os:theme-change',
  CRT_CHANGE: 'kelvin-os:crt-change',
  RUN_COMMAND: 'kelvin-os:run-command',
} as const;

export function emitOsEvent<T = unknown>(name: string, detail?: T) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(name, { detail }));
}

export function getTheme(): ThemeMode {
  if (typeof document === 'undefined') return 'midnight';
  return document.documentElement.dataset.theme === 'zine' ? 'zine' : 'midnight';
}

export function setTheme(next: ThemeMode) {
  if (typeof document === 'undefined') return;
  document.documentElement.dataset.theme = next;
  try {
    localStorage.setItem('kelvin-os-theme', next);
  } catch {
    // ignore storage errors in private contexts
  }
  emitOsEvent(OS_EVENTS.THEME_CHANGE, { theme: next });
}

export function toggleTheme(): ThemeMode {
  const next: ThemeMode = getTheme() === 'midnight' ? 'zine' : 'midnight';
  setTheme(next);
  return next;
}

export function getCrt(): boolean {
  if (typeof document === 'undefined') return false;
  return document.documentElement.dataset.crt === 'on';
}

export function setCrt(enabled: boolean) {
  if (typeof document === 'undefined') return;
  document.documentElement.dataset.crt = enabled ? 'on' : 'off';
  try {
    localStorage.setItem('kelvin-os-crt', enabled ? 'on' : 'off');
  } catch {
    // ignore
  }
  emitOsEvent(OS_EVENTS.CRT_CHANGE, { crt: enabled });
}

export function toggleCrt(): boolean {
  const next = !getCrt();
  setCrt(next);
  return next;
}
