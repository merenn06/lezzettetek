/** Sütun GRANT ile uyumlu profil yazma alanları (role, created_at vb. yasak). */

export const PROFILE_SELF_INSERT_KEYS = [
  'id',
  'full_name',
  'email',
  'phone',
] as const;

export type ProfileSelfInsertKey = (typeof PROFILE_SELF_INSERT_KEYS)[number];

export type ProfileSelfInsertPayload = {
  id: string;
  full_name: string;
  email?: string | null;
  phone?: string | null;
};

const FORBIDDEN_PROFILE_WRITE_KEYS = new Set([
  'role',
  'created_at',
  'updated_at',
]);

export function assertProfileSelfInsertPayload(
  payload: Record<string, unknown>
): ProfileSelfInsertPayload {
  for (const key of Object.keys(payload)) {
    if (FORBIDDEN_PROFILE_WRITE_KEYS.has(key)) {
      throw new Error(`profiles_insert_forbidden_field:${key}`);
    }
  }

  const id = payload.id;
  const full_name = payload.full_name;
  if (typeof id !== 'string' || !id.trim()) {
    throw new Error('profiles_insert_invalid:id');
  }
  if (typeof full_name !== 'string' || !full_name.trim()) {
    throw new Error('profiles_insert_invalid:full_name');
  }

  const email =
    payload.email === undefined || payload.email === null
      ? null
      : String(payload.email);
  const phone =
    payload.phone === undefined || payload.phone === null
      ? null
      : String(payload.phone);

  return {
    id: id.trim(),
    full_name: full_name.trim(),
    email,
    phone,
  };
}

export function buildProfileSelfInsertPayload(
  input: ProfileSelfInsertPayload
): ProfileSelfInsertPayload {
  return assertProfileSelfInsertPayload(input);
}