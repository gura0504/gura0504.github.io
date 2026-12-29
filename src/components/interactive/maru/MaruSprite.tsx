import React, { useMemo } from 'react';

export type MaruMood = 'idle' | 'happy' | 'vibing' | 'coding' | 'curious' | 'overcharge' | 'leap';

interface MaruSpriteProps {
  mood: MaruMood;
  /** Render width in px (height preserves exact 19:16 pixel aspect ratio). */
  size?: number;
}

// Color palette sampled from Maru (Silver Classic Tabby American Shorthair)
const PALETTE: Record<string, string> = {
  O: '#12141a', // crisp 1px dark outline
  K: '#0c0e12', // deep black pupil / eye
  D: '#363d4a', // charcoal classic tabby stripe
  M: '#707988', // mid-grey shade
  S: '#a8b1be', // silver shorthair base fur
  L: '#d6dce5', // bright silver highlight fur
  W: '#f6f8fb', // crisp white muzzle / chest / paws
  P: '#e4b8c2', // soft pastel pink inner ear
  G: '#c6dc64', // Maru's pale yellow-green iris
  N: '#ce7262', // Maru's terracotta-pink nose
  B: '#f096a4', // rosy happy blush
  E: '#10b981', // emerald headphones / CRT accent
  e: '#34d399', // bright emerald highlight
  R: '#f43f5e', // coral exclamation mark
  Y: '#f59e0b', // amber overcharge spark
};

// Approved Option A — Seated Mini Chibi Maru (19x16, body + head without animated tail tip)
const MARU_BODY_GRID: string[] = [
  '...................', // 00
  '...................', // 01
  '...OO.....OO.......', // 02  ears
  '...OPOOOOOPO.......', // 03  pastel pink inner ears
  '...OSDSDSDSO.......', // 04  3 neat forehead tabby bars
  '..OOSLLLLLSOO......', // 05  top whiskers + smooth silver brow
  '...OSKLLLKSO.......', // 06  close-set eyes (1px gap from center nose)
  '..OOSGWNWGSOO......', // 07  yellow-green iris + white cheeks + terracotta nose
  '....OSWWWSO........', // 08  chibi neck tuck
  '...OSDWWWDSO.......', // 09  shoulder tabby + white chest bib
  '..OSLLWWWLLSO......', // 10  plump seated silhouette
  '..ODSLWWWLDSO......', // 11  classic flank stripes
  '..OSLLSSSLSSO......', // 12
  '..OOWWSSSWWOO......', // 13  cute white front paws
  '...OOOOOOOOOOOOO...', // 14  crisp flat seated base
  '...................', // 15
];

// Curled ringed tabby tail (separated for gentle stepped tail wag)
const MARU_TAIL_GRID: string[] = [
  '...................', // 00
  '...................', // 01
  '...................', // 02
  '...................', // 03
  '...................', // 04
  '...................', // 05
  '...................', // 06
  '...................', // 07
  '...................', // 08
  '................OO.', // 09
  '...............ODSO', // 10
  '...............OSLO', // 11
  '..............ODSO.', // 12
  '.............OSLO..', // 13
  '...................', // 14
  '...................', // 15
];

// Extended combo / wake-up grids matching approved Option A 19x16 proportions
const FULL_POSE_GRIDS: Partial<Record<MaruMood, string[]>> = {
  curious: [
    '...............ee..',
    '...OO.....OO..e..e.',
    '...OPOOOOOPO....e..',
    '...OSDSDSDSO...e...',
    '..OOSLLLLLSOO......',
    '...OSKLLLKSO...e...',
    '..OOSGWNWGSOO......',
    '....OSWWWSO........',
    '...OSDWWWDSO.......',
    '..OSLLWWWLLSO......',
    '..ODSLWWWLDSO......',
    '..OSLLSSSLSSO......',
    '..OSLLSSSLSSO......',
    '..OOWWSSSWWOO......',
    '...OOOOOOOOOOOOO...',
    '...................',
  ],
  overcharge: [
    '..e...........e....',
    '...OO..Y..OO...e...',
    '...OPOOOOOPO.......',
    '..eOSDSDSDSO.Y.....',
    '..OOSLLLLLSOO......',
    '...OSeLLLeSO...e...',
    '..OOSGWNWGSOO......',
    '....OSWWWSO........',
    '..eOSDWWWDSO.......',
    '..OSLLWWWLLSO......',
    '..ODSLWWWLDSO......',
    '..OSLLSSSLSSO......',
    '..OOWWSSSWWOO......',
    '...OOOOOOOOOOOOO...',
    '....e.........e....',
    '...................',
  ],
  leap: [
    '...............RR..',
    '...OO.....OO...RR..',
    '...OPOOOOOPO...RR..',
    '...OSDSDSDSO.......',
    '..OOSLLLLLSOO..RR..',
    '...OSKLLLKSO.......',
    '..OOSGWNWGSOO......',
    '....OSWWWSO........',
    '...OSDWWWDSO.......',
    '..OSLLWWWLLSO......',
    '..ODSLWWWLDSO..OO..',
    '..OOWWSSSWWOO.ODSO.',
    '...OO.OOO.OO..OSLO.',
    '..............ODSO.',
    '..............OSLO.',
    '...............OO..',
  ],
};

