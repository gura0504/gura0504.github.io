import React, { useMemo } from 'react';

export type MaruMood = 'idle' | 'happy' | 'vibing' | 'coding';

interface MaruSpriteProps {
  mood: MaruMood;
  size?: number;
}

// Color palette sampled from Maru (Silver Classic Tabby American Shorthair)
const PALETTE: Record<string, string> = {
  O: '#10131a', // crisp dark pixel outline
  K: '#0a0c12', // deep pupil / crisp tabby eyeliner
  D: '#282f3c', // charcoal classic tabby stripes & rings
  M: '#5f6978', // mid-slate tabby shading
  S: '#b0b9c6', // signature American Shorthair silver fur
  L: '#dae0e8', // bright silver-white fur highlights
  W: '#f6f8fb', // crisp white peanut muzzle, chin, chest & eye sparkle
  P: '#dcb2bc', // soft dusty-pink inner ears
  G: '#cbde72', // Maru's iconic round pale yellow-green (chartreuse) iris
  g: '#9ab04e', // subtle upper iris depth under dark eyeliner
  N: '#ce705e', // Maru's terracotta-pink tabby nose
  B: '#ec909e', // rosy cheek blush when petted
  E: '#10b981', // emerald retro headphones / CRT accent
  e: '#34d399', // bright emerald highlight
};

// Verified symmetrical 32x32 pixel map of Maru seated (axis x=13; right cols 23..30 for animated tail)
const MARU_BASE_GRID: string[] = [
  '................................', // 00
  '................................', // 01
  '................................', // 02
  '....OO...............OO.........', // 03
  '...OSSO.............OSSO........', // 04
  '...OSPO.............OPSO........', // 05
  '..OSPPDO.OOOOOOOOO.ODPPSO.......', // 06
  '..OSPDLSSSDSDSDSDSSSLDPSO.......', // 07
  '..OSLLSSSSDSDSDSDSSSSLLSO.......', // 08
  '.OSLSSSSSSDLSLSLDSSSSSSLSO......', // 09
  '.ODSSSKKKLSSSSSSSLKKKSSSDO......', // 10
  '.OSMSKgWKgLSSLSSLgWKgKSMSO......', // 11
  'OMDSKKGKKGLSLLLSLGKKGKKSDMO.....', // 12
  'OSLLSSKGGLSSLLLSSLGGKSSLLSO.....', // 13
  'ODMLSSMDMLSWNNNWSLMDMSSLMDO.....', // 14
  'OSMSSLLLLWWWWNWWWWLLLLSSMSO.....', // 15
  '.OSLLSSLLWWWDWDWWWLLSSLLSO......', // 16
  '.OMDSSSSSWLWWWWWLWSSSSSDMO......', // 17
  '..OSSSSSSLLWWWWWLLSSSSSSO.......', // 18
  '...OOMSSSDDWWWWWDDSSSMOO........', // 19
  '...OSLLSSWWWWWWWWWSSLLSO........', // 20
  '..OSDDSSLWWWWWWWWWLSSDDSO.......', // 21
  '..OSSLSDSSWWWWWWWSSDSLSSO.......', // 22
  '..OSMDSDSSLWWWWWLSSDSDMSO.......', // 23
  '..OSSLSDSSSLWWWLSSSDSLSSO.......', // 24
  '..OSSDSSDDSSSSSSSDDSSDSSO.......', // 25
  '...OSLSSLLSSSSSSSLLSSLSO........', // 26
  '...OSDDSSDDSSSSSDDSSDDSO........', // 27
  '...OSLLSSLLSSSSSLLSSLLSO........', // 28
  '...OWWWSSWWSSSSSWWSSWWWO........', // 29
  '....OOOO..OOOOOOO..OOOO.........', // 30
  '................................', // 31
];

// Ringed silver-and-charcoal classic tabby tail (animated separately)
const MARU_TAIL_GRID: string[] = [
  '................................', // 00
  '................................', // 01
  '................................', // 02
  '................................', // 03
  '................................', // 04
  '................................', // 05
  '................................', // 06
  '................................', // 07
  '................................', // 08
  '................................', // 09
  '................................', // 10
  '................................', // 11
  '................................', // 12
  '................................', // 13
  '..........................OOO...', // 14
  '.........................ODDSO..', // 15
  '.........................OSLSO..', // 16
  '.........................ODDSO..', // 17
  '........................OSLSO...', // 18
  '........................ODDSO...', // 19
  '........................OSLSO...', // 20
  '.......................ODDSO....', // 21
  '.......................OSLSO....', // 22
  '......................ODDSO.....', // 23
  '......................OSLSO.....', // 24
  '.....................ODDSO......', // 25
  '....................OSSO........', // 26
  '................................', // 27
  '................................', // 28
  '................................', // 29
  '................................', // 30
  '................................', // 31
];

interface PixelRun {
  x: number;
  y: number;
  w: number;
  fill: string;
}

function compileRuns(grid: string[]): PixelRun[] {
  const runs: PixelRun[] = [];
  for (let y = 0; y < grid.length; y++) {
    const row = grid[y];
    let x = 0;
    while (x < row.length) {
      const ch = row[x];
      const fill = PALETTE[ch];
      if (!fill) {
        x++;
        continue;
      }
      let w = 1;
      while (x + w < row.length && row[x + w] === ch) {
        w++;
      }
      runs.push({ x, y, w, fill });
      x += w;
    }
  }
  return runs;
}

