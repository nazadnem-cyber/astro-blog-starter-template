import rss from '@astrojs/rss';
import { getCollection } from 'astro:content';
import type { APIContext } from 'astro';
import site from '../data/site.json';

export async function GET(context: APIContext) {
  const posts = (await getCollection('news')).sort(
    (a, b) => b.data.date.valueOf() - a.data.date.valueOf(),
  );

  const baseUrl = context.site ?? new URL(context.url.origin);

  return rss({
    title: `${site.brand} — новости и заметки`,
    description: site.description,
    site: baseUrl,
    items: posts.map((post) => ({
      title: post.data.title,
      description: post.data.description,
      pubDate: post.data.date,
      link: `/news/${post.id}/`,
      categories: [post.data.tag],
    })),
    customData: '<language>ru-RU</language>',
  });
}
