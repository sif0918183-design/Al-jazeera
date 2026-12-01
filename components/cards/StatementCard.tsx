import Link from 'next/link';
import { ArrowLeft, FileText } from 'lucide-react';
import type { StatementView } from '@/server/services/content';
import { imagekitUrl } from '@/lib/imagekit';
import { formatDate } from '@/lib/utils';

export function StatementCard({ statement, index }: { statement: StatementView; index?: number }) {
  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-ink-100 bg-white shadow-soft transition-shadow hover:shadow-lift">
      {statement.coverImage ? (
        <div className="h-40 w-full overflow-hidden bg-surface-muted">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={imagekitUrl(statement.coverImage, 'w-600,h-320,fo-auto')}
            alt=""
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        </div>
      ) : null}
      <div className="flex flex-1 flex-col p-6">
      <div className="mb-4 flex items-center justify-between gap-3">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-50 px-2.5 py-1 text-xs font-bold text-primary-700">
          <FileText className="h-3.5 w-3.5" aria-hidden />
          {statement.statementNo}
        </span>
        <time className="text-xs text-ink-500" dateTime={statement.issuedAt.toISOString()}>
          {formatDate(statement.issuedAt)}
        </time>
      </div>
      <h3 className="text-lg leading-snug">
        <Link href={`/statements/${statement.slug}`} className="transition-colors group-hover:text-primary-600">
          <span className="absolute inset-0" aria-hidden />
          {statement.title}
        </Link>
      </h3>
      <p className="mt-3 line-clamp-3 flex-1 text-sm leading-7 text-ink-500">{statement.content}</p>
      <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-primary-600">
        اقرأ البيان
        <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" aria-hidden />
      </span>
      </div>
      {typeof index === 'number' ? (
        <span className="pointer-events-none absolute left-4 top-4 font-heading text-4xl font-extrabold text-ink-50" aria-hidden>
          {String(index + 1).padStart(2, '0')}
        </span>
      ) : null}
    </article>
  );
}
