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

export type MaruShaftTriggerSource = 'pet-combo' | 'cartridge' | 'terminal';

export type MaruShaftPhase = 'idle' | 'intro' | 'playing' | 'gameover' | 'clear';

export interface MaruShaftStats {
  unlocked: boolean;
  bestFloor: number;
  bestFish: number;
  cleared: boolean;
}

export interface HeroWindowTarget {
  slug: string;
  left: number;
  top: number;
  width: number;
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
  MARU_SHAFT_LAUNCH: 'kelvin-os:maru-shaft-launch',
  MARU_SHAFT_ARRANGE_WINDOWS: 'kelvin-os:maru-shaft-arrange-windows',
  MARU_SHAFT_RESTORE_WINDOWS: 'kelvin-os:maru-shaft-restore-windows',
  MARU_SHAFT_PHASE: 'kelvin-os:maru-shaft-phase',
  MARU_SHAFT_STATS: 'kelvin-os:maru-shaft-stats',
} as const;

export interface OsEventPayloads {
  [OS_EVENTS.OPEN_TERMINAL]: undefined;
  [OS_EVENTS.TOGGLE_TERMINAL]: undefined;
  [OS_EVENTS.TOGGLE_SYNTH]: undefined;
  [OS_EVENTS.OPEN_SYNTH]: undefined;
  [OS_EVENTS.SYNTH_STATE]: { playing: boolean; trackIndex?: number };
  [OS_EVENTS.THEME_CHANGE]: { theme: ThemeMode };
  [OS_EVENTS.CRT_CHANGE]: { crt: boolean };
  [OS_EVENTS.RUN_COMMAND]: { command: string };
  [OS_EVENTS.MARU_SHAFT_LAUNCH]: { source: MaruShaftTriggerSource };
  [OS_EVENTS.MARU_SHAFT_ARRANGE_WINDOWS]: {
    targets: HeroWindowTarget[];
    hiddenAfterHandoff?: boolean;
  };
  [OS_EVENTS.MARU_SHAFT_RESTORE_WINDOWS]: undefined;
  [OS_EVENTS.MARU_SHAFT_PHASE]: { phase: MaruShaftPhase; floor?: number; fish?: number };
  [OS_EVENTS.MARU_SHAFT_STATS]: MaruShaftStats;
}

export type OsEventName = keyof OsEventPayloads;

export function emitOsEvent<K extends OsEventName>(
  name: K,
  ...args: OsEventPayloads[K] extends undefined ? [] : [detail: OsEventPayloads[K]]
): void {
  if (typeof window === 'undefined') return;
  const detail = args[0];
  window.dispatchEvent(new CustomEvent(name, { detail }));
}

export function onOsEvent<K extends OsEventName>(
  name: K,
  handler: (detail: OsEventPayloads[K]) => void
): () => void {
  if (typeof window === 'undefined') return () => {};
  const listener = (e: Event) => {
    handler((e as CustomEvent<OsEventPayloads[K]>).detail);
  };
  window.addEventListener(name, listener);
  return () => window.removeEventListener(name, listener);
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
