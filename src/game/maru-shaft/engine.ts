import { computeDifficulty, spawnNextRow } from './spawner';
import {
  CEILING_SPIKE_Y,
  FISH_CLEAR_TARGET,
  FLOOR_SPACING,
  GAME_HEIGHT,
  GAME_WIDTH,
  MAX_HP,
  PLAYER_HEIGHT,
  PLAYER_WIDTH,
  type GameState,
  type HudSnapshot,
  type InputState,
} from './types';

export interface InitialProjectLabels {
  first: string;
  second: string;
  third?: string;
}

export function createInitialGameState(
  labels: InitialProjectLabels = { first: 'BRIDGE_COACH', second: 'NEWS_DIGEST' },
  rng: () => number = Math.random
): GameState {
  const state: GameState = {
    status: 'playing',
    hp: MAX_HP,
    maxHp: MAX_HP,
    floor: 1,
    fishCount: 0,
    elapsedSeconds: 0,
    scrollDist: 0,
    speed: 52,
    graceTimer: 0.9,
    reason: '',
    nextEntityId: 1,
    lastSafeCenterX: GAME_WIDTH / 2,
    lastPlatformType: 'NORMAL',
    spawnedRows: 0,
    player: {
      x: Math.round(GAME_WIDTH / 2 - PLAYER_WIDTH / 2),
      y: 162 - PLAYER_HEIGHT,
      vx: 0,
      vy: 0,
      facing: 1,
      grounded: true,
      invuln: 0,
      hurtTimer: 0,
      squishTimer: 0.14,
      onPlatformId: null,
    },
    platforms: [],
    fishes: [],
    particles: [],
    events: [],
  };

  // Starting platforms mirror the rearranged floating Retro-OS project windows!
  const firstPlat = spawnNextRow(state, 162, rng, {
    type: 'NORMAL',
    x: 112,
    w: 98,
    label: labels.first,
    highlight: true,
    skipFish: true,
  });
  firstPlat.touched = true;
  state.player.onPlatformId = firstPlat.id;

  spawnNextRow(state, 162 + FLOOR_SPACING, rng, {
    type: 'NORMAL',
    x: 162,
    w: 98,
    label: labels.second,
    highlight: true,
    skipFish: false,
  });

  // Pre-populate remaining visible shaft rows (3rd shelf mirrors unlocked MARU_SHAFT.EXE window!)
  let nextY = 162 + FLOOR_SPACING * 2;
  if (labels.third) {
    spawnNextRow(state, nextY, rng, {
      type: 'NORMAL',
      x: 64,
      w: 98,
      label: labels.third,
      highlight: true,
      skipFish: false,
    });
    nextY += FLOOR_SPACING;
  }

  while (nextY <= GAME_HEIGHT + FLOOR_SPACING) {
    spawnNextRow(state, nextY, rng);
    nextY += FLOOR_SPACING;
  }

  return state;
}

function addPopText(state: GameState, x: number, y: number, text: string, color: string): void {
  state.particles.push({
    x,
    y,
    vx: 0,
    vy: -32,
    life: 0.72,
    maxLife: 0.72,
    color,
    size: 2,
    text,
  });
}

function addDustBurst(state: GameState, cx: number, y: number, color: string, count = 4): void {
  for (let i = 0; i < count; i++) {
    const dir = i % 2 === 0 ? -1 : 1;
    state.particles.push({
      x: cx + dir * (4 + i * 2),
      y,
      vx: dir * (18 + i * 10),
      vy: -14 - i * 6,
      life: 0.28,
      maxLife: 0.28,
      color,
      size: 3,
    });
  }
}

