import Image from 'next/image';
import Link from 'next/link';
import { ArrowLeft, CalendarDays, FileText, ShieldCheck, Users } from 'lucide-react';
import { getNews, getStatements, getUpcomingEvents } from '@/server/services/content';
import { site, ui } from '@/lib/i18n/ar';
import { about } from '@/content/placeholders';
import { ButtonLink } from '@/components/ui/Button';
import { SectionHeading, EmptyState } from '@/components/ui/Surface';
import { StatementCard } from '@/components/cards/StatementCard';
import { NewsCard } from '@/components/cards/NewsCard';
import { formatDate } from '@/lib/utils';

export const revalidate = 300;

const pillars = [
  {
    href: '/about',
    title: 'من نحن',
    body: 'تعريف بالحركة ورسالتها ورؤيتها وسياقها، وقيادتها المؤسسة.',
    icon: Users,
  },
  {
    href: '/program',
    title: 'البرنامج',
    body: 'المبادئ والاستراتيجية والالتزامات والأولويات كما تعتمدها الحركة.',
    icon: ShieldCheck,
  },
  {
    href: '/statements',
    title: 'البيانات الرسمية',
    body: 'أرشيف البيانات بأرقامها وتواريخها وملفاتها، في مكان واحد.',
    icon: FileText,
  },
];

