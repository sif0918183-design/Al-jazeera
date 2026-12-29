import { z } from 'zod';
import { normalizeSudanesePhone } from '../phone';

const arabicOrLatinName = /^[\p{L}\p{M}\s'.-]{3,80}$/u;

export const emailSchema = z
  .string()
  .trim()
  .min(5, 'البريد الإلكتروني مطلوب')
  .max(120)
  .email('صيغة البريد الإلكتروني غير صحيحة')
  .transform((value) => value.toLowerCase());

export const phoneSchema = z
  .string()
  .trim()
  .min(1, 'رقم الهاتف مطلوب')
  .transform((value, ctx) => {
    const normalized = normalizeSudanesePhone(value);
    if (!normalized) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'رقم هاتف سوداني غير صحيح (مثال: +249912345678)',
      });
      return z.NEVER;
    }
    return normalized;
  });

export const passwordSchema = z
  .string()
  .min(10, 'كلمة المرور يجب ألا تقل عن 10 أحرف')
  .max(128)
  .regex(/[A-Za-z\u0600-\u06FF]/, 'يجب أن تحتوي على حرف واحد على الأقل')
  .regex(/\d/, 'يجب أن تحتوي على رقم واحد على الأقل');

export const registerSchema = z
  .object({
    fullName: z.string().trim().regex(arabicOrLatinName, 'الاسم الكامل مطلوب (3 أحرف على الأقل)'),
    email: emailSchema,
    phone: phoneSchema,
    password: passwordSchema,
    confirmPassword: z.string(),
    nationality: z.string().trim().min(2, 'الجنسية مطلوبة').max(60),
    birthDate: z.coerce
      .date()
      .refine((date) => date > new Date('1900-01-01') && date <= new Date(), 'تاريخ ميلاد غير صحيح'),
    currentState: z.string().trim().min(2, 'ولاية الإقامة مطلوبة').max(60),
    originState: z.string().trim().min(2, 'الولاية الأصلية مطلوبة').max(60),
    profession: z.string().trim().min(2, 'المهنة مطلوبة').max(80),
    interests: z.array(z.string().trim().min(1).max(40)).max(12).default([]),
    consent: z.literal(true, { message: 'يجب الموافقة على الخصوصية والشروط' }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'كلمتا المرور غير متطابقتين',
    path: ['confirmPassword'],
  });

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'كلمة المرور مطلوبة'),
  token: z.string().trim().max(10, 'رمز التحقق غير صحيح').optional().or(z.literal('')),
});

export const twoFactorTokenSchema = z
  .string()
  .trim()
  .regex(/^\d{6}$/, 'رمز التحقق يجب أن يكون 6 أرقام');

export const forgotPasswordSchema = z.object({ email: emailSchema });

export const resetPasswordSchema = z
  .object({
    token: z.string().min(20, 'رابط غير صالح'),
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'كلمتا المرور غير متطابقتين',
    path: ['confirmPassword'],
  });

const paymentDetailsSchema = z.object({
  transferAmount: z.coerce
    .number({ message: 'المبلغ مطلوب' })
    .int('المبلغ يجب أن يكون رقماً صحيحاً')
    .min(100, 'المبلغ غير صحيح')
    .max(100_000_000),
  transferDate: z.coerce
    .date()
    .refine((date) => date.getTime() <= Date.now() + 86_400_000, 'تاريخ التحويل لا يمكن أن يكون في المستقبل')
    .refine((date) => date.getTime() > new Date('2024-01-01').getTime(), 'تاريخ التحويل غير صحيح'),
  referenceNo: z.string().trim().max(40).optional().or(z.literal('')),
  memberNote: z.string().trim().max(500).optional().or(z.literal('')),
});

export const paymentRequestSchema = paymentDetailsSchema.extend({
  tier: z.enum(['ACTIVE', 'INSTITUTIONAL_SPONSOR']),
});

export const cardPaymentRequestSchema = paymentDetailsSchema;

