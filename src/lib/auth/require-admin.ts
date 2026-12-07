import { NextResponse } from 'next/server';
import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { evaluateAdminAccess } from '@/lib/auth/admin-access';

export type AuthenticatedAdmin = {
  userId: string;
  email: string | null;
  role: string | null;
};

export async function getAuthenticatedAdmin(): Promise<AuthenticatedAdmin | null> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) return null;

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .maybeSingle();

  const email = user.email ?? null;
  if (!evaluateAdminAccess(profile?.role)) return null;

  const role = profile?.role ? String(profile.role).trim().toLowerCase() : null;
  return { userId: user.id, email, role };
}

/** Server Component / layout — yetkisizse login. */
export async function requireAdminPage(): Promise<AuthenticatedAdmin> {
  const admin = await getAuthenticatedAdmin();
  if (!admin) redirect('/admin/login');
  return admin;
}

export function adminApiForbidden(): NextResponse {
  return NextResponse.json({ success: false, error: 'Yetkisiz' }, { status: 403 });
}

/** Route Handler — yetkisizse 403 Response, aksi halde null. */
export async function requireAdminApi(): Promise<NextResponse | null> {
  const admin = await getAuthenticatedAdmin();
  if (!admin) return adminApiForbidden();
  return null;
}