export default async function HomePage() {
  const [statements, news, events] = await Promise.all([
    getStatements({ limit: 3 }),
    getNews({ limit: 3 }),
    getUpcomingEvents(2),
  ]);

  return (
    <>
      <section className="relative overflow-hidden bg-ink-900 text-surface">
        <div className="pattern-lines pointer-events-none absolute inset-0 opacity-30" aria-hidden />
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 80% 10%, rgba(200,162,74,0.18), transparent 42%), radial-gradient(circle at 5% 95%, rgba(15,81,50,0.65), transparent 55%)',
          }}
          aria-hidden
        />

        <div className="container-page relative grid items-center gap-12 py-16 lg:grid-cols-[1.15fr_0.85fr] lg:py-24">
          <div className="animate-fade-up">
            <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-accent-300">
              <span className="h-1.5 w-1.5 rounded-full bg-accent-400" aria-hidden />
              حركة سياسية وتنظيمية — تأسست {site.founded}
            </p>

            <h1 className="mt-6 text-balance text-4xl leading-[1.3] text-white sm:text-5xl lg:text-[3.1rem]">
              {site.name}
            </h1>

            <p className="mt-5 font-heading text-xl text-accent-300 sm:text-2xl">{site.tagline}</p>
            <p className="mt-3 font-heading text-base text-ink-300">{site.slogan}</p>

            <p className="mt-6 max-w-xl text-sm leading-8 text-ink-300 sm:text-base">
              موقع رسمي للتعريف بالحركة وبرنامجها وبياناتها، ويتيح الانضمام إلكترونياً ومتابعة العضوية والبطاقة
              الإلكترونية.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink href="/register" variant="gold" size="lg">
                {ui.common.joinNow}
              </ButtonLink>
              <ButtonLink
                href="/support"
                variant="outline"
                size="lg"
                className="border-white/20 bg-white/5 text-white hover:bg-white/10"
              >
                {ui.common.support}
              </ButtonLink>
              <ButtonLink
                href="/statements"
                variant="ghost"
                size="lg"
                className="text-ink-300 hover:bg-white/10 hover:text-white"
              >
                {ui.common.readStatements}
              </ButtonLink>
            </div>

            <dl className="mt-10 grid max-w-lg grid-cols-3 gap-4 border-t border-white/10 pt-6 text-sm">
              <div>
                <dt className="text-xs text-ink-300">التأسيس</dt>
                <dd className="mt-1 font-heading font-bold text-white">{site.founded}</dd>
              </div>
              <div>
                <dt className="text-xs text-ink-300">النطاق الجغرافي</dt>
                <dd className="mt-1 font-heading font-bold text-white">ولاية الجزيرة</dd>
              </div>
              <div>
                <dt className="text-xs text-ink-300">العضوية الأساسية</dt>
                <dd className="mt-1 font-heading font-bold text-accent-300">مجانية</dd>
              </div>
            </dl>
          </div>

          <div className="relative mx-auto w-full max-w-sm">
            <div className="absolute inset-0 -m-6 rounded-full border border-accent-400/20" aria-hidden />
            <div className="absolute inset-0 -m-12 rounded-full border border-white/5" aria-hidden />
            <div className="relative rounded-3xl border border-white/10 bg-white/[0.03] p-8 text-center backdrop-blur-sm">
              <div className="mx-auto flex h-44 w-44 items-center justify-center rounded-full bg-ink-900 ring-1 ring-accent-400/40">
                <Image
                  src="/brand/logo-mark-light.png"
                  alt={`شعار ${site.name}`}
                  width={150}
                  height={150}
                  className="h-32 w-32 object-contain"
                  priority
                />
              </div>
              <p className="mt-6 font-heading text-lg font-bold text-white">{site.tagline}</p>
              <p className="mt-1 text-sm text-ink-300">{site.slogan}</p>
            </div>
          </div>
        </div>

        <div
          className="h-1 w-full bg-gradient-to-l from-primary-500 via-accent-400 to-primary-500"
          aria-hidden
        />
      </section>

      <section className="container-page py-8">
        <div className="relative overflow-hidden rounded-3xl border border-primary-100 bg-gradient-to-l from-primary-50 via-white to-accent-50 p-6 shadow-soft sm:p-8">
          <div className="pattern-lines pointer-events-none absolute inset-0 opacity-10" aria-hidden />
          <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-4">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary-500 text-white">
                <ShieldCheck className="h-6 w-6" aria-hidden />
              </span>
              <div>
                <p className="text-xs font-semibold text-accent-600">تسجيل عام</p>
                <h2 className="mt-1 text-xl sm:text-2xl">الانضمام للواء خالد بن الوليد</h2>
                <p className="mt-2 max-w-xl text-sm leading-7 text-ink-500">
                  استمارة تسجيل عامة لا تتطلب حساباً. تُحفظ البيانات مشفّرة، ويمكن التسجيل حتى 5 مرات من الجهاز
                  نفسه.
                </p>
              </div>
            </div>
            <ButtonLink
              href="/brigade"
              variant="primary"
              size="lg"
              className="w-full shrink-0 text-center sm:w-auto"
            >
              الانضمام للواء خالد بن الوليد
            </ButtonLink>
          </div>
        </div>
      </section>

      <section className="container-page py-16">
        <div className="grid gap-5 md:grid-cols-3">
          {pillars.map((pillar) => (
            <Link
              key={pillar.href}
              href={pillar.href}
              className="group rounded-2xl border border-ink-100 bg-white p-6 shadow-soft transition-all hover:-translate-y-0.5 hover:border-primary-200 hover:shadow-lift"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
                <pillar.icon className="h-5 w-5" aria-hidden />
              </span>
              <h2 className="mt-4 text-lg">{pillar.title}</h2>
              <p className="mt-2 text-sm leading-7 text-ink-500">{pillar.body}</p>
              <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-primary-600">
                تعرّف أكثر
                <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" aria-hidden />
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="bg-white/60 py-16">
        <div className="container-page">
          <SectionHeading
            eyebrow="البيانات الرسمية"
            title="أحدث البيانات"
            description="كل بيان يحمل رقماً رسمياً وتاريخ إصدار، مع إمكانية تحميل نسخة PDF عند توفرها."
            action={
              <ButtonLink href="/statements" variant="outline" size="sm">
                كل البيانات
              </ButtonLink>
            }
          />
          {statements.items.length === 0 ? (
            <EmptyState
              title="لا توجد بيانات منشورة بعد"
              description="ستظهر البيانات الرسمية هنا فور نشرها."
            />
          ) : (
            <div className="grid gap-5 md:grid-cols-3">
              {statements.items.map((statement, index) => (
                <StatementCard key={statement.id} statement={statement} index={index} />
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="container-page py-16">
        <SectionHeading
          eyebrow="الأخبار"
          title="آخر الأخبار"
          description="متابعة أخبار الحركة وأنشطتها وفعالياتها."
          action={
            <ButtonLink href="/news" variant="outline" size="sm">
              كل الأخبار
            </ButtonLink>
          }
        />
        {news.items.length === 0 ? (
          <EmptyState title="لا توجد أخبار منشورة بعد" />
        ) : (
          <div className="grid gap-5 md:grid-cols-3">
            {news.items.map((post) => (
              <NewsCard key={post.id} post={post} />
            ))}
          </div>
        )}
      </section>

      {events.length > 0 ? (
        <section className="container-page py-16">
          <SectionHeading eyebrow="الفعاليات" title="فعاليات قادمة" />
          <div className="grid gap-4 sm:grid-cols-2">
            {events.map((event) => (
              <article
                key={event.id}
                className="flex gap-4 rounded-2xl border border-ink-100 bg-white p-5 shadow-soft"
              >
                <div className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-xl bg-primary-50 text-primary-700">
                  <CalendarDays className="h-5 w-5" aria-hidden />
                </div>
                <div>
                  <h3 className="text-base">{event.title}</h3>
                  <p className="mt-1 text-sm text-ink-500">
                    {formatDate(event.startsAt)} — {event.location}
                  </p>
                  <p className="mt-2 line-clamp-2 text-sm text-ink-500">{event.description}</p>
                </div>
              </article>
            ))}
          </div>
        </section>
      ) : null}

      <section className="container-page pb-20">
        <div className="relative overflow-hidden rounded-3xl bg-primary-500 px-6 py-12 text-center text-white sm:px-12">
          <div className="pattern-lines pointer-events-none absolute inset-0 opacity-20" aria-hidden />
          <div className="relative">
            <h2 className="text-2xl text-white sm:text-3xl">كن جزءاً من الحركة</h2>
            <p className="mx-auto mt-3 max-w-2xl text-sm leading-8 text-primary-50">
              سجّل عضوية أساسية مجانية، أو اختر إحدى الفئات المدفوعة للحصول على البطاقة الإلكترونية ومزايا
              الفعاليات والتدريب. {about.intro[1]}
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <ButtonLink href="/register" variant="gold" size="lg">
                {ui.common.joinNow}
              </ButtonLink>
              <ButtonLink
                href="/volunteer"
                variant="outline"
                size="lg"
                className="border-white/30 bg-transparent text-white hover:bg-white/10"
              >
                تطوّع معنا
              </ButtonLink>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
