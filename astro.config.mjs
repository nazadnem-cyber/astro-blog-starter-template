// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export const SITE = process.env.SITE_URL || 'https://ivaviva.ru';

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
      // Service and legal pages that should not compete in search results.
      filter: (page) =>
        !page.includes('/admin') &&
        !/\/404\/?$/.test(page) &&
        !/\/privacy\/?$/.test(page),
      serialize(item) {
        const path = new URL(item.url).pathname;
        const isHome = path === '/' || path === '';
        const isServices = path.includes('/services');
        const isNews = path.includes('/news');

        return {
          ...item,
          changefreq: isHome || isNews ? 'weekly' : 'monthly',
          priority: isHome ? 1 : isServices ? 0.9 : isNews ? 0.7 : 0.6,
        };
      },
    }),
  ],
});
