// Approved Option A Silver Classic Tabby palette + crisp 15x9 pixel fish + Posture 2 curled ending sprite
export const SPRITE_PALETTE: Record<string, string> = {
  O: '#12141a', // 1px dark outline
  K: '#0c0e12', // pupil / eye
  D: '#363d4a', // charcoal classic tabby stripe
  M: '#707988', // mid-grey shade
  S: '#a8b1be', // silver shorthair base fur
  L: '#d6dce5', // bright silver highlight
  W: '#f6f8fb', // crisp white muzzle / chest / paws / fish belly
  P: '#e4b8c2', // soft pastel pink inner ear
  G: '#c6dc64', // pale yellow-green iris
  N: '#ce7262', // terracotta nose
  B: '#f096a4', // rosy happy blush
  E: '#10b981', // emerald accent
  e: '#34d399', // bright emerald highlight
  R: '#f43f5e', // coral danger / exclamation
  Y: '#f59e0b', // warm amber spark / golden fish
  y: '#fde047', // bright golden highlight
  g: '#b45309', // deep gold gill shade
  C: '#7dd3fc', // sky-cyan fish highlight
  F: '#38bdf8', // vivid sky-blue fish back & fins
  f: '#0284c7', // deep ocean-blue fish gill accent
};

// 19x16 Maru gameplay sprites (100% consistent with approved Option A)
export const MARU_GAME_SPRITES = {
  idle: [
    '...................',
    '...................',
    '...OO.....OO.......',
    '...OPOOOOOPO.......',
    '...OSDSDSDSO.......',
    '..OOSLLLLLSOO......',
    '...OSKLLLKSO.......',
    '..OOSGWNWGSOO......',
    '....OSWWWSO........',
    '...OSDWWWDSO....OO.',
    '..OSLLWWWLLSO..ODSO',
    '..ODSLWWWLDSO..OSLO',
    '..OSLLSSSLSSO.ODSO.',
    '..OOWWSSSWWOOOSLO..',
    '...OOOOOOOOOOOOO...',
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
  run1: [
    '...................',
    '...................',
    '......OO.....OO....',
    '......OPOOOOOPO....',
    '......OSDSDSDSO....',
    '.....OOSLLLLLSOO...',
    '......OSLKLLLKO....',
    '.....OOSLGWNWGOO...',
    '.OO....OSWWWSO.....',
    'ODSO..OSDWWWDSO....',
    '.OSLOOSLLWWWLLSO...',
    '..OOSODSLWWWLDSO...',
    '....OOSLLSSSLSSO...',
    '...OOWWOO..OOWWOO..',
    '....OOO......OOO...',
    '...................',
  ],
  run2: [
    '...................',
    '......OO.....OO....',
    '......OPOOOOOPO....',
    '......OSDSDSDSO....',
    '.....OOSLLLLLSOO...',
    '......OSLKLLLKO....',
    '.....OOSLGWNWGOO...',
    '.......OSWWWSO.....',
    '..OO..OSDWWWDSO....',
    '.ODSOOSLLWWWLLSO...',
    '..OOSODSLWWWLDSO...',
    '....OOSLLSSSLSSO...',
    '.....OOWWSSWWOO....',
    '......OOOOOOOO.....',
    '...................',
    '...................',
  ],
  fall: [
    '..............OO...',
    '..............ODSO.',
    '...OO.....OO..OSLO.',
    '...OPOOOOOPO..ODSO.',
    '...OSDSDSDSO..OSLO.',
    '..OOSLLLLLSOO.ODSO.',
    '...OSKLLLKSO..OSLO.',
    '..OOSGWNWGSOO.ODSO.',
    '....OSWWWSO...OSLO.',
    '..OOSDWWWDSO.ODSO..',
    '.OWSLLWWWLLSWOSO...',
    '.OODSLWWWLDSOO.....',
    '...OSLLSSSLSO......',
    '..OOWWO..OWWOO.....',
    '...OOO....OOO......',
    '...................',
  ],
  hurt: [
    '.R.............R...',
    '..R.OO.....OO.R....',
    '...OPOOOOOPO.......',
    '...OSDSDSDSO.......',
    '..OOSLLLLLSOO......',
    '..OOKLLLLLKOO......',
    '...OSKLLLKSO.......',
    '..OOKBWNWBKOO......',
    '....OSWWWSO........',
    '...OSDWWWDSO...OO..',
    '..OWSLWWWLWSO.ODSO.',
    '..OODSLWWWLDO.OSLO.',
    '...OSLLSSSLSOODSO..',
    '..OOWW....WWOO.....',
    '...OOO....OOO......',
    '...................',
  ],
} as const;

// Approved 15x9 Mackerel/Sardine Pixel Fish Treat (+1 fish, +2 HP)
export const FISH_BLUE_SPRITE = [
  '.......OOO.....',
  '.OO...OFFFOO...',
  'OFFO..OCCCFFO..',
  '.OFFOOCCFfWKFO.',
  '..OFFFWWWfWWWFO',
  '.OFFOOWWWfWWFO.',
  'OFFO..OOWWWOO..',
  '.OO....OFOOO...',
  '.......OOO.....',
] as const;

// Golden Bonus Fish Treat (+3 fish, +3 HP — appears from B08F+ and milestone floors)
export const FISH_GOLDEN_SPRITE = [
  '.......OOO.....',
  '.OO...OYYYOO...',
  'OYYO..OyyyYYO..',
  '.OYYOOyyYgWKYO.',
  '..OYYYWWWgWWWY0'.replace('0', 'O'),
  '.OYYOOWWWgWWYO.',
  'OYYO..OOWWWOO..',
  '.OO....OYOOO...',
  '.......OOO.....',
] as const;

// Approved Posture 2 — Cozy Curled Side-Nap (25x14, 2-frame peaceful breathing)
export const MARU_ENDING_CURL_A = [
  '.........................',
  '.........................',
  '..........OOOOOOOO.......',
  '........OOSLDSDSDSOO.....',
  '.......OSLLDSLSLSLDSO....',
  '..OO.OOSDSLSSLSLSSLLSO...',
  '.OPOOOPOSLLDSLSLDSLSSO...',
  '.OSDSDSDOSLSLWWWWLSLSSO..',
  'OOSLLLLSOSLLWWWWWWLSLSOO.',
  '.OSKLLKSOSLWWWWWWWWLSSDO.',
  'OOBWNWBOOSWWWWWWWWWLSDSO.',
  '.OOWWWOOOWWWWWWWWWWWOSLO.',
  '..OOOOOOOOOOOOOOOOOOOOO..',
  '.........................',
] as const;

export const MARU_ENDING_CURL_B = [
  '.........................',
  '..........OOOOOOOO.......',
  '........OOSLDSDSDSOO.....',
  '.......OSLLDSLSLSLDSO....',
  '......OSDSLSSLSLSSLLSO...',
  '..OO.OOSLLDSLSLDSLSLSO...',
  '.OPOOOPOSLSLWWWWLSLSSSO..',
  '.OSDSDSDOSLLWWWWWWLSLSO..',
  'OOSLLLLSOSLWWWWWWWWLSSOO.',
  '.OSKLLKSOSWWWWWWWWWLSSDO.',
  'OOBWNWBOOSWWWWWWWWWLSDSO.',
  '.OOWWWOOOWWWWWWWWWWWOSLO.',
  '..OOOOOOOOOOOOOOOOOOOOO..',
  '.........................',
] as const;

export const ENDING_FISHBONE = [
  'O..O.O..OO.',
  'OO.O.O.OWKO',
  '.OOOOOOOOOO',
  'OO.O.O.OWOO',
  'O..O.O..OO.',
] as const;

export const ENDING_BOWL = [
  '..OOOOOOOOOO..',
  '.OeeeeeeeeeeO.',
  'OOEEEEEEEEEEOO',
  'OEEWWEEEEWWEEO',
  '.OEEEEEEEEEEO.',
  '..OOOOOOOOOO..',
] as const;

export function drawPixelGrid(
  ctx: CanvasRenderingContext2D,
  grid: readonly string[],
  ox: number,
  oy: number,
  scale: number,
  flipX = false
): void {
  const h = grid.length;
  const w = grid[0].length;
  for (let y = 0; y < h; y++) {
    const row = grid[y];
    for (let x = 0; x < w; x++) {
      const fill = SPRITE_PALETTE[row[x]];
      if (!fill) continue;
      ctx.fillStyle = fill;
      const dx = flipX ? ox + (w - 1 - x) * scale : ox + x * scale;
      ctx.fillRect(Math.round(dx), Math.round(oy + y * scale), scale, scale);
    }
  }
}
