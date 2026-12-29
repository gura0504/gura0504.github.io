import type { ThemeMode } from '../../lib/osBus';
import {
  ENDING_BOWL,
  ENDING_FISHBONE,
  FISH_BLUE_SPRITE,
  FISH_GOLDEN_SPRITE,
  MARU_ENDING_CURL_A,
  MARU_ENDING_CURL_B,
  MARU_GAME_SPRITES,
  drawPixelGrid,
} from './sprites';
import {
  GAME_HEIGHT,
  GAME_WIDTH,
  type GameState,
  type Platform,
  type ShaftThemePalette,
} from './types';

export function getShaftPalette(mode: ThemeMode): ShaftThemePalette {
  if (mode === 'zine') {
    return {
      mode,
      shaftBg: '#ede9de',
      grid: 'rgba(16, 19, 25, 0.08)',
      ink: '#101319',
      paper: '#f4f2eb',
      barBg: '#101319',
      barAccent: '#047857',
      emerald: '#047857',
      danger: '#be123c',
      warm: '#b45309',
      text: '#101319',
    };
  }
  return {
    mode,
    shaftBg: '#070a10',
    grid: 'rgba(52, 211, 153, 0.08)',
    ink: '#0a0c10',
    paper: '#e6e3da',
    barBg: '#0f172a',
    barAccent: '#047857',
    emerald: '#34d399',
    danger: '#f43f5e',
    warm: '#f59e0b',
    text: '#f1f3f5',
  };
}

export function drawCeilingSpikes(
  ctx: CanvasRenderingContext2D,
  width: number,
  C: ShaftThemePalette
): void {
  ctx.fillStyle = C.ink;
  ctx.fillRect(0, 0, width, 6);
  ctx.fillStyle = C.danger;
  ctx.fillRect(0, 1, width, 3);
  for (let x = 2; x < width - 6; x += 10) {
    ctx.fillStyle = C.ink;
    ctx.fillRect(x, 6, 8, 3);
    ctx.fillRect(x + 1, 9, 6, 3);
    ctx.fillRect(x + 3, 12, 2, 3);
    ctx.fillStyle = C.danger;
    ctx.fillRect(x + 2, 6, 4, 4);
    ctx.fillStyle = '#fda4af';
    ctx.fillRect(x + 3, 6, 2, 2);
  }
}

