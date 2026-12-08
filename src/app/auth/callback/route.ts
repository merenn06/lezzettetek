import { NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get('code');
  const next = url.searchParams.get('next') ?? '/account';

  if (code) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) {
      const login = new URL('/login', url.origin);
      login.searchParams.set('error', 'auth_callback_failed');
      return NextResponse.redirect(login);
    }
  }

  const destination = next.startsWith('/') ? next : '/account';
  return NextResponse.redirect(new URL(destination, url.origin));
}