const MOOD_OVERRIDES: Partial<Record<MaruMood, Record<string, string>>> = {
  happy: {
    '5,6': 'K',
    '9,6': 'K',
    '5,7': 'W',
    '9,7': 'W',
    '4,7': 'B',
    '10,7': 'B',
  },
  coding: {
    '4,6': 'O',
    '5,6': 'e',
    '6,6': 'O',
    '7,6': 'O',
    '8,6': 'O',
    '9,6': 'e',
    '10,6': 'O',
  },
  vibing: {
    '5,1': 'E',
    '6,1': 'E',
    '7,1': 'E',
    '8,1': 'E',
    '9,1': 'E',
    '4,2': 'E',
    '10,2': 'E',
    '2,4': 'E',
    '2,5': 'e',
    '12,4': 'E',
    '12,5': 'e',
  },
};

interface PixelRun {
  x: number;
  y: number;
  w: number;
  fill: string;
}

function compileRuns(grid: string[], overrides?: Record<string, string>): PixelRun[] {
  const runs: PixelRun[] = [];
  const h = grid.length;
  const w = grid[0].length;
  for (let y = 0; y < h; y++) {
    let x = 0;
    while (x < w) {
      const ch = (overrides && overrides[`${x},${y}`]) || grid[y][x];
      const fill = PALETTE[ch];
      if (!fill) {
        x++;
        continue;
      }
      let run = 1;
      while (x + run < w) {
        const nextCh = (overrides && overrides[`${x + run},${y}`]) || grid[y][x + run];
        if (nextCh !== ch) break;
        run++;
      }
      runs.push({ x, y, w: run, fill });
      x += run;
    }
  }
  return runs;
}

export const MaruSprite: React.FC<MaruSpriteProps> = ({ mood, size = 76 }) => {
  const hasIntegratedTail = mood === 'leap';
  const bodyRuns = useMemo(() => {
    const customGrid = FULL_POSE_GRIDS[mood];
    if (customGrid) return compileRuns(customGrid);
    return compileRuns(MARU_BODY_GRID, MOOD_OVERRIDES[mood]);
  }, [mood]);

  const tailRuns = useMemo(() => compileRuns(MARU_TAIL_GRID), []);
  const height = Math.round((size * 16) / 19);

  return (
    <svg
      width={size}
      height={height}
      viewBox="0 0 19 16"
      shapeRendering="crispEdges"
      className={`maru-svg maru-svg--${mood}`}
      aria-hidden="true"
    >
      {/* Animated Classic Tabby Ringed Tail */}
      {!hasIntegratedTail && (
        <g className="maru-tail">
          {tailRuns.map((r, i) => (
            <rect key={i} x={r.x} y={r.y} width={r.w} height={1} fill={r.fill} />
          ))}
        </g>
      )}

      {/* Seated / Active Mini Chibi Maru */}
      <g className="maru-body">
        {bodyRuns.map((r, i) => (
          <rect key={i} x={r.x} y={r.y} width={r.w} height={1} fill={r.fill} />
        ))}

        {/* Natural periodic blink in idle mode */}
        {mood === 'idle' && (
          <g className="maru-blink-lids">
            <rect x="5" y="6" width="1" height="1" fill="#a8b1be" />
            <rect x="5" y="7" width="1" height="1" fill="#0c0e12" />
            <rect x="9" y="6" width="1" height="1" fill="#a8b1be" />
            <rect x="9" y="7" width="1" height="1" fill="#0c0e12" />
          </g>
        )}

        {/* Floating Pixel Eighth Note when synth is playing */}
        {mood === 'vibing' && (
          <g className="maru-note">
            <rect x="15" y="2" width="2" height="1" fill="#34d399" />
            <rect x="15" y="3" width="1" height="1" fill="#34d399" />
            <rect x="14" y="4" width="2" height="1" fill="#34d399" />
          </g>
        )}
      </g>
    </svg>
  );
};
