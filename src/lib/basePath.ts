/** Build-time repo sub-path: '' in dev, '/ironlog' when built for GitHub Pages. */
export function basePath(): string {
  const raw = process.env.NEXT_PUBLIC_BASE_PATH ?? '';
  if (!raw) return '';
  return `/${raw.replace(/^\/+|\/+$/g, '')}`;
}
