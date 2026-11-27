import type { MetadataRoute } from 'next';
import { env } from '@/lib/env';
import { getNews, getStatements } from '@/server/services/content';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = env.appUrl;
  const staticPaths = [
    '',
    '/about',
    '/program',
    '/statements',
    '/news',
    '/membership',
    '/volunteer',
    '/support',
    '/contact',
    '/privacy',
    '/terms',
  ];

  const [statements, news] = await Promise.all([getStatements({ limit: 50 }), getNews({ limit: 50 })]);

  return [
    ...staticPaths.map((path) => ({
      url: `${base}${path}`,
      lastModified: new Date(),
      changeFrequency: 'weekly' as const,
      priority: path === '' ? 1 : 0.7,
    })),
    ...statements.items.map((statement) => ({
      url: `${base}/statements/${statement.slug}`,
      lastModified: statement.issuedAt,
      changeFrequency: 'monthly' as const,
      priority: 0.6,
    })),
    ...news.items.map((post) => ({
      url: `${base}/news/${post.slug}`,
      lastModified: post.publishedAt ?? new Date(),
      changeFrequency: 'monthly' as const,
      priority: 0.6,
    })),
  ];
}
