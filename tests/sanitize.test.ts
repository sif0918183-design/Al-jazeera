import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { escapeText, sanitizeHtml } from '@/lib/sanitize';

describe('sanitizeHtml', () => {
  it('keeps the formatting tags the editor produces', () => {
    const html = '<h2>عنوان</h2><p><strong>نص</strong> و<em>تأكيد</em></p><ul><li>بند</li></ul>';
    expect(sanitizeHtml(html)).toBe(html);
  });

  it('drops scripts together with their content', () => {
    const out = sanitizeHtml('<p>قبل</p><script>alert(1)</script><p>بعد</p>');
    expect(out).not.toContain('script');
    expect(out).not.toContain('alert');
    expect(out).toContain('قبل');
  });

  it('removes event handler attributes', () => {
    const out = sanitizeHtml('<p onerror="alert(1)" onclick="alert(2)">نص</p>');
    expect(out).toBe('<p>نص</p>');
  });

  it('removes style attributes', () => {
    expect(sanitizeHtml('<p style="position:fixed">نص</p>')).toBe('<p>نص</p>');
  });

  it('blocks javascript and data urls but keeps http, mailto and relative links', () => {
    expect(sanitizeHtml('<a href="javascript:alert(1)">x</a>')).not.toContain('javascript:');
    expect(sanitizeHtml('<a href="data:text/html;base64,PHN2Zz4=">x</a>')).not.toContain('data:');
    expect(sanitizeHtml('<a href="https://example.org">x</a>')).toContain('href="https://example.org"');
    expect(sanitizeHtml('<a href="mailto:a@b.sd">x</a>')).toContain('href="mailto:a@b.sd"');
    expect(sanitizeHtml('<a href="/news/one">x</a>')).toContain('href="/news/one"');
  });

  it('adds noopener noreferrer to links that open a new tab', () => {
    const out = sanitizeHtml('<a href="https://example.org" target="_blank">x</a>');
    expect(out).toContain('rel="noopener noreferrer"');
  });

  it('removes unknown tags while keeping their text', () => {
    expect(sanitizeHtml('<marquee>نص</marquee>')).toBe('نص');
  });
});

describe('escapeText', () => {
  it('neutralises markup', () => {
    expect(escapeText('<b>"x"</b>')).toBe('&lt;b&gt;&quot;x&quot;&lt;/b&gt;');
  });
});

describe('server bundle dependencies', () => {
  it('does not pull a DOM implementation into the server build', () => {
    const pkg = JSON.parse(readFileSync('package.json', 'utf8')) as { dependencies?: Record<string, string> };
    const dependencies = Object.keys(pkg.dependencies ?? {});
    expect(dependencies).not.toContain('isomorphic-dompurify');
    expect(dependencies).not.toContain('jsdom');
  });
});