export function drawPlatform(
  ctx: CanvasRenderingContext2D,
  p: Platform,
  t: number,
  C: ShaftThemePalette
): void {
  if (p.broken) return;
  const x = Math.round(p.x);
  const y = Math.round(p.y);
  const w = Math.round(p.w);
  const h = Math.round(p.h);

  if (p.type === 'NORMAL') {
    ctx.fillStyle = C.ink;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = p.highlight ? C.barAccent : C.barBg;
    ctx.fillRect(x + 2, y + 2, w - 4, h - 6);
    ctx.fillStyle = C.paper;
    ctx.fillRect(x + 2, y + h - 4, w - 4, 2);
    // Tiny Win95 close box
    ctx.fillStyle = C.paper;
    ctx.fillRect(x + w - 10, y + 4, 5, 5);
    // Emerald active LED
    ctx.fillStyle = '#34d399';
    ctx.fillRect(x + 5, y + 5, 3, 3);
    ctx.fillStyle = '#f3f1ea';
    ctx.font = 'bold 8px monospace';
    ctx.fillText(p.label.slice(0, 12), x + 11, y + 9);
  } else if (p.type === 'SPRING') {
    const comp = p.compress;
    const topY = Math.round(y + comp * 4);
    ctx.fillStyle = C.ink;
    ctx.fillRect(x + 8, topY + 6, w - 16, Math.max(2, h - 6 - Math.round(comp * 3)));
    ctx.fillStyle = '#34d399';
    for (let cx = x + 12; cx < x + w - 14; cx += 12) {
      ctx.fillRect(cx, topY + 7, 6, 2);
      ctx.fillRect(cx + 3, topY + 10, 6, 2);
    }
    ctx.fillStyle = C.ink;
    ctx.fillRect(x, topY, w, 8);
    ctx.fillStyle = '#34d399';
    ctx.fillRect(x + 2, topY + 2, w - 4, 4);
    ctx.fillStyle = '#f6f8fb';
    ctx.fillRect(x + 4, topY + 2, w - 14, 1);
  } else if (p.type === 'CONVEYOR_L' || p.type === 'CONVEYOR_R') {
    const dir = p.type === 'CONVEYOR_R' ? 1 : -1;
    ctx.fillStyle = C.ink;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
    ctx.fillStyle = C.warm;
    ctx.fillRect(x + 3, y + 3, 6, h - 6);
    ctx.fillRect(x + w - 9, y + 3, 6, h - 6);

    const innerSpan = Math.max(12, w - 22);
    const shift = Math.floor(t * 26 * dir) % 12;
    ctx.fillStyle = '#2dd4bf';
    for (let bx = x + 12; bx < x + w - 14; bx += 12) {
      let px = bx + shift;
      if (px < x + 10) px += innerSpan;
      if (px > x + w - 14) px -= innerSpan;
      if (dir > 0) {
        ctx.fillRect(px, y + 4, 2, 2);
        ctx.fillRect(px + 2, y + 6, 2, 2);
        ctx.fillRect(px, y + 8, 2, 2);
      } else {
        ctx.fillRect(px + 2, y + 4, 2, 2);
        ctx.fillRect(px, y + 6, 2, 2);
        ctx.fillRect(px + 2, y + 8, 2, 2);
      }
    }
  } else if (p.type === 'CRUMBLE') {
    const shakeX = p.crumbling ? Math.round(Math.sin(t * 64) * 2) : 0;
    ctx.fillStyle = C.ink;
    ctx.fillRect(x + shakeX, y, w, h);
    ctx.fillStyle = C.paper;
    ctx.fillRect(x + shakeX + 2, y + 2, w - 4, h - 4);
    ctx.fillStyle = C.ink;
    ctx.fillRect(x + shakeX + Math.floor(w * 0.35), y + 2, 2, 6);
    ctx.fillRect(x + shakeX + Math.floor(w * 0.35) + 2, y + 6, 2, 5);
    ctx.fillRect(x + shakeX + Math.floor(w * 0.68), y + 4, 2, 7);
    ctx.fillStyle = C.danger;
    ctx.font = 'bold 7px monospace';
    ctx.fillText('NOT_RESP', x + shakeX + 6, y + 10);
  } else if (p.type === 'SPIKES') {
    ctx.fillStyle = C.ink;
    ctx.fillRect(x, y + 6, w, h - 6);
    ctx.fillStyle = C.danger;
    ctx.fillRect(x + 2, y + 8, w - 4, h - 10);
    for (let sx = x + 3; sx < x + w - 7; sx += 8) {
      ctx.fillStyle = C.ink;
      ctx.fillRect(sx + 2, y, 2, 2);
      ctx.fillRect(sx + 1, y + 2, 4, 2);
      ctx.fillRect(sx, y + 4, 6, 2);
      ctx.fillStyle = '#fda4af';
      ctx.fillRect(sx + 2, y + 2, 2, 3);
    }
  }
}

