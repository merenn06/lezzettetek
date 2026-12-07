/** Mirrors DB trigger logic in `20260414_protect_profiles_role.sql` (unit-testable). */

export const PROFILE_DEFAULT_ROLE = 'user';

const PRIVILEGED_DB_ROLES = new Set(['service_role', 'postgres', 'supabase_admin']);

/** PostgreSQL current_user — trigger ile aynı. */
export function isPrivilegedRoleWriter(input: {
  dbRole?: string | null;
}): boolean {
  const db = (input.dbRole ?? '').trim();
  return PRIVILEGED_DB_ROLES.has(db);
}

/**
 * Returns the role value that should be persisted for authenticated clients.
 */
export function resolveProfileRoleForWrite(input: {
  dbRole?: string | null;
  operation: 'INSERT' | 'UPDATE';
  existingRole: string | null | undefined;
  requestedRole: string | null | undefined;
}): string {
  if (
    isPrivilegedRoleWriter({
      dbRole: input.dbRole,
    })
  ) {
    const requested = (input.requestedRole ?? input.existingRole ?? PROFILE_DEFAULT_ROLE)
      .trim()
      .toLowerCase();
    return requested || PROFILE_DEFAULT_ROLE;
  }

  if (input.operation === 'INSERT') {
    return PROFILE_DEFAULT_ROLE;
  }

  return (input.existingRole ?? PROFILE_DEFAULT_ROLE).trim().toLowerCase();
}