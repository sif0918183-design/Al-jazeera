import { describe, expect, it } from 'vitest';
import { safeRedirectPath } from '@/lib/safe-redirect';

describe('safeRedirectPath', () => {
  it('keeps safe same-site paths, queries and fragments', () => {
    expect(safeRedirectPath('/admin?tab=members#list')).toBe('/admin?tab=members#list');
  });

  it('rejects protocol-relative and absolute external URLs', () => {
    expect(safeRedirectPath('//evil.example/path')).toBe('/dashboard');
    expect(safeRedirectPath('/..//evil.example/path')).toBe('/dashboard');
    expect(safeRedirectPath('https://evil.example/path')).toBe('/dashboard');
  });

  it('rejects backslash and control-character variants', () => {
    expect(safeRedirectPath('/\\\\evil.example')).toBe('/dashboard');
    expect(safeRedirectPath('/%0d%0aLocation:evil')).toBe('/%0d%0aLocation:evil');
    expect(safeRedirectPath('/admin\nhttps://evil.example')).toBe('/dashboard');
  });

  it('uses the fallback for empty and non-string values', () => {
    expect(safeRedirectPath('')).toBe('/dashboard');
    expect(safeRedirectPath(null)).toBe('/dashboard');
    expect(safeRedirectPath('/login', '/')).toBe('/login');
  });
});