export const identitySchema = z.object({
  idType: z.enum(['NATIONAL_ID', 'PASSPORT', 'DRIVING_LICENSE', 'OTHER']),
  fullNameOnId: z.string().trim().regex(arabicOrLatinName, 'الاسم كما في الهوية مطلوب'),
  consent: z.literal(true, { message: 'يجب الموافقة على معالجة البيانات' }),
});

export const reviewSchema = z.object({
  decision: z.enum(['APPROVED', 'REJECTED']),
  reason: z.string().trim().max(500).optional().or(z.literal('')),
});

export const volunteerSchema = z.object({
  committee: z.string().trim().min(2, 'اللجنة مطلوبة').max(60),
  skills: z.array(z.string().trim().min(1).max(40)).max(12).default([]),
  motivation: z.string().trim().min(20, 'يرجى كتابة 20 حرفاً على الأقل').max(1000),
});

export const contactSchema = z.object({
  name: z.string().trim().min(2, 'الاسم مطلوب').max(80),
  email: emailSchema,
  subject: z.string().trim().min(3, 'الموضوع مطلوب').max(120),
  message: z.string().trim().min(10, 'الرسالة قصيرة جداً').max(2000),
  honeypot: z.string().max(0).optional().or(z.literal('')),
});

export const profileSchema = z.object({
  fullName: z.string().trim().regex(arabicOrLatinName, 'الاسم غير صحيح'),
  phone: phoneSchema,
  profession: z.string().trim().min(2).max(80),
  currentState: z.string().trim().min(2).max(60),
  interests: z.array(z.string().trim().min(1).max(40)).max(12).default([]),
});

export const statementSchema = z.object({
  statementNo: z.string().trim().min(1).max(30),
  title: z.string().trim().min(3).max(160),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(120)
    .regex(/^[\p{L}\p{N}-]+$/u, 'الرابط يجب أن يحتوي حروفاً وأرقاماً وشرطات فقط'),
  content: z.string().trim().min(20).max(50_000),
  coverImage: z.string().trim().max(400).optional().nullable(),
  issuedAt: z.coerce.date(),
  publishedAt: z.coerce.date().optional().nullable(),
});

export const newsSchema = z.object({
  title: z.string().trim().min(3).max(160),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(120)
    .regex(/^[\p{L}\p{N}-]+$/u, 'الرابط يجب أن يحتوي حروفاً وأرقاماً وشرطات فقط'),
  excerpt: z.string().trim().min(10).max(300),
  content: z.string().trim().min(20).max(50_000),
  type: z.enum(['NEWS', 'PRESS_RELEASE', 'EVENT']),
  coverImage: z.string().trim().max(400).optional().nullable(),
  publishedAt: z.coerce.date().optional().nullable(),
});

const mediaPath = z
  .string()
  .trim()
  .max(400)
  .refine((value) => value === '' || value.startsWith('/') || /^https:\/\//i.test(value), {
    message: 'مسار الصورة غير صحيح',
  });

export const pageSchema = z.object({
  slug: z.enum(['about', 'program']),
  title: z.string().trim().min(3).max(160),
  intro: z.string().trim().max(20_000).default(''),
  imageKey: mediaPath.optional().nullable(),
});

export const pageSectionSchema = z.object({
  page: z.enum(['about', 'program']),
  title: z.string().trim().min(2).max(160),
  body: z.string().trim().min(1).max(20_000),
  imageKey: mediaPath.optional().nullable(),
  sortOrder: z.coerce.number().int().min(0).max(999).default(0),
  published: z.boolean().default(true),
});

export const jobSchema = z.object({
  title: z.string().trim().min(2).max(160),
  summary: z.string().trim().max(600).optional().nullable(),
  url: z
    .string()
    .trim()
    .min(8)
    .max(400)
    .refine((value) => /^https:\/\/[^\s]+$/i.test(value), { message: 'الرابط يجب أن يبدأ بـ https://' }),
  imageKey: mediaPath.optional().nullable(),
  sortOrder: z.coerce.number().int().min(0).max(999).default(0),
  published: z.boolean().default(true),
});

