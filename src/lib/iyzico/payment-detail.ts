import { getIyzipayClient } from './client';

export type IyzicoPaymentDetailResult = {
  status: string;
  paymentStatus?: string;
  paymentId?: string;
  paidPrice?: string;
  price?: string;
  basketId?: string;
  paymentConversationId?: string;
  conversationId?: string;
  errorMessage?: string;
  errorCode?: string;
};

/**
 * iyzico /payment/detail — checkout token olmadan ödeme doğrulama (tekrar tahsilat yok).
 */
export function retrieveIyzicoPaymentDetail(
  paymentId: string,
  options?: { conversationId?: string; paymentConversationId?: string }
): Promise<IyzicoPaymentDetailResult> {
  const id = paymentId.trim();
  if (!id) {
    return Promise.reject(new Error('paymentId zorunlu'));
  }

  return new Promise<IyzicoPaymentDetailResult>((resolve, reject) => {
    try {
      const iyzipay = getIyzipayClient();
      const paymentAuth = iyzipay.paymentAuth;
      if (!paymentAuth || typeof paymentAuth.retrieve !== 'function') {
        reject(new Error('iyzipay.paymentAuth.retrieve kullanılamıyor'));
        return;
      }

      const request: Record<string, string> = {
        locale: 'tr',
        conversationId: options?.conversationId?.trim() || id,
        paymentId: id,
      };
      const paymentConversationId = options?.paymentConversationId?.trim();
      if (paymentConversationId) {
        request.paymentConversationId = paymentConversationId;
      }

      paymentAuth.retrieve(request, (err: unknown, body: IyzicoPaymentDetailResult) => {
        if (err) {
          reject(err);
          return;
        }
        if (!body) {
          reject(new Error('iyzico payment detail yanıtı boş'));
          return;
        }
        resolve(body);
      });
    } catch (error) {
      reject(error);
    }
  });
}