export function stepGameState(
  state: GameState,
  input: InputState,
  dt: number,
  rng: () => number = Math.random
): void {
  state.events.length = 0;
  if (state.status !== 'playing') return;

  // Step particles even during initial ready grace
  for (const pt of state.particles) {
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.life -= dt;
  }
  state.particles = state.particles.filter((pt) => pt.life > 0);

  if (state.player.squishTimer > 0) {
    state.player.squishTimer = Math.max(0, state.player.squishTimer - dt);
  }

  // Brief grace period right after Maru lands so the player sees the shaft before scrolling starts
  if (state.graceTimer > 0) {
    state.graceTimer -= dt;
    if (input.left || input.right) {
      state.graceTimer = 0;
    } else {
      return;
    }
  }

  // Advance elapsed play time & compute smooth time-based difficulty
  state.elapsedSeconds += dt;
  const diff = computeDifficulty(state.elapsedSeconds);

  const p = state.player;
  const moveSpeed = 186;
  p.vx = 0;
  if (input.left && !input.right) {
    p.vx = -moveSpeed;
    p.facing = -1;
  } else if (input.right && !input.left) {
    p.vx = moveSpeed;
    p.facing = 1;
  }

  // Smooth time-based scroll ramp
  state.speed = diff.scrollSpeed;
  const dyScroll = state.speed * dt;
  state.scrollDist += dyScroll;
  state.floor = 1 + Math.floor(state.scrollDist / FLOOR_SPACING);

  // Move platforms & fish upward with the shaft
  let lowestY = 0;
  for (const plat of state.platforms) {
    plat.y -= dyScroll;
    if (plat.y > lowestY) lowestY = plat.y;

    if (plat.compress > 0) {
      plat.compress = Math.max(0, plat.compress - dt * 5.5);
    }
    if (plat.crumbling && !plat.broken) {
      plat.crumbleTimer -= dt;
      if (plat.crumbleTimer <= 0) {
        plat.broken = true;
        addDustBurst(state, plat.x + plat.w / 2, plat.y + 6, '#e6e3da', 6);
      }
    }
  }

  for (const f of state.fishes) {
    f.y -= dyScroll;
  }

  // Spawn new rows smoothly below viewport
  while (lowestY < GAME_HEIGHT + FLOOR_SPACING * 0.4) {
    lowestY += FLOOR_SPACING;
    spawnNextRow(state, lowestY, rng);
  }

  // Cleanup off-screen entities
  state.platforms = state.platforms.filter((pl) => pl.y > -32);
  state.fishes = state.fishes.filter((f) => !f.taken && f.y > -28);

  // Carry Maru up with the platform she was standing on & apply conveyor belt velocity
  const ridingPlat =
    p.grounded && p.onPlatformId !== null
      ? state.platforms.find((pl) => pl.id === p.onPlatformId && !pl.broken) ?? null
      : null;

  if (ridingPlat) {
    p.y -= dyScroll;
    if (ridingPlat.type === 'CONVEYOR_L') p.vx -= diff.conveyorSpeed;
    if (ridingPlat.type === 'CONVEYOR_R') p.vx += diff.conveyorSpeed;
  }

  // Integrate gravity & motion with swept bottom-edge collision
  const prevBottom = p.y + PLAYER_HEIGHT;
  p.vy = Math.min(370, p.vy + 820 * dt);
  p.x += p.vx * dt;
  p.y += p.vy * dt;

  // Clamp inside shaft walls
  p.x = Math.max(4, Math.min(GAME_WIDTH - PLAYER_WIDTH - 4, p.x));
  if (p.invuln > 0) p.invuln = Math.max(0, p.invuln - dt);
  if (p.hurtTimer > 0) p.hurtTimer = Math.max(0, p.hurtTimer - dt);

  const wasGrounded = p.grounded;
  p.grounded = false;
  p.onPlatformId = null;

  const footLeft = p.x + 8;
  const footRight = p.x + PLAYER_WIDTH - 8;
  const newBottom = p.y + PLAYER_HEIGHT;

  if (p.vy >= 0) {
    for (const plat of state.platforms) {
      if (plat.broken) continue;
      const platTop = plat.type === 'SPIKES' ? plat.y + 4 : plat.y;
      const crossedTop = prevBottom <= platTop + Math.max(8, dyScroll + 4) && newBottom >= platTop;
      const overlapX = footRight > plat.x + 2 && footLeft < plat.x + plat.w - 2;

      if (crossedTop && overlapX) {
        p.y = platTop - PLAYER_HEIGHT;
        p.vy = 0;
        p.grounded = true;
        p.onPlatformId = plat.id;

        if (!wasGrounded) {
          p.squishTimer = 0.1;
          addDustBurst(state, p.x + PLAYER_WIDTH / 2, platTop, '#cbd5e1', 4);
        }

        if (plat.type === 'SPRING') {
          p.vy = -275;
          p.grounded = false;
          p.onPlatformId = null;
          plat.compress = 1;
          state.events.push('spring');
        } else if (plat.type === 'CRUMBLE' && !plat.crumbling) {
          plat.crumbling = true;
          plat.crumbleTimer = diff.crumbleDuration;
          state.events.push('crumble');
        } else if (plat.type === 'SPIKES') {
          if (p.invuln <= 0) {
            state.hp = Math.max(0, state.hp - 3);
            p.invuln = 0.9;
            p.hurtTimer = 0.45;
            state.events.push('hurt');
            addPopText(state, p.x + 10, p.y - 4, '-3 HP', '#f43f5e');
          }
        } else if (!plat.touched) {
          plat.touched = true;
          if (!wasGrounded) state.events.push('land');
          if (state.hp < state.maxHp) {
            state.hp = Math.min(state.maxHp, state.hp + 1);
          }
        }
        break;
      }
    }
  }

  // Collect Fish Treats (100 in a single run -> Secret Game Clear!)
  const cx = p.x + PLAYER_WIDTH / 2;
  const cy = p.y + PLAYER_HEIGHT / 2;

  for (const f of state.fishes) {
    if (f.taken) continue;
    const fx = f.x + 15;
    const fy = f.y + 9;
    if (Math.abs(cx - fx) < 25 && Math.abs(cy - fy) < 23) {
      f.taken = true;
      state.fishCount = Math.min(FISH_CLEAR_TARGET, state.fishCount + f.value);
      state.hp = Math.min(state.maxHp, state.hp + f.heal);
      state.events.push(f.golden ? 'golden-fish' : 'fish');
      addPopText(
        state,
        f.x + 4,
        f.y - 2,
        f.golden ? `+${f.value} ★` : `+${f.value}`,
        f.golden ? '#fde047' : '#38bdf8'
      );
      addDustBurst(state, fx, fy, f.golden ? '#fde047' : '#7dd3fc', 5);

      if (state.fishCount >= FISH_CLEAR_TARGET) {
        state.status = 'clear';
        state.reason = '100 fish treats eaten in a single run!';
        state.events.push('clear');
        return;
      }
    }
  }

  // Top Ceiling Spikes collision
  if (p.y < CEILING_SPIKE_Y) {
    p.y = CEILING_SPIKE_Y + 4;
    p.vy = 108;
    p.grounded = false;
    p.onPlatformId = null;
    if (p.invuln <= 0) {
      state.hp = Math.max(0, state.hp - 4);
      p.invuln = 1.0;
      p.hurtTimer = 0.5;
      state.events.push('hurt');
      addPopText(state, p.x + 8, CEILING_SPIKE_Y + 12, '-4 HP', '#f43f5e');
    }
  }

  // Lose conditions
  if (state.hp <= 0) {
    state.status = 'gameover';
    state.reason = 'Maru ran out of HP!';
    state.events.push('gameover');
  } else if (p.y > GAME_HEIGHT + 24) {
    state.status = 'gameover';
    state.reason = 'Maru slipped into the midnight abyss!';
    state.events.push('gameover');
  }
}

export function getHudSnapshot(state: GameState): HudSnapshot {
  return {
    status: state.status,
    hp: state.hp,
    maxHp: state.maxHp,
    floor: state.floor,
    fish: state.fishCount,
    fishTarget: FISH_CLEAR_TARGET,
    reason: state.reason,
  };
}
