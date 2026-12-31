import type { PosterSkin } from './LivePosterViewer';

export function buildPosterFilename(
  year: number,
  skin: PosterSkin,
  activeArtist: string | null
): string {
  const base = `kelvin-${year}-live-${skin}`;
  if (!activeArtist) return `${base}.png`;
  const safeArtist = activeArtist
    .trim()
    .replace(/[^\p{L}\p{N}_-]+/gu, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase();
  return safeArtist ? `${base}-${safeArtist}.png` : `${base}.png`;
}

export async function exportPosterAsPng(
  posterEl: HTMLElement,
  options: {
    year: number;
    skin: PosterSkin;
    activeArtist: string | null;
  }
): Promise<void> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    await document.fonts.ready;
  }

  const { domToBlob } = await import('modern-screenshot');

  const pad = 24;
  const rect = posterEl.getBoundingClientRect();
  const exportWidth = Math.ceil(rect.width) + pad * 2;
  const exportHeight = Math.ceil(rect.height) + pad * 2;

  // Use crisp 2x Retina scale while staying safely under iOS Safari's ~16MP canvas cap
  const maxPixels = 15_500_000;
  const targetScale = exportWidth * exportHeight * 4 <= maxPixels ? 2 : 1.5;
  const bg = options.skin === 'neon' ? '#04050b' : '#cfd5e2';

  const blob = await domToBlob(posterEl, {
    type: 'image/png',
    scale: targetScale,
    width: exportWidth,
    height: exportHeight,
    backgroundColor: bg,
    style: {
      margin: '0',
      width: `${Math.ceil(rect.width)}px`,
      maxWidth: `${Math.ceil(rect.width)}px`,
      transform: `translate(${pad}px, ${pad}px)`,
    },
  });

  if (!blob) {
    throw new Error('Failed to render poster PNG blob.');
  }

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = buildPosterFilename(options.year, options.skin, options.activeArtist);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}
