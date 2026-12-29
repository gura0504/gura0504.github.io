import type { ThemeMode } from '../../lib/osBus';

export const GAME_WIDTH = 320;
export const GAME_HEIGHT = 400;
export const FLOOR_SPACING = 66;
export const CEILING_SPIKE_Y = 14;
export const PLAYER_WIDTH = 38; // 19 * 2x integer pixel scale
export const PLAYER_HEIGHT = 32; // 16 * 2x integer pixel scale
export const MAX_HP = 12;
export const FISH_CLEAR_TARGET = 100;
export const FIXED_DT = 1 / 60;

export type PlatformType = 'NORMAL' | 'SPRING' | 'CONVEYOR_L' | 'CONVEYOR_R' | 'CRUMBLE' | 'SPIKES';

export interface Platform {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
  type: PlatformType;
  label: string;
  highlight: boolean;
  touched: boolean;
  crumbling: boolean;
  crumbleTimer: number;
  broken: boolean;
  compress: number;
}

export interface FishTreat {
  id: number;
  x: number;
  y: number;
  golden: boolean;
  value: number;
  heal: number;
  taken: boolean;
  phase: number;
}

export interface FloatingParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
  text?: string;
}

export interface PlayerState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  grounded: boolean;
  invuln: number;
  hurtTimer: number;
  squishTimer: number;
  onPlatformId: number | null;
}

export interface InputState {
  left: boolean;
  right: boolean;
}

export type GameAudioEvent =
  | 'land'
  | 'spring'
  | 'crumble'
  | 'fish'
  | 'golden-fish'
  | 'hurt'
  | 'gameover'
  | 'clear';

export type EngineStatus = 'playing' | 'paused' | 'gameover' | 'clear';

export interface HudSnapshot {
  status: EngineStatus;
  hp: number;
  maxHp: number;
  floor: number;
  fish: number;
  fishTarget: number;
  reason: string;
}

export interface DifficultyProfile {
  /** Normalized progression 0..1 (reaches 1.0 around 160s of survival). */
  level: number;
  scrollSpeed: number;
  conveyorSpeed: number;
  crumbleDuration: number;
  platformWidth: number;
  spikeChance: number;
  crumbleChance: number;
}

export interface GameState {
  status: EngineStatus;
  hp: number;
  maxHp: number;
  floor: number;
  fishCount: number;
  elapsedSeconds: number;
  scrollDist: number;
  speed: number;
  graceTimer: number;
  reason: string;
  nextEntityId: number;
  lastSafeCenterX: number;
  lastPlatformType: PlatformType;
  spawnedRows: number;
  player: PlayerState;
  platforms: Platform[];
  fishes: FishTreat[];
  particles: FloatingParticle[];
  events: GameAudioEvent[];
}

export interface ShaftThemePalette {
  mode: ThemeMode;
  shaftBg: string;
  grid: string;
  ink: string;
  paper: string;
  barBg: string;
  barAccent: string;
  emerald: string;
  danger: string;
  warm: string;
  text: string;
}
