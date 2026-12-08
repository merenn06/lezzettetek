import type { SupabaseClient } from '@supabase/supabase-js';

export type IyzicoPaymentBindingFields = {
  conversationId?: string | null;
  basketId?: string | null;
  paymentConversationId?: string | null;
};

export type ValidateIyzicoPaymentBindingInput = {
  orderId: string;
  callbackToken: string;
  storedPaymentToken?: string | null;
  retrieve: IyzicoPaymentBindingFields;
};

export type IyzicoGuardFail = { ok: false; code: string; message: string };
export type IyzicoGuardOk = { ok: true };
export type IyzicoGuardResult = IyzicoGuardOk | IyzicoGuardFail;

function normalizeId(value: string | null | undefined): string {
  return typeof value === 'string' ? value.trim() : '';
}

/**
 * Callback tokenının siparişe ait olduğunu ve iyzico retrieve alanlarının orderId ile örtüştüğünü doğrular.
 * conversationId boşken yalnızca URL orderId + tutara güvenilmez.
 */
export function validateIyzicoPaymentBinding(
  input: ValidateIyzicoPaymentBindingInput
): IyzicoGuardResult {
  const orderId = normalizeId(input.orderId);
  const callbackToken = normalizeId(input.callbackToken);
  if (!orderId || !callbackToken) {
    return {
      ok: false,
      code: 'missing_ids',
      message: 'orderId veya token eksik',
    };
  }

  const stored = normalizeId(input.storedPaymentToken ?? null);
  if (stored && stored !== callbackToken) {
    return {
      ok: false,
      code: 'token_mismatch',
      message: 'Ödeme oturumu bu siparişe ait değil (kayıtlı token uyuşmuyor)',
    };
  }

  const conversationId = normalizeId(input.retrieve.conversationId);
  const paymentConversationId = normalizeId(input.retrieve.paymentConversationId);
  const basketId = normalizeId(input.retrieve.basketId);

  if (conversationId && conversationId !== orderId) {
    return {
      ok: false,
      code: 'conversation_id_mismatch',
      message: 'iyzico conversationId sipariş ile uyuşmuyor',
    };
  }

  if (paymentConversationId && paymentConversationId !== orderId) {
    return {
      ok: false,
      code: 'payment_conversation_mismatch',
      message: 'iyzico paymentConversationId sipariş ile uyuşmuyor',
    };
  }

  if (!conversationId) {
    const basketOk = basketId === orderId;
    const payConvOk = paymentConversationId === orderId;
    const tokenBound = Boolean(stored && stored === callbackToken);
    if (!basketOk && !payConvOk && !tokenBound) {
      return {
        ok: false,
        code: 'missing_order_binding',
        message:
          'conversationId boş; basketId, paymentConversationId veya kayıtlı payment_token ile sipariş eşleşmesi gerekli',
      };
    }
  }

  return { ok: true };
}

export type PaymentDetailBindingInput = {
  orderId: string;
  detail: IyzicoPaymentBindingFields & {
    paymentStatus?: string | null;
    paymentId?: string | null;
    paidPrice?: string | null;
  };
};

/** /payment/detail sonucunun hedef siparişe ait olduğunu doğrular (kurtarma scripti). */
export function validateIyzicoPaymentDetailBinding(
  input: PaymentDetailBindingInput
): IyzicoGuardResult {
  const orderId = normalizeId(input.orderId);
  if (!orderId) {
    return { ok: false, code: 'missing_order', message: 'orderId eksik' };
  }

  const conversationId = normalizeId(input.detail.conversationId);
  const paymentConversationId = normalizeId(input.detail.paymentConversationId);
  const basketId = normalizeId(input.detail.basketId);

  if (conversationId && conversationId !== orderId) {
    return {
      ok: false,
      code: 'conversation_id_mismatch',
      message: 'iyzico conversationId sipariş ile uyuşmuyor',
    };
  }
  if (paymentConversationId && paymentConversationId !== orderId) {
    return {
      ok: false,
      code: 'payment_conversation_mismatch',
      message: 'iyzico paymentConversationId sipariş ile uyuşmuyor',
    };
  }
  if (basketId && basketId !== orderId) {
    return {
      ok: false,
      code: 'basket_id_mismatch',
      message: 'iyzico basketId sipariş ile uyuşmuyor',
    };
  }

  const bound =
    conversationId === orderId ||
    paymentConversationId === orderId ||
    basketId === orderId;

  if (!bound) {
    return {
      ok: false,
      code: 'missing_order_binding',
      message:
        'Ödeme kaydı sipariş kimliği ile eşleşmiyor (conversationId / paymentConversationId / basketId)',
    };
  }

  return { ok: true };
}

export async function findOtherOrderWithIyzicoPaymentId(
  sb: SupabaseClient,
  paymentId: string,
  orderId: string
): Promise<string | null> {
  const pid = paymentId.trim();
  if (!pid) return null;

  const { data } = await sb
    .from('orders')
    .select('id')
    .eq('iyzico_payment_id', pid)
    .neq('id', orderId)
    .limit(1)
    .maybeSingle();

  return data?.id ? String(data.id) : null;
}