export function renderShaftFrame(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  t: number,
  themeMode: ThemeMode
): void {
  const C = getShaftPalette(themeMode);

  // Background fill
  ctx.fillStyle = C.shaftBg;
  ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

  // Scrolling retro shaft grid
  ctx.strokeStyle = C.grid;
  ctx.lineWidth = 1;
  const offsetY = Math.floor(state.scrollDist) % 24;
  for (let y = -offsetY; y < GAME_HEIGHT; y += 24) {
    ctx.beginPath();
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(GAME_WIDTH, y + 0.5);
    ctx.stroke();
  }
  for (let x = 24; x < GAME_WIDTH; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x + 0.5, 0);
    ctx.lineTo(x + 0.5, GAME_HEIGHT);
    ctx.stroke();
  }

  // Subtle floor depth watermark
  ctx.fillStyle = C.grid;
  ctx.font = 'bold 42px monospace';
  ctx.fillText(`B${String(state.floor).padStart(2, '0')}F`, 18, GAME_HEIGHT - 22);

  // Platforms
  for (const plat of state.platforms) {
    drawPlatform(ctx, plat, t, C);
  }

  // Collectible Fish Treats (15x9 @ 2x integer pixel scale = 30x18)
  for (const f of state.fishes) {
    if (f.taken) continue;
    const bob = Math.round(Math.sin(t * 4.8 + f.phase) * 2);
    if (f.golden && Math.floor(t * 6 + f.phase) % 2 === 0) {
      ctx.fillStyle = '#fde047';
      ctx.fillRect(Math.round(f.x + 12), Math.round(f.y + bob - 5), 2, 4);
      ctx.fillRect(Math.round(f.x + 11), Math.round(f.y + bob - 4), 4, 2);
    }
    drawPixelGrid(
      ctx,
      f.golden ? FISH_GOLDEN_SPRITE : FISH_BLUE_SPRITE,
      f.x,
      f.y + bob,
      2
    );
  }

  // Maru Player (19x16 @ 2x integer pixel scale = 38x32)
  const p = state.player;
  const blinkHide = p.invuln > 0 && Math.floor(t * 16) % 2 === 0;
  if (!blinkHide) {
    let sprite: readonly string[] = MARU_GAME_SPRITES.idle;
    let flip = false;
    if (p.hurtTimer > 0) {
      sprite = MARU_GAME_SPRITES.hurt;
    } else if (!p.grounded) {
      sprite = MARU_GAME_SPRITES.fall;
      flip = p.facing < 0;
    } else if (Math.abs(p.vx) > 8) {
      sprite = Math.floor(t * 11) % 2 === 0 ? MARU_GAME_SPRITES.run1 : MARU_GAME_SPRITES.run2;
      flip = p.facing < 0;
    }
    const squishOffsetY = p.squishTimer > 0 ? 2 : 0;
    drawPixelGrid(ctx, sprite, p.x, p.y + squishOffsetY, 2, flip);
  }

  // Particles & Floating Text Popups
  for (const pt of state.particles) {
    const alpha = Math.max(0, Math.min(1, pt.life / pt.maxLife));
    ctx.save();
    ctx.globalAlpha = alpha;
    if (pt.text) {
      ctx.font = 'bold 10px monospace';
      ctx.fillStyle = '#0a0c10';
      ctx.fillText(pt.text, Math.round(pt.x) + 1, Math.round(pt.y) + 1);
      ctx.fillStyle = pt.color;
      ctx.fillText(pt.text, Math.round(pt.x), Math.round(pt.y));
    } else {
      ctx.fillStyle = pt.color;
      ctx.fillRect(Math.round(pt.x), Math.round(pt.y), pt.size, pt.size);
    }
    ctx.restore();
  }

  // Top Ceiling Spikes rendered on top
  drawCeilingSpikes(ctx, GAME_WIDTH, C);
}

function drawHeart(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, color: string): void {
  ctx.fillStyle = color;
  ctx.fillRect(x + s, y, s, s);
  ctx.fillRect(x + 3 * s, y, s, s);
  ctx.fillRect(x, y + s, 5 * s, s);
  ctx.fillRect(x + s, y + 2 * s, 3 * s, s);
  ctx.fillRect(x + 2 * s, y + 3 * s, s, s);
}

function drawSparkle(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, color: string): void {
  ctx.fillStyle = color;
  ctx.fillRect(x + s, y, s, 3 * s);
  ctx.fillRect(x, y + s, 3 * s, s);
}

/**
 * Approved Secret Game Clear Ending Scene (100 Fish Treats in a Single Run):
 * Option C (Hong Kong Midnight Rooftop & Pre-Dawn Horizon) +
 * Posture 2 (Cozy Curled Side-Nap breathing Maru + empty bowl & fishbone).
 */
