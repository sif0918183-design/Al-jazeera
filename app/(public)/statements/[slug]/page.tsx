import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight, Download, FileText } from 'lucide-react';
import { getStatementBySlug, getStatements } from '@/server/services/content';
import { formatDate } from '@/lib/utils';
import { site } from '@/lib/i18n/ar';
import { Badge } from '@/components/ui/Badge';
import { escapeText } from '@/lib/sanitize';
import { imagekitUrl } from '@/lib/imagekit';

export const revalidate = 120;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const statement = await getStatementBySlug(slug);
  if (!statement) return { title: 'بيان غير موجود' };
  return {
    title: statement.title,
    description: statement.content.slice(0, 150),
    openGraph: { title: statement.title, description: statement.content.slice(0, 150), type: 'article' },
  };
}

export default async function StatementPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const statement = await getStatementBySlug(slug);
  if (!statement) notFound();

  const related = await getStatements({ limit: 3 });
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'NewsArticle',
    headline: statement.title,
    datePublished: statement.issuedAt.toISOString(),
    publisher: { '@type': 'Organization', name: site.name },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <div className="bg-ink-900 text-surface">
        <div className="container-page py-12">
          <Link href="/statements" className="inline-flex items-center gap-1.5 text-sm text-ink-300 hover:text-accent-300">
            <ArrowRight className="h-4 w-4" aria-hidden />
            كل البيانات
          </Link>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <Badge tone="gold">
              <FileText className="h-3.5 w-3.5" aria-hidden />
              {statement.statementNo}
            </Badge>
            <span className="text-sm text-ink-300">صدر في {formatDate(statement.issuedAt)}</span>
          </div>
          <h1 className="mt-4 max-w-3xl text-3xl text-white sm:text-4xl">{statement.title}</h1>
        </div>
        <div className="h-1 w-full bg-gradient-to-l from-primary-500 via-accent-400 to-primary-500" aria-hidden />
      </div>

      <article className="container-page max-w-3xl py-12">
        {statement.coverImage ? (
          <div className="mb-8 overflow-hidden rounded-2xl border border-ink-100 bg-surface-muted">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={imagekitUrl(statement.coverImage, 'w-1200,h-675,fo-auto')}
              alt={statement.title}
              className="h-auto w-full object-cover"
            />
          </div>
        ) : null}
        <div className="prose-ar whitespace-pre-line">{statement.content}</div>

        {statement.pdfUrl ? (
          <a
            href={statement.pdfUrl}
            className="mt-8 inline-flex items-center gap-2 rounded-xl border border-ink-200 bg-white px-4 py-2.5 text-sm font-semibold text-ink-700 hover:border-primary-300"
            rel="noopener noreferrer"
            target="_blank"
          >
            <Download className="h-4 w-4" aria-hidden />
            تحميل نسخة PDF
          </a>
        ) : null}

        <div className="mt-12 border-t border-ink-100 pt-8">
          <h2 className="text-lg">بيانات أخرى</h2>
          <ul className="mt-4 space-y-2">
            {related.items
              .filter((item) => item.slug !== statement.slug)
              .map((item) => (
                <li key={item.id}>
                  <Link href={`/statements/${item.slug}`} className="flex items-center justify-between gap-3 rounded-xl border border-ink-100 bg-white px-4 py-3 text-sm hover:border-primary-200">
                    <span className="font-semibold text-ink">{escapeText(item.title)}</span>
                    <span className="shrink-0 text-xs text-ink-500">{formatDate(item.issuedAt)}</span>
                  </Link>
                </li>
              ))}
          </ul>
        </div>
      </article>
    </>
  );
}
