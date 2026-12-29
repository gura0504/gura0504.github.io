import {
  GAME_WIDTH,
  type DifficultyProfile,
  type FishTreat,
  type GameState,
  type Platform,
  type PlatformType,
} from './types';

const SYSTEM_LABELS = [
  'KELVIN.OS',
  'RHEL_9.SH',
  'DOCKER.IMG',
  'MYSQL_DB',
  'ASTRO_7',
  'GCIS_NODE',
  'FASTIFY',
  'GRAFANA',
];

const DEFAULT_PLAT_H = 14;
const MAX_SAFE_HORIZONTAL_DELTA = 148;

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * clamp(t, 0, 1);
}

/**
 * Smooth time-based difficulty curve:
 * Starts forgiving at 0s and ramps continuously over ~160s (with gentle cap).
 */
export function computeDifficulty(elapsedSeconds: number): DifficultyProfile {
  const t = Math.max(0, elapsedSeconds);
  const level = clamp(t / 160, 0, 1);
  // Subtle post-160s endurance overdrive capped safely
  const overdrive = clamp((t - 160) / 120, 0, 1);

  return {
    level,
    scrollSpeed: Math.min(156, 52 + t * 0.62 + overdrive * 12),
    conveyorSpeed: lerp(56, 98, level),
    crumbleDuration: lerp(0.42, 0.25, level),
    platformWidth: Math.round(lerp(98, 74, level)),
    spikeChance: t < 12 ? 0 : lerp(0.05, 0.22, clamp((t - 12) / 135, 0, 1)),
    crumbleChance: t < 10 ? 0 : lerp(0.07, 0.2, clamp((t - 10) / 130, 0, 1)),
  };
}

export function pickPlatformType(
  elapsedSeconds: number,
  lastType: PlatformType,
  rng: () => number
): PlatformType {
  const diff = computeDifficulty(elapsedSeconds);
  const r = rng();

  // Never allow two SPIKES platforms in a row
  const spikeP = lastType === 'SPIKES' ? 0 : diff.spikeChance;
  const crumbleP = diff.crumbleChance;
  const springP = lerp(0.18, 0.14, diff.level);
  const convLP = lerp(0.1, 0.13, diff.level);
  const convRP = lerp(0.1, 0.13, diff.level);

  let cursor = spikeP;
  if (r < cursor) return 'SPIKES';
  cursor += crumbleP;
  if (r < cursor) return 'CRUMBLE';
  cursor += springP;
  if (r < cursor) return 'SPRING';
  cursor += convLP;
  if (r < cursor) return 'CONVEYOR_L';
  cursor += convRP;
  if (r < cursor) return 'CONVEYOR_R';
  return 'NORMAL';
}

export function spawnNextRow(
  state: GameState,
  y: number,
  rng: () => number = Math.random,
  override?: {
    type?: PlatformType;
    x?: number;
    w?: number;
    label?: string;
    highlight?: boolean;
    skipFish?: boolean;
  }
): Platform {
  state.spawnedRows += 1;
  const diff = computeDifficulty(state.elapsedSeconds);
  const isMilestone = !override && state.spawnedRows > 4 && state.spawnedRows % 10 === 0;

  const type = override?.type ?? (isMilestone ? 'NORMAL' : pickPlatformType(state.elapsedSeconds, state.lastPlatformType, rng));
  const w = override?.w ?? (isMilestone ? 122 : diff.platformWidth);

  let x: number;
  if (typeof override?.x === 'number') {
    x = override.x;
  } else {
    const minX = Math.max(10, Math.round(state.lastSafeCenterX - MAX_SAFE_HORIZONTAL_DELTA - w / 2));
    const maxX = Math.min(GAME_WIDTH - w - 10, Math.round(state.lastSafeCenterX + MAX_SAFE_HORIZONTAL_DELTA - w / 2));
    const span = Math.max(1, maxX - minX);
    x = minX + Math.floor(rng() * span);
  }

  const label =
    override?.label ??
    (isMilestone
      ? `FEAST_B${String(state.spawnedRows).padStart(2, '0')}F`
      : SYSTEM_LABELS[Math.floor(rng() * SYSTEM_LABELS.length)]);

  const plat: Platform = {
    id: state.nextEntityId++,
    x,
    y,
    w,
    h: DEFAULT_PLAT_H,
    type,
    label,
    highlight: Boolean(override?.highlight || isMilestone),
    touched: false,
    crumbling: false,
    crumbleTimer: 0,
    broken: false,
    compress: 0,
  };

  state.platforms.push(plat);
  state.lastPlatformType = type;

  if (type !== 'SPIKES') {
    state.lastSafeCenterX = x + w / 2;
  }

  // Spawn Fish Treats (tuned for the 100-fish single-run challenge)
  if (!override?.skipFish && type !== 'SPIKES') {
    if (isMilestone) {
      // Milestone Feast Shelf: 2 blue mackerel + 1 golden bonus fish (+5 fish!)
      const offsets = [-36, 0, 36];
      offsets.forEach((dx, idx) => {
        const golden = idx === 1;
        const fish: FishTreat = {
          id: state.nextEntityId++,
          x: Math.round(x + w / 2 + dx - 15),
          y: y - 24,
          golden,
          value: golden ? 3 : 1,
          heal: golden ? 3 : 2,
          taken: false,
          phase: rng() * Math.PI * 2,
        };
        state.fishes.push(fish);
      });
    } else {
      const fishChance = type === 'NORMAL' ? 0.44 : 0.56;
      if (rng() < fishChance) {
        const riskyType = type === 'CRUMBLE' || type === 'CONVEYOR_L' || type === 'CONVEYOR_R' || type === 'SPRING';
        const goldenChance =
          state.elapsedSeconds >= 20
            ? lerp(riskyType ? 0.2 : 0.08, riskyType ? 0.38 : 0.2, diff.level)
            : riskyType
              ? 0.1
              : 0;
        const golden = rng() < goldenChance;
        const fish: FishTreat = {
          id: state.nextEntityId++,
          x: Math.round(x + w / 2 - 15),
          y: y - 24,
          golden,
          value: golden ? 3 : 1,
          heal: golden ? 3 : 2,
          taken: false,
          phase: rng() * Math.PI * 2,
        };
        state.fishes.push(fish);
      }
    }
  }

  return plat;
}
