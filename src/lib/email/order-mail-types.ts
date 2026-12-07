import type { OrderFinancialSummary } from '@/lib/orders/order-financial-summary';

export type OrderEmailLineItem = {
  /** Satır başlığı (ürün adı veya kutu başlığı) */
  title: string;
  quantity: number;
  unitPrice: number;
  /** Özel kutu içeriği veya ek açıklama satırları */
  detailLines?: string[];
};

export type OrderEmailContext = {
  orderId: string;
  createdAt: string;
  customerName: string;
  customerEmail: string;
  phone: string;
  addressBlock: string;
  paymentMethodLabel: string;
  financialSummary: OrderFinancialSummary;
  lineItems: OrderEmailLineItem[];
  whatsAppUrl: string;
  siteUrl: string;
  showHavaleBankBlock: boolean;
};