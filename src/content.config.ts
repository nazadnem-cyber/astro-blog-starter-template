import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const news = defineCollection({
  loader: glob({ base: './src/content/news', pattern: '**/*.md' }),
  schema: z.object({
    title: z.string().min(3).max(160),
    description: z.string().min(20).max(300),
    date: z.coerce.date(),
    tag: z.enum(['ИТ', 'Маркетинг', 'Дизайн']),
    cover: z.string().optional(),
  }),
});

export const collections = { news };
