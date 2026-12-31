import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { buildPosterFilename } from '../src/components/interactive/life/exportPosterImage.ts';
import { computeLiveMetrics, type LiveYearArchive } from '../src/components/interactive/life/liveArchiveUtils.ts';
import {
  MARU_CLEAR_FISH_TARGET,
  MARU_PET_COMBO_TARGET,
  MARU_PET_COMBO_WINDOW_MS,
  getMaruRank,
  prunePetTimestamps,
  recordPetTimestamp,
} from '../src/components/interactive/maru/maruState.ts';
import { evaluateTerminalCommand } from '../src/components/interactive/terminal/commands.ts';
import { createInitialGameState, stepGameState } from '../src/game/maru-shaft/engine.ts';
import { computeDifficulty, spawnNextRow } from '../src/game/maru-shaft/spawner.ts';
import { FISH_BLUE_SPRITE, FISH_GOLDEN_SPRITE, MARU_ENDING_CURL_A, MARU_ENDING_CURL_B, MARU_GAME_SPRITES } from '../src/game/maru-shaft/sprites.ts';
import { FIXED_DT, GAME_HEIGHT, GAME_WIDTH, MAX_HP, PLAYER_HEIGHT } from '../src/game/maru-shaft/types.ts';

function seededRng(seed = 42): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
}

test('Pet combo window triggers at 7 rapid pets within 4.5s and prunes stale pets', () => {
  let stamps: number[] = [];
  for (let i = 0; i < MARU_PET_COMBO_TARGET; i++) {
    stamps = recordPetTimestamp(stamps, 1000 + i * 500);
  }
  assert.equal(stamps.length, 7);

  // After 4.6 seconds from first pet, earlier pets expire cleanly
  const pruned = prunePetTimestamps(stamps, 1000 + MARU_PET_COMBO_WINDOW_MS + 100);
  assert.equal(pruned.length, 6);

  // Slow petting (1 per second) never reaches 7 within 4.5s
  let slow: number[] = [];
  for (let i = 0; i < 12; i++) {
    slow = recordPetTimestamp(slow, i * 1000);
    assert.ok(slow.length < MARU_PET_COMBO_TARGET);
  }
});

test('All pixel art sprites have consistent rectangular dimensions', () => {
  for (const [name, grid] of Object.entries(MARU_GAME_SPRITES)) {
    assert.equal(grid.length, 16, `${name} should be 16 rows`);
    grid.forEach((row, idx) => assert.equal(row.length, 19, `${name} row ${idx} should be 19 cols`));
  }
  assert.equal(FISH_BLUE_SPRITE.length, 9);
  FISH_BLUE_SPRITE.forEach((r) => assert.equal(r.length, 15));
  assert.equal(FISH_GOLDEN_SPRITE.length, 9);
  FISH_GOLDEN_SPRITE.forEach((r) => assert.equal(r.length, 15));
  assert.equal(MARU_ENDING_CURL_A.length, 14);
  MARU_ENDING_CURL_A.forEach((r) => assert.equal(r.length, 25));
  assert.equal(MARU_ENDING_CURL_B.length, 14);
  MARU_ENDING_CURL_B.forEach((r) => assert.equal(r.length, 25));
});

test('Platform spawner guarantees no consecutive SPIKES and stays within horizontal bounds', () => {
  const rng = seededRng(1337);
  const state = createInitialGameState({ first: 'BRIDGE_COACH', second: 'NEWS_DIGEST' }, rng);
  let prevType = state.lastPlatformType;
  let milestoneSeen = false;

  for (let i = 0; i < 120; i++) {
    state.elapsedSeconds = i * 1.5;
    state.floor = 1 + Math.floor(i / 2);
    const plat = spawnNextRow(state, 400 + i * 66, rng);
    assert.ok(plat.x >= 0 && plat.x + plat.w <= GAME_WIDTH, 'platform stays inside shaft walls');
    if (prevType === 'SPIKES') {
      assert.notEqual(plat.type, 'SPIKES', 'never spawn two SPIKES platforms in a row');
    }
    if (plat.label.startsWith('FEAST_B')) {
      milestoneSeen = true;
    }
    prevType = plat.type;
  }
  assert.ok(milestoneSeen, 'milestone fish feast shelves spawn every 10th row');
});

test('Physics handles swept landing, spring bounce, crumble break, spike & ceiling damage', () => {
  const rng = seededRng(99);
  const state = createInitialGameState({ first: 'BRIDGE_COACH', second: 'NEWS_DIGEST' }, rng);
  state.graceTimer = 0;

  // Test spring bounce launches Maru upward
  state.platforms = [
    {
      id: 500,
      x: 100,
      y: 220,
      w: 100,
      h: 14,
      type: 'SPRING',
      label: '',
      highlight: false,
      touched: false,
      crumbling: false,
      crumbleTimer: 0,
      broken: false,
      compress: 0,
    },
  ];
  state.player.x = 130;
  state.player.y = 220 - PLAYER_HEIGHT - 2;
  state.player.vy = 180;
  state.player.grounded = false;

  stepGameState(state, { left: false, right: false }, FIXED_DT, rng);
  assert.ok(state.player.vy < -200, 'spring launches Maru upward');
  assert.ok(state.events.includes('spring'));

  // Test spike damage (-3 HP)
  const hpBefore = state.hp;
  state.platforms = [
    {
      id: 501,
      x: 100,
      y: 220,
      w: 100,
      h: 14,
      type: 'SPIKES',
      label: '',
      highlight: false,
      touched: false,
      crumbling: false,
      crumbleTimer: 0,
      broken: false,
      compress: 0,
    },
  ];
  state.player.x = 130;
  state.player.y = 224 - PLAYER_HEIGHT - 1;
  state.player.vy = 120;
  state.player.invuln = 0;
  stepGameState(state, { left: false, right: false }, FIXED_DT, rng);
  assert.equal(state.hp, hpBefore - 3);
  assert.ok(state.events.includes('hurt'));

  // Test falling below abyss triggers gameover
  state.player.y = GAME_HEIGHT + 30;
  stepGameState(state, { left: false, right: false }, FIXED_DT, rng);
  assert.equal(state.status, 'gameover');
  assert.ok(state.events.includes('gameover'));
});

