/**
 * Fallback content used when the database is not configured (preview builds).
 * Every entry is explicitly labelled as a demo entry, no political claims.
 */
export type DemoStatement = {
  id: string;
  statementNo: string;
  title: string;
  slug: string;
  content: string;
  issuedAt: string;
  publishedAt: string;
  pdfUrl: null;
};

export type DemoNews = {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  type: string;
  publishedAt: string;
};

export type DemoEvent = {
  id: string;
  title: string;
  description: string;
  location: string;
  startsAt: string;
};

const demoBody = 'نموذج توضيحي لعرض تصميم الصفحة. [سيُستبدل بنص الحركة الرسمي]';

export const demoStatements: DemoStatement[] = [
  {
    id: 'demo-statement-1',
    statementNo: 'TJ-S-2026-001',
    title: 'بيان توضيحي رقم ١',
    slug: 'demo-statement-1',
    content: demoBody,
    issuedAt: '2026-11-01T09:00:00.000Z',
    publishedAt: '2026-11-01T09:00:00.000Z',
    pdfUrl: null,
  },
  {
    id: 'demo-statement-2',
    statementNo: 'TJ-S-2026-002',
    title: 'بيان توضيحي رقم ٢',
    slug: 'demo-statement-2',
    content: demoBody,
    issuedAt: '2026-10-15T09:00:00.000Z',
    publishedAt: '2026-10-15T09:00:00.000Z',
    pdfUrl: null,
  },
  {
    id: 'demo-statement-3',
    statementNo: 'TJ-S-2026-003',
    title: 'بيان توضيحي رقم ٣',
    slug: 'demo-statement-3',
    content: demoBody,
    issuedAt: '2026-09-20T09:00:00.000Z',
    publishedAt: '2026-09-20T09:00:00.000Z',
    pdfUrl: null,
  },
];

export const demoNews: DemoNews[] = [
  {
    id: 'demo-news-1',
    title: 'خبر توضيحي — تصميم الصفحة',
    slug: 'demo-news-1',
    excerpt: 'محتوى تجريبي لعرض شكل بطاقات الأخبار في الموقع.',
    content: demoBody,
    type: 'NEWS',
    publishedAt: '2026-11-10T09:00:00.000Z',
  },
  {
    id: 'demo-news-2',
    title: 'خبر توضيحي — تصميم الصفحة',
    slug: 'demo-news-2',
    excerpt: 'محتوى تجريبي لعرض شكل بطاقات الأخبار في الموقع.',
    content: demoBody,
    type: 'NEWS',
    publishedAt: '2026-10-28T09:00:00.000Z',
  },
  {
    id: 'demo-news-3',
    title: 'خبر توضيحي — تصميم الصفحة',
    slug: 'demo-news-3',
    excerpt: 'محتوى تجريبي لعرض شكل بطاقات الأخبار في الموقع.',
    content: demoBody,
    type: 'NEWS',
    publishedAt: '2026-10-02T09:00:00.000Z',
  },
];

export const demoEvents: DemoEvent[] = [
  {
    id: 'demo-event-1',
    title: 'فعالية توضيحية',
    description: demoBody,
    location: 'ود مدني، الجزيرة',
    startsAt: '2026-12-12T16:00:00.000Z',
  },
];

export const demoPlans = [
  {
    tier: 'SUPPORTER' as const,
    nameAr: 'عضو داعم',
    priceSdg: 0,
    durationDays: null as number | null,
    includesCard: false,
    benefits: ['حساب عضو', 'استطلاعات الرأي', 'التطوع في اللجان', 'النشرة البريدية'],
    active: true,
    sortOrder: 1,
  },
  {
    tier: 'ORGANIZED' as const,
    nameAr: 'عضو منظم',
    priceSdg: 5000,
    durationDays: 30,
    includesCard: true,
    benefits: ['بطاقة عضوية إلكترونية', 'دعوات الفعاليات', 'قنوات تواصل خاصة'],
    active: true,
    sortOrder: 2,
  },
  {
    tier: 'ACTIVE' as const,
    nameAr: 'عضو فعال',
    priceSdg: 10000,
    durationDays: 30,
    includesCard: true,
    benefits: ['مزايا العضو المنظم', 'أولوية التدريب', 'أولوية المشاركة في الأنشطة'],
    active: true,
    sortOrder: 3,
  },
  {
    tier: 'INSTITUTIONAL_SPONSOR' as const,
    nameAr: 'راعٍ مؤسسي',
    priceSdg: 50000,
    durationDays: 30,
    includesCard: true,
    benefits: ['دعم مشاريع الحركة', 'تقارير الأثر', 'دعوات مختارة'],
    active: true,
    sortOrder: 4,
  },
];

export const demoBank = {
  name: 'بنكك',
  accountNumber: '3214582',
  beneficiary: 'حركة تحرير الجزيرة – السودان',
  currency: 'SDG',
  method: 'تحويل يدوي',
};

/** Two openings that are actually live; shown when no database is connected. */
export const demoJobs = [
  {
    id: 'demo-job-marketing',
    title: 'فرصة عمل في مجال التسويق',
    summary: 'فرصة عمل في مجال التسويق عبر منصة شريك. التفاصيل وشروط التقديم على صفحة الفرصة.',
    url: 'https://zoonasd.com/p/afraa-market.html',
    imageKey: null,
  },
  {
    id: 'demo-job-driver',
    title: 'فرصة عمل سائقين',
    summary: 'لكل من يملك مركبة: ركشة، سيارة صالون، شريحة، بوكس دبل كاب، في أي مكان في السودان في الولايات الآمنة.',
    url: 'https://tracka.zoonasd.com',
    imageKey: null,
  },
] as const;
