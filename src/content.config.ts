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

export const collections = { projects };
