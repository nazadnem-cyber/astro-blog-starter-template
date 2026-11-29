// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export const SITE = process.env.SITE_URL || 'https://iva-21y.pages.dev';

export default defineConfig({
  site: SITE,
  base: process.env.SITE_BASE || '/',
  output: 'static',
  trailingSlash: 'always',
  compressHTML: true,
  prefetch: true,
  build: {
    format: 'directory',
  },
  integrations: [
    sitemap({
      filter: (page) => !page.includes('/admin'),
    }),
  ],
});
