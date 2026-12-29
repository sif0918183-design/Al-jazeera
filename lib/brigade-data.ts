export type BrigadeRegistrationData = {
  fullName: string;
  gender: string;
  maritalStatus: string;
  birthDate: string;
  birthPlace: string;
  originCity: string;
  currentCity: string;
  currentResidence: string;
  education: string;
  major?: string;
  job: string;
  training: string;
  bloodType: string;
  chronicDiseases?: string;
  phone?: string;
  whatsapp: string;
  consentAt?: string;
  version?: number;
  source?: string;
};

export type BrigadeAdminRecord = {
  id: string;
  reference: string;
  status: string;
  createdAt: Date;
  consentAt: Date;
  userAgent: string | null;
  data: BrigadeRegistrationData | null;
  decryptError: boolean;
};

export const BRIGADE_FIELD_LABELS: Record<keyof BrigadeRegistrationData, string> = {
  fullName: 'الاسم رباعي',
  gender: 'الجنس',
  maritalStatus: 'الحالة الاجتماعية',
  birthDate: 'تاريخ الميلاد',
  birthPlace: 'مكان الميلاد',
  originCity: 'المدينة الأصل',
  currentCity: 'المدينة الحالية',
  currentResidence: 'السكن الحالي',
  education: 'المؤهل الدراسي',
  major: 'التخصص',
  job: 'الوظيفة الحالية',
  training: 'التدريب',
  bloodType: 'فصيلة الدم',
  chronicDiseases: 'الأمراض المزمنة',
  phone: 'رقم الاتصال',
  whatsapp: 'رقم الواتساب',
  consentAt: 'تاريخ الموافقة',
  version: 'إصدار الاستمارة',
  source: 'المصدر',
};

export const BRIGADE_FIELD_ORDER: (keyof BrigadeRegistrationData)[] = [
  'fullName',
  'gender',
  'maritalStatus',
  'birthDate',
  'birthPlace',
  'originCity',
  'currentCity',
  'currentResidence',
  'education',
  'major',
  'job',
  'training',
  'bloodType',
  'chronicDiseases',
  'phone',
  'whatsapp',
];

function cell(value: unknown): string {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/[\t\r\n]+/g, ' ')
    .trim();
}

function dateCell(value: Date | string): string {
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toISOString().slice(0, 10);
}

export function brigadeStatusLabel(status: string): string {
  return status === 'NEW' ? 'جديد' : status;
}

export function formatBrigadeRecord(record: BrigadeAdminRecord): string {
  const lines = [
    `الرقم المرجعي: ${record.reference}`,
    `الحالة: ${brigadeStatusLabel(record.status)}`,
    `تاريخ التسجيل: ${dateCell(record.createdAt)}`,
  ];
  if (record.data) {
    for (const key of BRIGADE_FIELD_ORDER) {
      const value = record.data[key];
      if (value !== undefined && value !== null && String(value).trim()) {
        lines.push(`${BRIGADE_FIELD_LABELS[key]}: ${cell(value)}`);
      }
    }
  } else {
    lines.push('البيانات: تعذّر فك التشفير');
  }
  return lines.join('\n');
}

export function formatBrigadeRecords(records: BrigadeAdminRecord[]): string {
  const header = [
    'الرقم المرجعي',
    'الحالة',
    'تاريخ التسجيل',
    ...BRIGADE_FIELD_ORDER.map((key) => BRIGADE_FIELD_LABELS[key]),
    'ملاحظات',
  ];
  const rows = records.map((record) => [
    record.reference,
    brigadeStatusLabel(record.status),
    dateCell(record.createdAt),
    ...BRIGADE_FIELD_ORDER.map((key) => cell(record.data?.[key])),
    record.decryptError ? 'تعذّر فك التشفير' : '',
  ]);
  return [header, ...rows].map((row) => row.join('\t')).join('\n');
}

/** Converts local Sudanese numbers such as 0912345678 to 249912345678. */
export function normalizeWhatsAppNumber(value: string | null | undefined): string | null {
  const digits = (value ?? '').replace(/\D/g, '');
  if (!digits) return null;
  let normalized = digits.startsWith('00') ? digits.slice(2) : digits;
  if (normalized.startsWith('0')) normalized = `249${normalized.slice(1)}`;
  if (normalized.length < 8 || normalized.length > 15) return null;
  return normalized;
}

export function whatsappHref(value: string | null | undefined): string | null {
  const number = normalizeWhatsAppNumber(value);
  return number ? `https://wa.me/${number}` : null;
}
