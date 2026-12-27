const messages: Record<string, string> = {
  MEMBER_NOT_FOUND: 'العضو غير موجود.',
  ACCOUNT_NOT_ACTIVE: 'الحساب غير نشط.',
  TIER_WITHOUT_CARD: 'هذه الفئة لا تتضمن بطاقة إلكترونية.',
  CARD_PAYMENT_REQUIRED: 'يلزم اعتماد رسم استخراج البطاقة قبل إصدارها.',
  CARD_PURPOSE_INVALID: 'طلب البطاقة غير متوافق مع فئة العضوية الحالية.',
  CARD_ALREADY_ISSUED: 'لديك بطاقة نشطة بالفعل.',
  TIER_EXPIRED: 'انتهى اشتراكك. يرجى التجديد أولاً.',
  IDENTITY_NOT_APPROVED: 'يجب اعتماد التحقق من الهوية أولاً.',
  IDENTITY_ALREADY_APPROVED: 'تم اعتماد هويتك مسبقاً.',
  IDENTITY_UNDER_REVIEW: 'بيانات الهوية قيد المراجعة بالفعل.',
  VERIFICATION_NOT_FOUND: 'طلب التحقق غير موجود.',
  VERIFICATION_ALREADY_REVIEWED: 'تمت مراجعة هذا الطلب مسبقاً.',
  PAYMENT_NOT_FOUND: 'طلب الدفع غير موجود.',
  PAYMENT_ALREADY_REVIEWED: 'تمت مراجعة طلب الدفع مسبقاً.',
  PENDING_PAYMENT_EXISTS: 'لديك طلب دفع قيد المراجعة بالفعل.',
  DUPLICATE_RECEIPT: 'هذا الإشعار مستخدم مسبقاً في طلب آخر.',
  PLAN_UNAVAILABLE: 'الفئة المطلوبة غير متاحة حالياً.',
  STORAGE_NOT_CONFIGURED: 'خدمة تخزين الملفات غير مهيأة على هذا النشر. أبلغ الإدارة الفنية بإعداد متغيرات S3.',
  FILE_ENCRYPTION_UNAVAILABLE: 'تعذّر حفظ الملف بشكل آمن. أبلغ الإدارة الفنية بإعداد مفتاح التشفير.',
  SEPARATION_OF_DUTIES: 'فصل الصلاحيات: لا يمكن اعتماد الدفع والهوية لنفس العضو من نفس المسؤول.',
  FILE_TOO_LARGE: 'حجم الملف أكبر من 5 ميجابايت.',
  FILE_TYPE: 'نوع الملف غير مدعوم. المسموح: JPG، PNG، WebP، PDF.',
  PHOTO_MUST_BE_IMAGE: 'الصورة الشخصية يجب أن تكون صورة.',
  REASON_REQUIRED: 'يجب إدخال سبب الرفض.',
  RATE_LIMITED: 'محاولات كثيرة. يرجى المحاولة بعد قليل.',
  DB_UNAVAILABLE: 'قاعدة البيانات غير مهيأة.',
};

export function serviceErrorMessage(code: string | undefined): string {
  if (!code) return 'حدث خطأ غير متوقع.';
  return messages[code] ?? 'حدث خطأ غير متوقع.';
}