export const MaruSprite: React.FC<MaruSpriteProps> = ({ mood, size = 76 }) => {
  const baseRuns = useMemo(() => compileRuns(MARU_BASE_GRID), []);
  const tailRuns = useMemo(() => compileRuns(MARU_TAIL_GRID), []);

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      shapeRendering="crispEdges"
      className={`maru-svg maru-svg--${mood}`}
      aria-hidden="true"
    >
      {/* Animated Classic Tabby Ringed Tail */}
      <g className="maru-tail">
        {tailRuns.map((r, i) => (
          <rect key={i} x={r.x} y={r.y} width={r.w} height={1} fill={r.fill} />
        ))}
      </g>

      {/* Seated Maru Body & Head */}
      <g className="maru-body">
        {baseRuns.map((r, i) => (
          <rect key={i} x={r.x} y={r.y} width={r.w} height={1} fill={r.fill} />
        ))}

        {/* Natural periodic blink eyelids in idle mode */}
        {mood === 'idle' && (
          <g className="maru-blink-lids">
            <rect x="5" y="10" width="5" height="4" fill="#b0b9c6" />
            <rect x="5" y="12" width="5" height="1" fill="#0a0c12" />
            <rect x="17" y="10" width="5" height="4" fill="#b0b9c6" />
            <rect x="17" y="12" width="5" height="1" fill="#0a0c12" />
          </g>
        )}

        {/* Happy purring ^ ^ eyes & rosy cheeks when petted */}
        {mood === 'happy' && (
          <g>
            {/* Left eye mask + arch */}
            <rect x="5" y="10" width="5" height="3" fill="#b0b9c6" />
            <rect x="5" y="13" width="5" height="2" fill="#dae0e8" />
            <rect x="5" y="13" width="1" height="1" fill="#0a0c12" />
            <rect x="6" y="12" width="1" height="1" fill="#0a0c12" />
            <rect x="7" y="11" width="1" height="1" fill="#0a0c12" />
            <rect x="8" y="12" width="1" height="1" fill="#0a0c12" />
            <rect x="9" y="13" width="1" height="1" fill="#0a0c12" />

            {/* Right eye mask + arch */}
            <rect x="17" y="10" width="5" height="3" fill="#b0b9c6" />
            <rect x="17" y="13" width="5" height="2" fill="#dae0e8" />
            <rect x="17" y="13" width="1" height="1" fill="#0a0c12" />
            <rect x="18" y="12" width="1" height="1" fill="#0a0c12" />
            <rect x="19" y="11" width="1" height="1" fill="#0a0c12" />
            <rect x="20" y="12" width="1" height="1" fill="#0a0c12" />
            <rect x="21" y="13" width="1" height="1" fill="#0a0c12" />

            {/* Rosy blush */}
            <rect x="3" y="15" width="2" height="1" fill="#ec909e" />
            <rect x="22" y="15" width="2" height="1" fill="#ec909e" />
          </g>
        )}

        {/* Pixel Coder Glasses with emerald CRT reflection when Terminal is open */}
        {mood === 'coding' && (
          <g>
            {/* Left lens frame */}
            <rect x="4" y="10" width="7" height="1" fill="#10131a" />
            <rect x="4" y="14" width="7" height="1" fill="#10131a" />
            <rect x="4" y="11" width="1" height="3" fill="#10131a" />
            <rect x="10" y="11" width="1" height="3" fill="#10131a" />
            {/* Bridge */}
            <rect x="11" y="11" width="5" height="1" fill="#10131a" />
            {/* Right lens frame */}
            <rect x="16" y="10" width="7" height="1" fill="#10131a" />
            <rect x="16" y="14" width="7" height="1" fill="#10131a" />
            <rect x="16" y="11" width="1" height="3" fill="#10131a" />
            <rect x="22" y="11" width="1" height="3" fill="#10131a" />
            {/* Emerald CRT glint */}
            <rect x="6" y="11" width="1" height="1" fill="#34d399" />
            <rect x="7" y="11" width="1" height="1" fill="#f6f8fb" />
            <rect x="18" y="11" width="1" height="1" fill="#34d399" />
            <rect x="19" y="11" width="1" height="1" fill="#f6f8fb" />
          </g>
        )}

        {/* Retro Emerald Lo-Fi Headphones + Floating Pixel Note when Synth is playing */}
        {mood === 'vibing' && (
          <g>
            {/* Headband */}
            <rect x="6" y="1" width="15" height="1" fill="#10131a" />
            <rect x="6" y="2" width="15" height="1" fill="#10b981" />
            <rect x="5" y="2" width="1" height="1" fill="#10131a" />
            <rect x="5" y="3" width="1" height="1" fill="#34d399" />
            <rect x="21" y="2" width="1" height="1" fill="#10131a" />
            <rect x="21" y="3" width="1" height="1" fill="#34d399" />
            {/* Left & Right Ear Cups */}
            <rect x="0" y="8" width="3" height="6" fill="#10131a" />
            <rect x="1" y="9" width="1" height="4" fill="#10b981" />
            <rect x="1" y="10" width="1" height="1" fill="#34d399" />
            <rect x="24" y="8" width="3" height="6" fill="#10131a" />
            <rect x="25" y="9" width="1" height="4" fill="#10b981" />
            <rect x="25" y="10" width="1" height="1" fill="#34d399" />
            {/* Floating Pixel Eighth Note */}
            <g className="maru-note">
              <rect x="27" y="2" width="3" height="1" fill="#34d399" />
              <rect x="27" y="3" width="1" height="3" fill="#34d399" />
              <rect x="26" y="5" width="2" height="2" fill="#34d399" />
            </g>
          </g>
        )}
      </g>
    </svg>
  );
};
