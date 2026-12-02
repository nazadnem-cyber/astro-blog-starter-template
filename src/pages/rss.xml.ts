import rss from '@astrojs/rss';
import { getCollection } from 'astro:content';
import type { APIContext } from 'astro';
import site from '../data/site.json';

export async function GET(context: APIContext) {
  const posts = (await getCollection('news')).sort(
    (a, b) => b.data.date.valueOf() - a.data.date.valueOf(),
  );

  const base = import.meta.env.BASE_URL;
  const baseUrl = context.site ?? new URL(context.url.origin);
  // The channel link and item links must include the deployment base path,
  // otherwise a project-page build (e.g. /iva/) emits links outside the site.
  const channelUrl = new URL(base, baseUrl);

  return rss({
    title: `${site.brand} — новости и заметки`,
    description: site.description,
    site: channelUrl,
    items: posts.map((post) => ({
      title: post.data.title,
      description: post.data.description,
      pubDate: post.data.date,
      link: `${base}news/${post.id}/`,
      categories: [post.data.tag],
    })),
    customData: '<language>ru-RU</language>',
  });
}
