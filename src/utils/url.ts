/**
 * Accepts `truncservis.com`, `https://truncservis.com/`, etc. and returns a
 * canonical `https://` URL without a trailing slash.
 */
export function normalizeServerUrl(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return '';

  const withScheme = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;

  return withScheme.replace(/\/+$/, '');
}
