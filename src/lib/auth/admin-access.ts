export const ADMIN_ALLOWED_ROLES = new Set(['admin', 'staff']);

/** Yalnızca doğrulanmış kullanıcının profiles.role değeri. */
export function evaluateAdminAccess(profileRole: string | null | undefined): boolean {
  const role = profileRole ? String(profileRole).trim().toLowerCase() : '';
  return Boolean(role && ADMIN_ALLOWED_ROLES.has(role));
}

export { sanitizeAdminRedirectPath } from '@/lib/auth/admin-redirect';