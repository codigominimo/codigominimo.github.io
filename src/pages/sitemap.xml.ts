import type { APIRoute } from 'astro';
import { projects } from '../lib/data.ts';
import { href } from '../lib/url.ts';

const pages = ['/', '/projects', '/activity', '/about', '/status'];

/** Sin `site` (build local) no hay URL absolutas que publicar. */
export const GET: APIRoute = ({ site }) => {
  const paths = [...pages, ...projects.map((p) => `/projects/${p.slug}`)];
  const urls = site ? paths.map((path) => `<url><loc>${new URL(href(path), site).href}</loc></url>`) : [];
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join('')}</urlset>`,
    { headers: { 'content-type': 'application/xml' } },
  );
};
