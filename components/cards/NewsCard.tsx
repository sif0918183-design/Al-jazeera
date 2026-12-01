import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import type { NewsView } from '@/server/services/content';
import { imagekitUrl } from '@/lib/imagekit';
import { formatDate } from '@/lib/utils';

export function NewsCard({ post }: { post: NewsView }) {
  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-ink-100 bg-white shadow-soft transition-shadow hover:shadow-lift">
      <div className="h-1.5 w-full bg-gradient-to-l from-primary-500 to-accent-400" aria-hidden />
      {post.coverImage ? (
        <div className="h-44 w-full overflow-hidden bg-surface-muted">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={imagekitUrl(post.coverImage, 'w-600,h-352,fo-auto')}
            alt=""
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        </div>
      ) : null}
      <div className="flex flex-1 flex-col p-6">
        <div className="mb-3 flex items-center gap-2 text-xs text-ink-500">
          <time dateTime={post.publishedAt?.toISOString()}>{formatDate(post.publishedAt)}</time>
          <span aria-hidden>•</span>
          <span>{post.type === 'PRESS_RELEASE' ? 'بيان صحفي' : 'خبر'}</span>
        </div>
        <h3 className="text-lg leading-snug">
          <Link href={`/news/${post.slug}`} className="transition-colors group-hover:text-primary-600">
            <span className="absolute inset-0" aria-hidden />
            {post.title}
          </Link>
        </h3>
        <p className="mt-3 line-clamp-3 flex-1 text-sm leading-7 text-ink-500">{post.excerpt}</p>
        <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-primary-600">
          اقرأ المزيد
          <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" aria-hidden />
        </span>
      </div>
    </article>
  );
}