export function renderEndingScene(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  t: number
): void {
  const scaleX = width / 160;
  const scaleY = height / 120;
  const scale = Math.min(scaleX, scaleY);
  const S = (v: number) => Math.round(v * scale);

  // Fill background cleanly for taller shaft canvases (320x400 -> sky extends nicely above!)
  const extraTop = Math.max(0, height - S(120));
  if (extraTop > 0) {
    ctx.fillStyle = '#0b1026';
    ctx.fillRect(0, 0, width, extraTop + 2);
    // Extra stars in the upper midnight sky
    const highStars = [
      [26, 20],
      [78, 34],
      [142, 18],
      [212, 42],
      [278, 24],
      [52, 68],
      [184, 72],
      [262, 64],
    ];
    highStars.forEach(([sx, sy], idx) => {
      if (sy < extraTop - 6) {
        ctx.fillStyle = Math.sin(t * 2.8 + idx * 1.4) > 0 ? '#f8fafc' : '#94a3b8';
        ctx.fillRect(sx, sy, 3, 3);
      }
    });
  }

  ctx.save();
  ctx.translate(Math.round((width - S(160)) / 2), extraTop);

  // 1. Stepped pixel twilight / pre-dawn gradient (Indigo -> Dusk -> Warm Coral Horizon)
  const bands: [number, number, string][] = [
    [0, 22, '#0b1026'],
    [22, 18, '#151d3b'],
    [40, 14, '#1f2d4d'],
    [54, 12, '#3b3355'],
    [66, 10, '#7c3f58'],
    [76, 8, '#c26d5c'],
    [84, 8, '#f0a868'],
  ];
  bands.forEach(([by, bh, col]) => {
    ctx.fillStyle = col;
    ctx.fillRect(0, S(by), S(160), S(bh));
  });

  // Twinkling pixel stars
  const stars: [number, number][] = [
    [18, 12],
    [44, 8],
    [76, 16],
    [108, 10],
    [138, 18],
    [28, 28],
    [122, 26],
    [92, 22],
  ];
  stars.forEach(([sx, sy], i) => {
    ctx.fillStyle = Math.sin(t * 3 + i * 1.7) > 0 ? '#f8fafc' : '#94a3b8';
    ctx.fillRect(S(sx), S(sy), S(2), S(2));
  });

  // Periodic shooting star
  const shootPhase = (t * 0.45) % 1;
  if (shootPhase < 0.25) {
    const u = shootPhase / 0.25;
    const sx = 20 + u * 55;
    const sy = 14 + u * 22;
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(S(sx), S(sy), S(3), S(2));
    ctx.fillStyle = 'rgba(254, 240, 138, 0.45)';
    ctx.fillRect(S(sx - 6), S(sy - 3), S(6), S(2));
  }

  // Distant Victoria Harbour shimmer
  ctx.fillStyle = '#172540';
  ctx.fillRect(0, S(86), S(160), S(12));
  for (let rx = 8; rx < 154; rx += 14) {
    ctx.fillStyle = Math.sin(t * 3 + rx) > 0 ? '#f59e0b' : '#34d399';
    ctx.fillRect(S(rx), S(89 + (rx % 3)), S(6), S(1));
  }

  // Midground Hong Kong Skyline silhouettes + glowing windows
  const bldgs: [number, number, number, number][] = [
    [2, 50, 16, 40],
    [20, 42, 14, 48],
    [36, 56, 18, 34],
    [56, 46, 16, 44],
    [74, 54, 14, 36],
    [92, 40, 18, 50],
    [114, 48, 16, 42],
    [134, 38, 22, 52],
  ];
  bldgs.forEach(([bx, by, bw, bh], i) => {
    ctx.fillStyle = '#121728';
    ctx.fillRect(S(bx), S(by), S(bw), S(bh));
    for (let wy = by + 4; wy < 82; wy += 6) {
      for (let wx = bx + 3; wx < bx + bw - 3; wx += 4) {
        if ((wx + wy + i) % 3 === 0) {
          ctx.fillStyle = (wx + i) % 5 === 0 ? '#34d399' : '#fde68a';
          ctx.fillRect(S(wx), S(wy), S(2), S(2));
        }
      }
    }
  });

  // Flickering vertical emerald neon sign
  ctx.fillStyle = '#0a0c10';
  ctx.fillRect(S(126), S(42), S(9), S(22));
  ctx.fillStyle = Math.sin(t * 5) > -0.8 ? '#34d399' : '#065f46';
  [44, 49, 54, 59].forEach((ny) => ctx.fillRect(S(128), S(ny), S(5), S(3)));

  // Concrete HK Rooftop Ledge / Parapet
  ctx.fillStyle = '#1e2433';
  ctx.fillRect(0, S(90), S(160), S(30));
  ctx.fillStyle = '#333d52';
  ctx.fillRect(0, S(88), S(160), S(5));
  ctx.fillStyle = '#0a0c10';
  ctx.fillRect(0, S(87), S(160), S(1));

  // Warm Zine-paper blanket on rooftop ledge
  ctx.fillStyle = '#e6e3da';
  ctx.fillRect(S(38), S(92), S(78), S(16));
  ctx.fillStyle = '#10b981';
  ctx.fillRect(S(38), S(92), S(78), S(2));
  ctx.fillRect(S(38), S(106), S(78), S(2));

  // Empty treat bowl + tiny fishbone
  drawPixelGrid(ctx, ENDING_BOWL, S(122), S(94), Math.round(scale));
  drawPixelGrid(ctx, ENDING_FISHBONE, S(20), S(97), Math.round(scale));

  // Approved Posture 2 — Cozy Curled Side-Nap Maru (breathing peacefully!)
  const breathe = Math.floor(t * 1.4) % 2 === 0;
  drawPixelGrid(
    ctx,
    breathe ? MARU_ENDING_CURL_A : MARU_ENDING_CURL_B,
    S(49),
    S(75),
    Math.round(scale * 2)
  );

  // Floating happy pixel heart & sparkle
  const hy = Math.round(Math.sin(t * 2.5) * 3);
  drawHeart(ctx, S(66), S(66 + hy), Math.round(scale), '#f43f5e');
  if (Math.floor(t * 2) % 2 === 0) {
    drawSparkle(ctx, S(104), S(74), Math.round(scale), '#fef08a');
  }

  ctx.restore();
}