export const settingsSchema = z.object({
  bankName: z.string().trim().min(2).max(80),
  bankAccountNumber: z.string().trim().min(2).max(60),
  bankBeneficiary: z.string().trim().min(2).max(120),
  supportMessage: z.string().trim().min(2).max(500),
  contactEmail: emailSchema,
  tagline: z.string().trim().min(2).max(120),
  cardShowPhoto: z.boolean().default(false),
  identityAutoPurgeDays: z.coerce.number().int().min(0).max(3650).default(0),
});

export const planSchema = z.object({
  tier: z.enum(['SUPPORTER', 'ORGANIZED', 'ACTIVE', 'INSTITUTIONAL_SPONSOR']),
  priceSdg: z.coerce.number().int().min(0).max(100_000_000),
  durationDays: z.coerce.number().int().min(0).max(3650),
  includesCard: z.boolean().default(false),
  benefits: z.string().max(1000).default(''),
});

const brigadeText = (label: string, min: number, max: number) =>
  z
    .string()
    .trim()
    .min(min, `${label} مطلوب`)
    .max(max, `${label} طويل جداً`)
    .refine((value) => !/[\u0000-\u001f\u007f]/.test(value), 'الحقل يحتوي على محارف غير صحيحة');

const optionalBrigadeText = (max: number) =>
  z.preprocess(
    (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
    z.string().trim().max(max, 'الحقل طويل جداً').optional(),
  );

const optionalBrigadePhone = z.preprocess(
  (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
  phoneSchema.optional(),
);

const brigadePlace = (label: string) => brigadeText(label, 2, 120);

export const brigadeRegistrationSchema = z.object({
  fullName: brigadeText('الاسم رباعي', 3, 120).regex(
    /^[\p{L}\p{M}\s'.-]+$/u,
    'الاسم يجب أن يحتوي على حروف فقط',
  ),
  gender: z.enum(['ذكر', 'أنثى'], { message: 'الجنس مطلوب' }),
  maritalStatus: z.enum(['أعزب', 'متزوج', 'أرمل', 'مطلق'], { message: 'الحالة الاجتماعية مطلوبة' }),
  birthDate: z.coerce
    .date()
    .refine((date) => date > new Date('1900-01-01') && date <= new Date(), 'تاريخ ميلاد غير صحيح'),
  birthPlace: brigadePlace('مكان الميلاد'),
  originCity: brigadePlace('المدينة الأصل'),
  currentCity: brigadePlace('المدينة الحالية'),
  currentResidence: brigadeText('السكن الحالي', 5, 200),
  education: brigadeText('المؤهل الدراسي', 2, 120),
  major: optionalBrigadeText(120),
  job: brigadeText('الوظيفة الحالية', 2, 120),
  training: z.enum(['جيد', 'متوسط', 'غير متدرب'], { message: 'حالة التدريب مطلوبة' }),
  bloodType: z.enum(['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'], {
    message: 'فصيلة الدم مطلوبة',
  }),
  chronicDiseases: optionalBrigadeText(500),
  phone: optionalBrigadePhone,
  whatsapp: phoneSchema,
  consent: z.literal(true, { message: 'يجب الموافقة على حفظ البيانات' }),
  website: z.string().max(200).optional().default(''),
});

export type BrigadeRegistrationInput = z.infer<typeof brigadeRegistrationSchema>;

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type PaymentRequestInput = z.infer<typeof paymentRequestSchema>;
export type IdentityInput = z.infer<typeof identitySchema>;
export type VolunteerInput = z.infer<typeof volunteerSchema>;
export type ContactInput = z.infer<typeof contactSchema>;
export type ProfileInput = z.infer<typeof profileSchema>;
export type SettingsInput = z.infer<typeof settingsSchema>;
