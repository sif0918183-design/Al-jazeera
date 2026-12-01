import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight } from 'lucide-react';
import { getNewsBySlug } from '@/server/services/content';
import { formatDate } from '@/lib/utils';
import { site } from '@/lib/i18n/ar';
import { imagekitUrl } from '@/lib/imagekit';

export const revalidate = 120;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const post = await getNewsBySlug(slug);
  if (!post) return { title: 'خبر غير موجود' };
  return {
    title: post.title,
    description: post.excerpt,
    openGraph: { title: post.title, description: post.excerpt, type: 'article' },
  };
}

export default async function NewsDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = await getNewsBySlug(slug);
  if (!post) notFound();

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'NewsArticle',
    headline: post.title,
    description: post.excerpt,
    datePublished: post.publishedAt?.toISOString(),
    publisher: { '@type': 'Organization', name: site.name },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <div className="bg-ink-900 text-surface">
        <div className="container-page py-12">
          <Link href="/news" className="inline-flex items-center gap-1.5 text-sm text-ink-300 hover:text-accent-300">
            <ArrowRight className="h-4 w-4" aria-hidden />
            كل الأخبار
          </Link>
          <p className="mt-5 text-sm text-accent-300">{formatDate(post.publishedAt)}</p>
          <h1 className="mt-2 max-w-3xl text-3xl text-white sm:text-4xl">{post.title}</h1>
        </div>
        <div className="h-1 w-full bg-gradient-to-l from-primary-500 via-accent-400 to-primary-500" aria-hidden />
      </div>

      <article className="container-page max-w-3xl py-12">
        {post.coverImage ? (
          <div className="mb-8 overflow-hidden rounded-2xl border border-ink-100 bg-surface-muted">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={imagekitUrl(post.coverImage, 'w-1200,h-675,fo-auto')}
              alt={post.title}
              className="h-auto w-full object-cover"
            />
          </div>
        ) : null}
        <p className="rounded-2xl bg-surface-muted/60 p-5 text-sm leading-8 text-ink-700">{post.excerpt}</p>
        <div className="prose-ar mt-8 whitespace-pre-line">{post.content}</div>
      </article>
    </>
  );
}
