import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'zod';

const tracks = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/tracks' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      composer: z.string(),
      // Public path, not an import: the released NAKBuch app streams
      // some of these mp3s, so their URLs must not get a build hash.
      audio: z.string(),
      // Length in whole seconds, rounded down.
      duration: z.number().int().positive(),
      coverImage: image(),
      // Screen-reader description of coverImage; also the per-image EU AI
      // Act Art. 50(4) disclosure for the AI-generated cover art.
      coverImageAlt: z.string(),
      // Sort order on the /audio page, ascending.
      order: z.number(),
    }),
});

export const collections = { tracks };
