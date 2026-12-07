import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const posts = defineCollection({
  loader: glob({
    pattern: '**/index.{md,mdx}',
    base: './src/content/posts',
    // 文件夹名去掉 YYYY-MM- 前缀作为 slug
    generateId: ({ entry }) => entry.split('/')[0].replace(/^\d{4}-\d{2}-/, ''),
  }),
  schema: z.object({
    title: z.string().max(40),
    subtitle: z.string().optional(),
    /** 进哪扇门 */
    room: z.enum(['writing', 'life']),
    /** 决定书脊布色：tech/review=靛蓝，gear=赭褐，essay/gallery=墨绿 */
    type: z.enum(['tech', 'gear', 'review', 'essay', 'gallery']),
    tags: z.array(z.string()).default([]),
    date: z.coerce.date(),
    updated: z.coerce.date().optional(),
    featured: z.boolean().default(false),
    draft: z.boolean().default(false),
    excerpt: z.string().max(120).optional(),
  }),
});

export const collections = { posts };