import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { evaluateAdminAccess } from '@/lib/auth/admin-access';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export async function POST(request: Request) {
  try {
    const payload = await request.json().catch(() => ({}));
    const refreshToken =
      typeof payload?.refresh_token === 'string' ? payload.refresh_token : '';

    const supabase = await createSupabaseServerClient();

    const {
      data: { user: sessionUser },
    } = await supabase.auth.getUser();

    let authUser = sessionUser || null;

    if (!authUser) {
      const authHeader = request.headers.get('authorization') || '';
      const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;

      if (token && supabaseUrl && supabaseAnonKey) {
        const fallbackClient = createClient(supabaseUrl, supabaseAnonKey);
        const { data } = await fallbackClient.auth.getUser(token);
        authUser = data?.user || null;

        if (authUser && refreshToken) {
          await supabase.auth.setSession({
            access_token: token,
            refresh_token: refreshToken,
          });
        }
      }
    }

    if (!authUser) {
      return NextResponse.json(
        { success: false, error: 'Oturum bulunamadı' },
        { status: 401 }
      );
    }

    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', authUser.id)
      .maybeSingle();

    if (!evaluateAdminAccess(profile?.role)) {
      return NextResponse.json(
        { success: false, error: 'Yetkisiz erişim' },
        { status: 403 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Sunucu hatası';
    console.error('[admin-login] Error:', error);
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}