/**
 * Animated miniature cover preview for the unlocked Last Cartridge in ProjectLaunchpad.
 */
export function renderCartridgeCover(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  t: number,
  themeMode: ThemeMode,
  cleared: boolean
): void {
  if (cleared) {
    renderEndingScene(ctx, width, height, t);
    return;
  }

  const C = getShaftPalette(themeMode);
  ctx.fillStyle = C.shaftBg;
  ctx.fillRect(0, 0, width, height);

  drawCeilingSpikes(ctx, width, C);

  const mockPlats: Platform[] = [
    {
      id: 1,
      x: 24,
      y: Math.round(height * 0.56),
      w: 96,
      h: 14,
      type: 'NORMAL',
      label: 'BRIDGE_COACH',
      highlight: true,
      touched: false,
      crumbling: false,
      crumbleTimer: 0,
      broken: false,
      compress: 0,
    },
    {
      id: 2,
      x: Math.round(width * 0.55),
      y: Math.round(height * 0.76),
      w: 96,
      h: 14,
      type: 'CONVEYOR_R',
      label: '',
      highlight: false,
      touched: false,
      crumbling: false,
      crumbleTimer: 0,
      broken: false,
      compress: 0,
    },
    {
      id: 3,
      x: Math.round(width * 0.6),
      y: Math.round(height * 0.36),
      w: 82,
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
  mockPlats.forEach((pl) => drawPlatform(ctx, pl, t, C));

  const runSprite = Math.floor(t * 5) % 2 === 0 ? MARU_GAME_SPRITES.run1 : MARU_GAME_SPRITES.run2;
  drawPixelGrid(ctx, runSprite, 52, Math.round(height * 0.56) - 32, 2);
  drawPixelGrid(
    ctx,
    FISH_BLUE_SPRITE,
    Math.round(width * 0.67),
    Math.round(height * 0.36) - 24 + Math.round(Math.sin(t * 4) * 2),
    2
  );
}
