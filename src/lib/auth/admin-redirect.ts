/** Client-safe admin redirect sanitizer. */
export function sanitizeAdminRedirectPath(path: string | null | undefined): string {
  if (!path || typeof path !== 'string') return '/admin';
  if (!path.startsWith('/admin')) return '/admin';
  if (path.startsWith('/admin/login')) return '/admin';
  return path;
}