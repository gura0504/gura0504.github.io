export type LiveEventKind = 'oneman' | 'joint' | 'fest';

export interface LiveEventItem {
  id: number;
  date: string;
  m: number;
  d: string;
  artist: string;
  event: string;
  venue: string;
  keys: string[];
  kind: LiveEventKind;
}

export interface LiveYearArchive {
  year: number;
  statusLabel: string;
  dateRange: string;
  acidTitle: string;
  neonTitle: string;
  neonSubtitle: string;
  catalogCode: string;
  openingNote: string;
  finaleNote: string;
  acidFooter: string;
  tickerHighlights: string[];
  tier2PrioritySingles: string[];
  acidFeaturedSingles: string[];
  events: LiveEventItem[];
}

export interface ArtistCount {
  name: string;
  count: number;
}

export interface LiveArchiveMetrics {
  totalShows: number;
  uniqueVenues: number;
  totalArtists: number;
  completedMonths: number;
  tier1: ArtistCount[];
  tier2: ArtistCount[];
  tier3: ArtistCount[];
  acidFeaturedChips: ArtistCount[];
}

export const MONTH_META = [
  { m: 1, en: 'JAN' },
  { m: 2, en: 'FEB' },
  { m: 3, en: 'MAR' },
  { m: 4, en: 'APR' },
  { m: 5, en: 'MAY' },
  { m: 6, en: 'JUN' },
  { m: 7, en: 'JUL' },
  { m: 8, en: 'AUG' },
  { m: 9, en: 'SEP' },
  { m: 10, en: 'OCT' },
  { m: 11, en: 'NOV' },
  { m: 12, en: 'DEC' },
] as const;

export function computeLiveMetrics(archive: LiveYearArchive): LiveArchiveMetrics {
  const uniqueVenues = new Set(archive.events.map((e) => e.venue)).size;
  const completedMonths = new Set(archive.events.map((e) => e.m)).size;

  const freqMap = new Map<string, number>();
  for (const ev of archive.events) {
    for (const key of ev.keys) {
      freqMap.set(key, (freqMap.get(key) ?? 0) + 1);
    }
  }

  const sorted: ArtistCount[] = Array.from(freqMap.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([name, count]) => ({ name, count }));

  const tier1 = sorted.filter((a) => a.count >= 7);
  const tier2Multi = sorted.filter((a) => a.count >= 2 && a.count < 7);
  const tier2Singles: ArtistCount[] = archive.tier2PrioritySingles
    .filter((name) => freqMap.get(name) === 1)
    .map((name) => ({ name, count: 1 }));

  const tier2 = [...tier2Multi, ...tier2Singles];
  const tier12Set = new Set([...tier1, ...tier2].map((a) => a.name));
  const tier3 = sorted.filter((a) => !tier12Set.has(a.name));

  const multiArtists = sorted.filter((a) => a.count >= 2);
  const acidSingles: ArtistCount[] = archive.acidFeaturedSingles
    .filter((name) => freqMap.get(name) === 1)
    .map((name) => ({ name, count: 1 }));
  const acidFeaturedChips = [...multiArtists, ...acidSingles];

  return {
    totalShows: archive.events.length,
    uniqueVenues,
    totalArtists: sorted.length,
    completedMonths,
    tier1,
    tier2,
    tier3,
    acidFeaturedChips,
  };
}
