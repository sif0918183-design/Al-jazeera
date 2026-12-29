import type { Metadata } from 'next';
import Link from 'next/link';
import { Search } from 'lucide-react';
import { getNews } from '@/server/services/content';
import { PageHeader } from '@/components/layout/PageHeader';
import { NewsCard } from '@/components/cards/NewsCard';
import { EmptyState } from '@/components/ui/Surface';
import { Input } from '@/components/ui/Field';
import { Button } from '@/components/ui/Button';

export const metadata: Metadata = {
  title: 'الأخبار',
  description: 'أخبار حركة التحرير وحماية السيادة – ولاية الجزيرة وأنشطتها وفعالياتها.',
};

export const revalidate = 120;

export default async function NewsPage({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  const params = await searchParams;
  const page = Number(params.page ?? 1) || 1;
  const query = params.q ?? '';
  const { items, total } = await getNews({ limit: 9, page, query });
  const pages = Math.max(1, Math.ceil(total / 9));

  return (
    <>
      <PageHeader eyebrow="المتابعة" title="الأخبار" description="متابعة أخبار الحركة وأنشطتها وفعالياتها." />
      <div className="container-page py-12">
        <form className="mb-8 flex flex-col gap-3 sm:flex-row" role="search">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute end-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-300" aria-hidden />
            <Input name="q" defaultValue={query} placeholder="ابحث في الأخبار…" aria-label="بحث في الأخبار" className="pe-10" />
          </div>
          <Button type="submit" variant="secondary">
            بحث
          </Button>
        </form>

        {items.length === 0 ? (
          <EmptyState title="لا توجد أخبار مطابقة" description={query ? 'جرّب كلمة بحث أخرى.' : 'ستظهر الأخبار هنا فور نشرها.'} />
        ) : (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {items.map((post) => (
              <NewsCard key={post.id} post={post} />
            ))}
          </div>
        )}

        {pages > 1 ? (
          <nav className="mt-10 flex items-center justify-center gap-2" aria-label="تصفح الصفحات">
            {Array.from({ length: pages }, (_, index) => index + 1).map((number) => (
              <Link
                key={number}
                href={`/news?page=${number}${query ? `&q=${encodeURIComponent(query)}` : ''}`}
                className={
                  number === page
                    ? 'flex h-9 w-9 items-center justify-center rounded-lg bg-primary-500 text-sm font-bold text-white'
                    : 'flex h-9 w-9 items-center justify-center rounded-lg border border-ink-200 bg-white text-sm font-semibold text-ink-700 hover:border-primary-300'
                }
                aria-current={number === page ? 'page' : undefined}
              >
                {number}
              </Link>
            ))}
          </nav>
        ) : null}
      </div>
    </>
  );
}
