'use server';

import type { User } from '@supabase/supabase-js';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { isSyntheticPhoneAuthEmail, phoneToEmail } from '@/lib/auth/phoneEmail';
import { normalizePhoneTR } from '@/lib/phone/normalizePhoneTR';
import { revalidatePath } from 'next/cache';
import { buildProfileSelfInsertPayload } from '@/lib/auth/profile-write-payload';
import {
  PASSWORD_RESET_GENERIC_MESSAGE,
  SIGNUP_GENERIC_SUCCESS_MESSAGE,
} from '@/lib/auth/signup-messages';

function getAuthSiteOrigin(): string {
  const site = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/$/, '');
  return site || 'http://localhost:3000';
}

function signUpLooksLikeExistingAccount(user: User): boolean {
  const identities = user.identities ?? [];
  return identities.length === 0;
}

function shouldClearSessionUntilEmailVerified(user: User): boolean {
  const email = user.email ?? '';
  if (isSyntheticPhoneAuthEmail(email)) return false;
  return !user.email_confirmed_at;
}

function mapSignUpErrorToPublicResponse(errorMessage: string): {
  success: true;
  needsEmailConfirmation: true;
  message: string;
} | { success: false; error: string } {
  if (/already registered|already exists|user_already_exists/i.test(errorMessage)) {
    return {
      success: true as const,
      needsEmailConfirmation: true as const,
      message: SIGNUP_GENERIC_SUCCESS_MESSAGE,
    };
  }
  return {
    success: false as const,
    error: 'Kayıt tamamlanamadı. Lütfen bilgilerinizi kontrol edip tekrar deneyin.',
  };
}

export async function signInWithPassword(email: string, password: string) {
  const supabase = await createSupabaseServerClient();

  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    let message = error.message;
    if (/email.*confirm/i.test(message)) {
      message = 'E-posta adresiniz henüz doğrulanmamış. Lütfen e-posta kutunuzu kontrol edin.';
    } else if (/invalid login credentials/i.test(message)) {
      message = 'Şifre yanlış.';
    }

    return {
      success: false,
      error: message,
    };
  }

  if (!data.session) {
    return {
      success: false as const,
      error: 'Giriş yapılamadı. Lütfen tekrar deneyin.',
    };
  }

  revalidatePath('/', 'layout');
  return {
    success: true,
    session: data.session,
  };
}

export async function signInWithPhonePassword(phone: string, password: string) {
  try {
    const normalizedPhone = normalizePhoneTR(phone);
    const email = phoneToEmail(normalizedPhone);
    return signInWithPassword(email, password);
  } catch {
    return {
      success: false,
      error: 'Geçersiz telefon numarası',
    };
  }
}

export async function signUpWithPassword(email: string, password: string, fullName: string) {
  const supabase = await createSupabaseServerClient();

  const { data, error } = await supabase.auth.signUp({
    email: email.trim(),
    password,
    options: {
      emailRedirectTo: `${getAuthSiteOrigin()}/auth/callback?next=/account`,
    },
  });

  if (error) {
    const mapped = mapSignUpErrorToPublicResponse(error.message);
    if (mapped.success) return mapped;
    return mapped;
  }

  if (!data.user || signUpLooksLikeExistingAccount(data.user)) {
    return {
      success: true as const,
      needsEmailConfirmation: true as const,
      message: SIGNUP_GENERIC_SUCCESS_MESSAGE,
    };
  }

  const profileRow = buildProfileSelfInsertPayload({
    id: data.user.id,
    full_name: fullName,
    email: email.trim(),
    phone: null,
  });
  const { error: profileError } = await supabase.from('profiles').insert(profileRow);

  if (profileError) {
    console.error('[signUp] Profile insert error:', profileError);
  }

  if (data.session && shouldClearSessionUntilEmailVerified(data.user)) {
    await supabase.auth.signOut();
  }

  revalidatePath('/', 'layout');

  if (shouldClearSessionUntilEmailVerified(data.user)) {
    return {
      success: true as const,
      needsEmailConfirmation: true as const,
      message: SIGNUP_GENERIC_SUCCESS_MESSAGE,
    };
  }

  return {
    success: true as const,
    session: data.session,
    user: data.user,
  };
}

export async function signUpWithPhonePassword(phone: string, password: string, fullName: string) {
  const supabase = await createSupabaseServerClient();
  let normalizedPhone: string;
  let email: string;

  try {
    normalizedPhone = normalizePhoneTR(phone);
    email = phoneToEmail(normalizedPhone);
  } catch {
    return {
      success: false,
      error: 'Geçersiz telefon numarası',
    };
  }

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
  });

  if (error) {
    return {
      success: false,
      error: 'Kayıt tamamlanamadı. Lütfen telefon numaranızı kontrol edip tekrar deneyin.',
    };
  }

  if (!data.user) {
    return {
      success: false,
      error: 'Kayıt tamamlanamadı. Lütfen tekrar deneyin.',
    };
  }

  const profileRow = buildProfileSelfInsertPayload({
    id: data.user.id,
    full_name: fullName,
    phone: normalizedPhone,
    email: null,
  });
  const { error: profileError } = await supabase.from('profiles').insert(profileRow);

  if (profileError) {
    console.error('[phone-signUp] Profile insert error:', profileError);
  }

  revalidatePath('/', 'layout');
  return {
    success: true as const,
    session: data.session,
    user: data.user,
  };
}

export async function requestPasswordReset(email: string) {
  const supabase = await createSupabaseServerClient();
  const redirectTo = `${getAuthSiteOrigin()}/auth/callback?next=${encodeURIComponent('/auth/update-password')}`;

  await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo });

  return {
    success: true,
    message: PASSWORD_RESET_GENERIC_MESSAGE,
  };
}

export async function updateUserPassword(newPassword: string) {
  if (newPassword.length < 6) {
    return { success: false, error: 'Şifre en az 6 karakter olmalıdır.' };
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: 'Oturum bulunamadı. Lütfen e-postanızdaki bağlantıyı tekrar açın.' };
  }

  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) {
    return { success: false, error: 'Şifre güncellenemedi. Lütfen tekrar deneyin.' };
  }

  revalidatePath('/', 'layout');
  return { success: true };
}

export async function signOut() {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
  revalidatePath('/', 'layout');
  // Redirect yapmıyoruz, sayfa aynı kalsın
  return { success: true };
}

export async function getUser() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
}
