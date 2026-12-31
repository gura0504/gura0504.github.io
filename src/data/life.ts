export type HobbyModuleId = 'live' | 'maru' | 'photo-travel' | 'arcade';

export interface HobbyModuleMeta {
  id: HobbyModuleId;
  code: string;
  label: string;
  status: 'LIVE' | 'PLANNED';
  tagline: string;
  description: string;
  roadmapNote: string;
}

export const sideBMeta = {
  badge: 'SIDE B // AFTER HOURS',
  kicker: 'PERSONAL ARCHIVE & HOBBY LOGS',
  title: 'Off the Clock',
  subtitle:
    'Everything outside production servers & engineering sprints — live music pilgrimages across Asia, plus upcoming logs for Maru, photography, travel, and arcades.',
  aboutTeaser: {
    badge: 'SIDE B // AFTER HOURS',
    label: 'PERSONAL ARCHIVE',
    title: 'Off the Clock: 2026 Live Music Log & Hobbies',
    meta: '46 SHOWS · 29 VENUES · JP / HK / TW / KR · tuki. ×10 · ZUTOMAYO ×7',
    cta: 'FLIP TO SIDE B →',
    href: '/life',
  },
} as const;

export const hobbyModules: HobbyModuleMeta[] = [
  {
    id: 'live',
    code: '01',
    label: 'LIVE_LOG',
    status: 'LIVE',
    tagline: 'Annual Live Music Posters & Concert Archive',
    description:
      'Interactive dual-skin annual concert flyers (Acid Flyer & Neon Odyssey) powered by Astro Content Collections — ready for 2027 shows.',
    roadmapNote: 'Drop src/content/live/2027.json to automatically mount 2027.',
  },
  {
    id: 'maru',
    code: '02',
    label: 'MARU_CAM',
    status: 'PLANNED',
    tagline: 'Silver Classic Tabby Daily Log',
    description:
      'Photo journal, favorite nap spots, and behind-the-scenes moments of Maru — the real-life inspiration behind MARU-OS.',
    roadmapNote: 'Planned module · Photo cards & pixel frames.',
  },
  {
    id: 'photo-travel',
    code: '03',
    label: 'PHOTO & TRAVEL',
    status: 'PLANNED',
    tagline: 'City Walks, Concert Trips & Film Stills',
    description:
      'Travel notes and late-night street photography from trips across Tokyo, Osaka, Fukuoka, Nara, Taipei, Seoul, and Hong Kong.',
    roadmapNote: 'Planned module · City stamp map & gallery.',
  },
  {
    id: 'arcade',
    code: '04',
    label: 'ARCADE_LOG',
    status: 'PLANNED',
    tagline: 'UFO Catchers, Bridge Setups & Arcade Notes',
    description:
      'Field notes from Japanese game centers, claw-machine bridge wins, and arcade discoveries alongside Japan Bridge Coach.',
    roadmapNote: 'Planned module · Prize log & setup clips.',
  },
];
