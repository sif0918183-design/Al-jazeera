import { describe, expect, it } from 'vitest';
import {
  formatBrigadeRecord,
  formatBrigadeRecords,
  normalizeWhatsAppNumber,
  whatsappHref,
  type BrigadeAdminRecord,
} from '@/lib/brigade-data';

const record: BrigadeAdminRecord = {
  id: 'rec-1',
  reference: 'BRG-2026-ABC',
  status: 'NEW',
  createdAt: new Date('2026-01-02T10:00:00.000Z'),
  consentAt: new Date('2026-01-02T10:00:00.000Z'),
  userAgent: null,
  decryptError: false,
  data: {
    fullName: 'محمد أحمد علي',
    gender: 'ذكر',
    maritalStatus: 'متزوج',
    birthDate: '1990-01-01',
    birthPlace: 'ود مدني',
    originCity: 'الجزيرة أبا',
    currentCity: 'الخرطوم',
    currentResidence: 'حي الرياض',
    education: 'بكالوريوس',
    major: '',
    job: 'مهندس',
    training: 'جيد',
    bloodType: 'O+',
    chronicDiseases: '',
    phone: '0912345678',
    whatsapp: '0912345678',
  },
};

describe('brigade admin formatting', () => {
  it('normalizes Sudanese WhatsApp numbers', () => {
    expect(normalizeWhatsAppNumber('0912345678')).toBe('249912345678');
    expect(normalizeWhatsAppNumber('+249 912 345 678')).toBe('249912345678');
    expect(normalizeWhatsAppNumber('00249912345678')).toBe('249912345678');
    expect(normalizeWhatsAppNumber('')).toBeNull();
    expect(normalizeWhatsAppNumber('123')).toBeNull();
  });

  it('builds a wa.me link only for a valid number', () => {
    expect(whatsappHref('0912345678')).toBe('https://wa.me/249912345678');
    expect(whatsappHref(null)).toBeNull();
  });

  it('formats one record with readable labels and omits empty fields', () => {
    const text = formatBrigadeRecord(record);
    expect(text).toContain('الاسم رباعي: محمد أحمد علي');
    expect(text).toContain('رقم الواتساب: 0912345678');
    expect(text).not.toContain('التخصص:');
  });

  it('formats all records as tab-separated rows for spreadsheets', () => {
    const text = formatBrigadeRecords([record, { ...record, id: 'rec-2', reference: 'BRG-2026-DEF' }]);
    const lines = text.split('\n');
    expect(lines).toHaveLength(3);
    expect(lines[0]!.split('\t')).toContain('الاسم رباعي');
    expect(lines[1]!.split('\t')).toContain('BRG-2026-ABC');
    expect(lines[2]!.split('\t')).toContain('BRG-2026-DEF');
  });

  it('keeps undecryptable records visible with an explicit warning', () => {
    const text = formatBrigadeRecord({ ...record, data: null, decryptError: true });
    expect(text).toContain('تعذّر فك التشفير');
  });
});
