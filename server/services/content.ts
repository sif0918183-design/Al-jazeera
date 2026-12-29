import type { Event, Job, MembershipPlan, NewsPost, Page, PageSection, Statement } from '@prisma/client';
import { prisma, withDbFallback } from '@/lib/db';
import { demoBank, demoEvents, demoJobs, demoNews, demoPlans, demoStatements } from '@/content/demo';

export type StatementView = {
  id: string;
  statementNo: string;
  title: string;
  slug: string;
  content: string;
  issuedAt: Date;
  publishedAt: Date | null;
  pdfUrl: string | null;
  coverImage: string | null;
};

export type NewsView = {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  type: string;
  publishedAt: Date | null;
  coverImage: string | null;
};

export type EventView = {
  id: string;
  title: string;
  description: string;
  location: string;
  startsAt: Date;
};

export type PlanView = {
  tier: MembershipPlan['tier'];
  nameAr: string;
  priceSdg: number;
  durationDays: number | null;
  includesCard: boolean;
  benefits: string[];
  sortOrder: number;
};

const toStatementView = (statement: Statement): StatementView => ({
  id: statement.id,
  statementNo: statement.statementNo,
  title: statement.title,
  slug: statement.slug,
  content: statement.content,
  issuedAt: statement.issuedAt,
  publishedAt: statement.publishedAt,
  pdfUrl: statement.pdfUrl,
  coverImage: statement.coverImage,
});

const toNewsView = (post: NewsPost): NewsView => ({
  id: post.id,
  title: post.title,
  slug: post.slug,
  excerpt: post.excerpt,
  content: post.content,
  type: post.type,
  publishedAt: post.publishedAt,
  coverImage: post.coverImage,
});

const toEventView = (event: Event): EventView => ({
  id: event.id,
  title: event.title,
  description: event.description,
  location: event.location,
  startsAt: event.startsAt,
});

const fallbackStatements: StatementView[] = demoStatements.map((item) => ({
  ...item,
  issuedAt: new Date(item.issuedAt),
  publishedAt: new Date(item.publishedAt),
  coverImage: null,
}));

const fallbackNews: NewsView[] = demoNews.map((item) => ({
  id: item.id,
  title: item.title,
  slug: item.slug,
  excerpt: item.excerpt,
  content: item.content,
  type: item.type,
  publishedAt: new Date(item.publishedAt),
  coverImage: null,
}));

const fallbackEvents: EventView[] = demoEvents.map((item) => ({
  ...item,
  startsAt: new Date(item.startsAt),
}));

export async function getPlans(): Promise<PlanView[]> {
  return withDbFallback(
    async () => {
      const plans = await prisma.membershipPlan.findMany({ where: { active: true }, orderBy: { sortOrder: 'asc' } });
      return plans.map((plan) => ({
        tier: plan.tier,
        nameAr: plan.nameAr,
        priceSdg: plan.priceSdg,
        durationDays: plan.durationDays,
        includesCard: plan.includesCard,
        benefits: plan.benefits,
        sortOrder: plan.sortOrder,
      }));
    },
    demoPlans.map((plan) => ({ ...plan })),
  );
}

export async function getPlan(tier: MembershipPlan['tier']): Promise<PlanView | null> {
  const plans = await getPlans();
  return plans.find((plan) => plan.tier === tier) ?? null;
}

export async function getStatements(options: { limit?: number; page?: number; query?: string } = {}): Promise<{
  items: StatementView[];
  total: number;
}> {
  const limit = options.limit ?? 6;
  const page = Math.max(1, options.page ?? 1);
  const query = options.query?.trim() ?? '';

  return withDbFallback(
    async () => {
      const where = {
        publishedAt: { not: null },
        ...(query ? { OR: [{ title: { contains: query } }, { content: { contains: query } }] } : {}),
      };
      const [items, total] = await prisma.$transaction([
        prisma.statement.findMany({
          where,
          orderBy: { issuedAt: 'desc' },
          skip: (page - 1) * limit,
          take: limit,
        }),
        prisma.statement.count({ where }),
      ]);
      return { items: items.map(toStatementView), total };
    },
    {
      items: fallbackStatements
        .filter((item) => (query ? item.title.includes(query) || item.content.includes(query) : true))
        .slice((page - 1) * limit, page * limit),
      total: fallbackStatements.length,
    },
  );
}

export async function getStatementBySlug(slug: string): Promise<StatementView | null> {
  return withDbFallback(
    async () => {
      const statement = await prisma.statement.findFirst({ where: { slug, publishedAt: { not: null } } });
      return statement ? toStatementView(statement) : null;
    },
    fallbackStatements.find((item) => item.slug === slug) ?? null,
  );
}

