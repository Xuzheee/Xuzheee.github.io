import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import createSlug from '../lib/createSlug';

export const GET: APIRoute = async ({ site }) => {
  const origin = (site?.toString() || 'https://xuzheee.github.io').replace(/\/$/, '');
  const cases = await getCollection('cases', c => c.data.projectId !== 'netease-ai-workflow');
  const posts = await getCollection('blog');

  const urls = [
    '/',
    '/about/',
    '/projects/',
    '/interests/',
    '/cv/',
    '/blog/',
    ...cases.map((c) => `/projects/${c.data.projectId}/`),
    ...posts.map((p) => `/blog/${createSlug(p.data.title, p.slug)}/`),
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${origin}${u}</loc></url>`).join('\n')}
</urlset>`;

  return new Response(xml, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
};
