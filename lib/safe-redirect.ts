const INTERNAL_ORIGIN = 'https://tahriraljazira.invalid';

export function safeRedirectPath(value: unknown, fallback = '/dashboard'): string {
  if (typeof value !== 'string') return fallback;
  const candidate = value.trim();
  if (
    !candidate.startsWith('/') ||
    candidate.startsWith('//') ||
    candidate.includes('\\') ||
    /[\u0000-\u001f\u007f]/.test(candidate)
  ) {
    return fallback;
  }

  try {
    const parsed = new URL(candidate, INTERNAL_ORIGIN);
    if (parsed.origin !== INTERNAL_ORIGIN) return fallback;
    const path = `${parsed.pathname}${parsed.search}${parsed.hash}`;
    // Path normalization can turn "/..//host" into "//host"; a protocol-relative
    // Location would send the browser to another site.
    if (path.startsWith('//')) return fallback;
    return path;
  } catch {
    return fallback;
  }
}
