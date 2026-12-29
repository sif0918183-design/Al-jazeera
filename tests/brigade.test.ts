import { describe, expect, it } from 'vitest';
import { brigadeRegistrationSchema } from '@/lib/validation';

const valid = {
  fullName: 'محمد أحمد علي حسن',
  gender: 'ذكر',
  maritalStatus: 'متزوج',
  birthDate: '1990-01-01',
  birthPlace: 'ود مدني',
  originCity: 'الجزيرة أبا',
  currentCity: 'الخرطوم',
  currentResidence: 'حي الرياض، شارع 15، منزل 7',
  education: 'بكالوريوس',
  major: '',
  job: 'مهندس',
  training: 'جيد',
  bloodType: 'O+',
  chronicDiseases: '',
  phone: '',
  whatsapp: '0912345678',
  consent: true,
  website: '',
};

describe('brigadeRegistrationSchema', () => {
  it('accepts a complete form and normalizes optional values', () => {
    const parsed = brigadeRegistrationSchema.parse(valid);
    expect(parsed.whatsapp).toBe('+249912345678');
    expect(parsed.phone).toBeUndefined();
    expect(parsed.major).toBeUndefined();
    expect(parsed.chronicDiseases).toBeUndefined();
    expect(parsed.website).toBe('');
  });

  it('requires explicit consent', () => {
    expect(brigadeRegistrationSchema.safeParse({ ...valid, consent: false }).success).toBe(false);
  });

  it('rejects a future birth date', () => {
    expect(brigadeRegistrationSchema.safeParse({ ...valid, birthDate: '2999-01-01' }).success).toBe(false);
  });

  it('rejects an invalid Sudanese WhatsApp number', () => {
    expect(brigadeRegistrationSchema.safeParse({ ...valid, whatsapp: '123' }).success).toBe(false);
  });

  it('rejects a name containing digits', () => {
    expect(brigadeRegistrationSchema.safeParse({ ...valid, fullName: 'محمد 123' }).success).toBe(false);
  });

  it('rejects an unknown blood type', () => {
    expect(brigadeRegistrationSchema.safeParse({ ...valid, bloodType: 'X+' }).success).toBe(false);
  });
});
