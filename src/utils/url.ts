const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const SAFE_PROTOCOL_RE = /^(https?:|mailto:)/i;
const UNSAFE_PROTOCOL_RE = /^(javascript:|data:|vbscript:|file:|blob:)/i;

export function sanitizeHref(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (UNSAFE_PROTOCOL_RE.test(trimmed)) return null;

  const candidate = SAFE_PROTOCOL_RE.test(trimmed)
    ? trimmed
    : trimmed.includes('@') && !trimmed.includes('/')
      ? `mailto:${trimmed}`
      : `https://${trimmed}`;

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:' || parsed.protocol === 'mailto:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function formatDisplayUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  return trimmed
    .replace(/^https?:\/\//i, '')
    .replace(/^www\./i, '')
    .replace(/\/+$/, '');
}

export function isValidEmail(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return true;
  return EMAIL_RE.test(trimmed);
}

export function isValidUrlInput(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return true;
  if (UNSAFE_PROTOCOL_RE.test(trimmed)) return false;
  if (/\s/.test(trimmed)) return false;
  const href = sanitizeHref(trimmed);
  if (!href || href.startsWith('mailto:')) return false;
  try {
    const parsed = new URL(href);
    return parsed.hostname.includes('.');
  } catch {
    return false;
  }
}