export async function getNews(options: { limit?: number; page?: number; query?: string } = {}): Promise<{
  items: NewsView[];
  total: number;
}> {
  const limit = options.limit ?? 6;
  const page = Math.max(1, options.page ?? 1);
  const query = options.query?.trim() ?? '';

  return withDbFallback(
    async () => {
      const where = {
        publishedAt: { not: null },
        ...(query ? { OR: [{ title: { contains: query } }, { excerpt: { contains: query } }] } : {}),
      };
      const [items, total] = await prisma.$transaction([
        prisma.newsPost.findMany({
          where,
          orderBy: { publishedAt: 'desc' },
          skip: (page - 1) * limit,
          take: limit,
        }),
        prisma.newsPost.count({ where }),
      ]);
      return { items: items.map(toNewsView), total };
    },
    {
      items: fallbackNews
        .filter((item) => (query ? item.title.includes(query) || item.excerpt.includes(query) : true))
        .slice((page - 1) * limit, page * limit),
      total: fallbackNews.length,
    },
  );
}

export async function getNewsBySlug(slug: string): Promise<NewsView | null> {
  return withDbFallback(
    async () => {
      const post = await prisma.newsPost.findFirst({ where: { slug, publishedAt: { not: null } } });
      return post ? toNewsView(post) : null;
    },
    fallbackNews.find((item) => item.slug === slug) ?? null,
  );
}

export async function getUpcomingEvents(limit = 3): Promise<EventView[]> {
  return withDbFallback(
    async () => {
      const events = await prisma.event.findMany({
        where: { startsAt: { gte: new Date() } },
        orderBy: { startsAt: 'asc' },
        take: limit,
      });
      return events.map(toEventView);
    },
    fallbackEvents.slice(0, limit),
  );
}

export async function getSetting(key: string): Promise<string | null> {
  return withDbFallback(
    async () => {
      const setting = await prisma.siteSetting.findUnique({ where: { key } });
      return setting?.value ?? null;
    },
    null,
  );
}

export type BankDetails = {
  name: string;
  accountNumber: string;
  beneficiary: string;
  currency: string;
  method: string;
  supportMessage: string;
};

export async function getBankDetails(): Promise<BankDetails> {
  return withDbFallback(
    async () => {
      const rows = await prisma.siteSetting.findMany({
        where: { key: { in: ['bank.name', 'bank.accountNumber', 'bank.beneficiary', 'bank.currency', 'bank.method'] } },
      });
      const map = new Map(rows.map((row) => [row.key, row.value]));
      return {
        name: map.get('bank.name') ?? demoBank.name,
        accountNumber: map.get('bank.accountNumber') ?? demoBank.accountNumber,
        beneficiary: map.get('bank.beneficiary') ?? demoBank.beneficiary,
        currency: map.get('bank.currency') ?? demoBank.currency,
        method: map.get('bank.method') ?? demoBank.method,
        supportMessage: map.get('support.bankMessage') ?? 'للدعم المالي المرتبط بعضوية، ارفع إشعار التحويل من لوحة العضو ليتم اعتماده من المسؤول المالي.',
      };
    },
    {
      ...demoBank,
      supportMessage: 'للدعم المالي المرتبط بعضوية، ارفع إشعار التحويل من لوحة العضو ليتم اعتماده من المسؤول المالي.',
    },
  );
}

export async function getSiteSettings(): Promise<Record<string, string>> {
  return withDbFallback(
    async () => {
      const rows = await prisma.siteSetting.findMany();
      return Object.fromEntries(rows.map((row) => [row.key, row.value]));
    },
    {},
  );
}

export type PageView = {
  slug: string;
  title: string;
  intro: string;
  imageKey: string | null;
};

export type PageSectionView = {
  id: string;
  title: string;
  body: string;
  imageKey: string | null;
};

export type JobView = {
  id: string;
  title: string;
  summary: string | null;
  url: string;
  imageKey: string | null;
};

const toPageView = (page: Page): PageView => ({
  slug: page.slug,
  title: page.title,
  intro: page.content,
  imageKey: page.imageKey,
});

const toPageSectionView = (section: PageSection): PageSectionView => ({
  id: section.id,
  title: section.title,
  body: section.body,
  imageKey: section.imageKey,
});

const toJobView = (job: Job): JobView => ({
  id: job.id,
  title: job.title,
  summary: job.summary,
  url: job.url,
  imageKey: job.imageKey,
});

export async function getPage(slug: string): Promise<PageView | null> {
  return withDbFallback(
    async () => {
      const page = await prisma.page.findUnique({ where: { slug } });
      return page ? toPageView(page) : null;
    },
    null,
  );
}

export async function getPageSections(slug: string): Promise<PageSectionView[]> {
  return withDbFallback(
    async () => {
      const sections = await prisma.pageSection.findMany({
        where: { page: slug, published: true },
        orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
      });
      return sections.map(toPageSectionView);
    },
    [],
  );
}

export async function getJobs(): Promise<JobView[]> {
  return withDbFallback(
    async () => {
      const jobs = await prisma.job.findMany({
        where: { published: true },
        orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
      });
      return jobs.map(toJobView);
    },
    demoJobs.map((job) => ({ ...job })),
  );
}
