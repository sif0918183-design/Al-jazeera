/**
 * Prisma failures reach the admin screens as opaque 500s in production.
 * These helpers turn them into something an operator can act on.
 */
export type DbFailureKind = 'schema' | 'connection' | 'client' | 'unknown';

export type DbFailure = {
  kind: DbFailureKind;
  code: string | null;
  message: string;
  hint: string | null;
};

const MIGRATION_HINT = 'npx prisma migrate deploy';
const CONNECTION_HINT = 'راجع DATABASE_URL في متغيّرات البيئة على Vercel';

const SCHEMA_CODES = new Set(['P2021', 'P2022', 'P2010']);
const CONNECTION_CODES = new Set(['P1000', 'P1001', 'P1002', 'P1008', 'P1010', 'P1017']);

const readCode = (error: unknown): string | null => {
  if (typeof error !== 'object' || error === null) return null;
  const code = (error as { code?: unknown }).code;
  return typeof code === 'string' ? code : null;
};

const readMessage = (error: unknown): string => {
  if (error instanceof Error) return error.message;
  if (typeof error === 'string') return error;
  return '';
};

const readName = (error: unknown): string =>
  typeof error === 'object' && error !== null && 'name' in error ? String((error as { name: unknown }).name) : '';

export function describeDbFailure(error: unknown): DbFailure {
  const code = readCode(error);
  const message = readMessage(error);
  const name = readName(error);
  const lower = message.toLowerCase();

  const mentionsMissingObject =
    lower.includes('does not exist') &&
    (lower.includes('relation') || lower.includes('column') || lower.includes('table'));

  if ((code !== null && SCHEMA_CODES.has(code)) || mentionsMissingObject) {
    return {
      kind: 'schema',
      code,
      message:
        'قاعدة البيانات لا تحتوي الجداول أو الأعمدة التي يطلبها هذا الإصدار من الموقع. ' +
        'لم تُطبَّق الترحيلات الجديدة على قاعدة الإنتاج بعد.',
      hint: MIGRATION_HINT,
    };
  }

  if (
    (code !== null && CONNECTION_CODES.has(code)) ||
    name === 'PrismaClientInitializationError' ||
    lower.includes('econnrefused') ||
    lower.includes('enotfound') ||
    lower.includes('etimedout') ||
    lower.includes("can't reach database server") ||
    lower.includes('connection terminated') ||
    lower.includes('too many connections')
  ) {
    return {
      kind: 'connection',
      code,
      message: 'تعذّر الاتصال بقاعدة البيانات، أو أن الاتصال مقطوع مؤقتاً.',
      hint: CONNECTION_HINT,
    };
  }

  if (lower.includes('cannot read properties of undefined') || lower.includes('is not a function')) {
    return {
      kind: 'client',
      code,
      message:
        'عميل Prisma في هذا النشر لا يطابق مخطط قاعدة البيانات (الجدول غير معروف في العميل). ' +
        'أعد النشر بعد توليد العميل من جديد.',
      hint: 'npm run build',
    };
  }

  return {
    kind: 'unknown',
    code,
    message: 'حدث خطأ غير متوقع أثناء قراءة البيانات من قاعدة البيانات.',
    hint: null,
  };
}

export function isDbFailure(error: unknown): boolean {
  return describeDbFailure(error).kind !== 'unknown';
}
