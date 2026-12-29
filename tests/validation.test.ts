import { describe, expect, it } from 'vitest';
import { normalizeSudanesePhone } from '@/lib/phone';
import { cardPaymentRequestSchema, contactSchema, loginSchema, paymentRequestSchema, registerSchema, twoFactorTokenSchema, volunteerSchema } from '@/lib/validation';

const validRegistration = {
  fullName: 'محمد أحمد علي',
  email: 'Member@Example.com',
  phone: '0912345678',
  password: 'Tahrir2026!',
  confirmPassword: 'Tahrir2026!',
  nationality: 'سوداني',
  birthDate: '1990-05-01',
  currentState: 'الجزيرة',
  originState: 'الجزيرة',
  profession: 'مهندس',
  interests: ['التطوع'],
  consent: true as const,
};

describe('phone normalisation', () => {
  it('normalises local and international Sudanese numbers', () => {
    expect(normalizeSudanesePhone('0912345678')).toBe('+249912345678');
    expect(normalizeSudanesePhone('+249 91 234 5678')).toBe('+249912345678');
    expect(normalizeSudanesePhone('00249912345678')).toBe('+249912345678');
  });

  it('rejects non-Sudanese or malformed numbers', () => {
    expect(normalizeSudanesePhone('+201234567890')).toBeNull();
    expect(normalizeSudanesePhone('12345')).toBeNull();
    expect(normalizeSudanesePhone('abc')).toBeNull();
  });
});

describe('registration schema', () => {
  it('accepts a complete registration and normalises email/phone', () => {
    const parsed = registerSchema.parse(validRegistration);
    expect(parsed.email).toBe('member@example.com');
    expect(parsed.phone).toBe('+249912345678');
  });

  it('requires matching passwords', () => {
    const result = registerSchema.safeParse({ ...validRegistration, confirmPassword: 'Different2026' });
    expect(result.success).toBe(false);
  });

  it('requires privacy consent', () => {
    const result = registerSchema.safeParse({ ...validRegistration, consent: false });
    expect(result.success).toBe(false);
  });

  it('rejects weak passwords', () => {
    expect(registerSchema.safeParse({ ...validRegistration, password: 'short1', confirmPassword: 'short1' }).success).toBe(false);
    expect(
      registerSchema.safeParse({ ...validRegistration, password: 'onlyletters', confirmPassword: 'onlyletters' }).success,
    ).toBe(false);
  });
});

describe('login schema', () => {
  it('accepts a 6 digit second factor and an empty one', () => {
    expect(loginSchema.safeParse({ email: 'a@b.co', password: 'x', token: '123456' }).success).toBe(true);
    expect(loginSchema.safeParse({ email: 'a@b.co', password: 'x', token: '' }).success).toBe(true);
  });

  it('validates the second factor format separately from the login payload', () => {
    expect(twoFactorTokenSchema.safeParse('123456').success).toBe(true);
    expect(twoFactorTokenSchema.safeParse('12ab').success).toBe(false);
    expect(twoFactorTokenSchema.safeParse('12345').success).toBe(false);
  });
});

describe('payment request schema', () => {
  it('accepts a paid tier with a past transfer date', () => {
    const result = paymentRequestSchema.safeParse({
      tier: 'ACTIVE',
      transferAmount: '20000',
      transferDate: '2026-01-01',
      referenceNo: 'REF-1',
    });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.transferAmount).toBe(20000);
  });

  it('accepts a standalone card-fee request without a membership tier', () => {
    const result = cardPaymentRequestSchema.safeParse({
      transferAmount: '50000',
      transferDate: '2026-01-01',
      referenceNo: 'CARD-1',
    });
    expect(result.success).toBe(true);
  });

  it('rejects the retired ORGANIZED tier', () => {
    expect(paymentRequestSchema.safeParse({
      tier: 'ORGANIZED',
      transferAmount: 5000,
      transferDate: '2026-01-01',
    }).success).toBe(false);
  });

  it('rejects supporter tier and future transfer dates', () => {
    expect(
      paymentRequestSchema.safeParse({ tier: 'SUPPORTER', transferAmount: 5000, transferDate: '2026-01-01' }).success,
    ).toBe(false);
    const future = new Date(Date.now() + 5 * 86_400_000).toISOString().slice(0, 10);
    expect(paymentRequestSchema.safeParse({ tier: 'ACTIVE', transferAmount: 5000, transferDate: future }).success).toBe(
      false,
    );
  });
});

describe('contact and volunteer schemas', () => {
  it('blocks honeypot submissions', () => {
    const base = { name: 'سارة', email: 's@example.com', subject: 'استفسار', message: 'رسالة تجريبية طويلة' };
    expect(contactSchema.safeParse(base).success).toBe(true);
    expect(contactSchema.safeParse({ ...base, honeypot: 'bot' }).success).toBe(false);
  });

  it('requires a substantive motivation', () => {
    const base = { committee: 'الإعلام', skills: ['تحرير'], motivation: 'قصيرة' };
    expect(volunteerSchema.safeParse(base).success).toBe(false);
    expect(volunteerSchema.safeParse({ ...base, motivation: 'أرغب في المساهمة بخبرتي في التحرير والتدقيق اللغوي.' }).success).toBe(
      true,
    );
  });
});
