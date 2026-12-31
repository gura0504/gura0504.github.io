import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const projects = defineCollection({
  loader: glob({ pattern: '**/*.json', base: './src/content/projects' }),
  schema: z.object({
    order: z.number(),
    slug: z.string(),
    codename: z.string(),
    cliAlias: z.string(),
    title: z.string(),
    subtitle: z.string(),
    releaseDate: z.string(),
    category: z.enum(['Interactive', 'Automation', 'Systems', 'Tool']),
    status: z.enum(['LIVE', 'ACTIVE', 'WIP']),
    summary: z.string(),
    highlights: z.array(z.string()),
    stack: z.array(z.string()),
    liveUrl: z.string().url(),
    repoUrl: z.string().url(),
    coverImage: z.string(),
    coverAlt: z.string(),
    featuredOnDesktop: z.boolean().default(false),
    badgeLabel: z.string(),
  }),
});

const live = defineCollection({
  loader: glob({ pattern: '**/*.json', base: './src/content/live' }),
  schema: z.object({
    year: z.number(),
    statusLabel: z.string(),
    dateRange: z.string(),
    acidTitle: z.string(),
    neonTitle: z.string(),
    neonSubtitle: z.string(),
    catalogCode: z.string(),
    openingNote: z.string(),
    finaleNote: z.string(),
    acidFooter: z.string(),
    tickerHighlights: z.array(z.string()),
    tier2PrioritySingles: z.array(z.string()),
    acidFeaturedSingles: z.array(z.string()),
    events: z.array(
      z.object({
        id: z.number(),
        date: z.string(),
        m: z.number().min(1).max(12),
        d: z.string(),
        artist: z.string(),
        event: z.string(),
        venue: z.string(),
        keys: z.array(z.string()),
        kind: z.enum(['oneman', 'joint', 'fest']),
      })
    ),
  }),
});

export const collections = { projects, live };