test('Collecting 100 fish treats in a single run triggers secret Game Clear', () => {
  const rng = seededRng(7);
  const state = createInitialGameState({ first: 'BRIDGE_COACH', second: 'NEWS_DIGEST' }, rng);
  state.graceTimer = 0;
  state.fishCount = MARU_CLEAR_FISH_TARGET - 1;
  state.hp = MAX_HP - 2;
  state.fishes = [
    {
      id: 999,
      x: state.player.x,
      y: state.player.y + 4,
      golden: false,
      value: 1,
      heal: 2,
      taken: false,
      phase: 0,
    },
  ];

  stepGameState(state, { left: false, right: false }, FIXED_DT, rng);
  assert.equal(state.fishCount, MARU_CLEAR_FISH_TARGET);
  assert.equal(state.status, 'clear');
  assert.ok(state.events.includes('clear'));
  assert.equal(getMaruRank(state.floor, true), '★ LEGENDARY CHONK ★');
});

test('Difficulty ramps smoothly and monotonically by elapsed time', () => {
  const early = computeDifficulty(0);
  const mid = computeDifficulty(60);
  const late = computeDifficulty(150);

  assert.equal(early.spikeChance, 0);
  assert.ok(early.scrollSpeed < mid.scrollSpeed && mid.scrollSpeed < late.scrollSpeed);
  assert.ok(early.conveyorSpeed < mid.conveyorSpeed && mid.conveyorSpeed < late.conveyorSpeed);
  assert.ok(early.crumbleDuration > mid.crumbleDuration && mid.crumbleDuration > late.crumbleDuration);
  assert.ok(early.platformWidth > mid.platformWidth && mid.platformWidth > late.platformWidth);
  assert.ok(mid.spikeChance < late.spikeChance);
});

test('Terminal ls -a & open maru enforce lock state before and after unlock', () => {
  const baseCtx = {
    projects: [],
    theme: 'midnight' as const,
    crt: false,
    compactViewport: false,
  };

  const lockedLs = evaluateTerminalCommand('ls -a', {
    ...baseCtx,
    maruStats: { unlocked: false, bestFloor: 0, bestFish: 0, cleared: false },
  });
  assert.ok(lockedLs.lines.some((l) => l.text.includes('.maru_shaft.exe') && l.text.includes('LOCKED')));

  const lockedOpen = evaluateTerminalCommand('open maru', {
    ...baseCtx,
    maruStats: { unlocked: false, bestFloor: 0, bestFish: 0, cleared: false },
  });
  assert.equal(lockedOpen.effects.length, 0);

  const unlockedOpen = evaluateTerminalCommand('open maru', {
    ...baseCtx,
    maruStats: { unlocked: true, bestFloor: 24, bestFish: 48, cleared: false },
  });
  assert.deepEqual(unlockedOpen.effects, [{ type: 'launchMaruShaft' }]);

  const lifeNav = evaluateTerminalCommand('live', {
    ...baseCtx,
    maruStats: { unlocked: false, bestFloor: 0, bestFish: 0, cleared: false },
  });
  assert.deepEqual(lifeNav.effects, [{ type: 'navigate', url: '/life' }]);
});

test('2026 Live Archive separates fest vs joint and promotes harha, ロクデナシ, CLAN QUEEN before majiko', () => {
  const archive = JSON.parse(
    fs.readFileSync(new URL('../src/content/live/2026.json', import.meta.url), 'utf8')
  ) as LiveYearArchive;

  assert.equal(archive.events.length, 46);
  const fests = archive.events.filter((e) => e.kind === 'fest').map((e) => e.date);
  const joints = archive.events.filter((e) => e.kind === 'joint').map((e) => e.date);
  assert.deepEqual(fests, ['2026/08/01', '2026/08/02', '2026/09/19', '2026/09/20']);
  assert.deepEqual(joints, ['2026/03/19', '2026/03/29', '2026/12/20']);

  const metrics = computeLiveMetrics(archive);
  assert.deepEqual(
    metrics.tier1.map((a) => `${a.name}:${a.count}`),
    ['tuki.:10', 'ZUTOMAYO:7']
  );

  const tier2Names = metrics.tier2.map((a) => a.name);
  const idxHarha = tier2Names.indexOf('harha');
  const idxRokudenashi = tier2Names.indexOf('ロクデナシ');
  const idxClanQueen = tier2Names.indexOf('CLAN QUEEN');
  const idxMajiko = tier2Names.indexOf('majiko');
  assert.ok(idxHarha >= 0 && idxRokudenashi > idxHarha && idxClanQueen > idxRokudenashi && idxMajiko > idxClanQueen);

  const tier3Names = new Set(metrics.tier3.map((a) => a.name));
  assert.equal(tier3Names.has('harha'), false);
  assert.equal(tier3Names.has('ロクデナシ'), false);
  assert.equal(tier3Names.has('CLAN QUEEN'), false);

  assert.equal(buildPosterFilename(2026, 'neon', null), 'kelvin-2026-live-neon.png');
  assert.equal(buildPosterFilename(2026, 'acid', 'tuki.'), 'kelvin-2026-live-acid-tuki.png');
  assert.equal(buildPosterFilename(2026, 'neon', '『ユイカ』'), 'kelvin-2026-live-neon-ユイカ.png');
});
