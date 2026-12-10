import type { OrderSourceChannel, OrderSourceRecordStatus } from "./channels";

const CHANNEL_LABELS: Record<OrderSourceChannel, string> = {
  google_ads: "Google Ads",
  meta_ads: "Meta Ads",
  organic_google: "Organik Google",
  organic_social: "Organik Sosyal",
  whatsapp: "WhatsApp",
  other_paid: "Diğer Ücretli",
  referral: "Referral",
  direct: "Doğrudan",
  unknown: "Bilinmiyor",
};

export function getOrderSourceChannelLabel(channel: string | null | undefined): string {
  if (!channel) return "Bilinmiyor";
  return CHANNEL_LABELS[channel as OrderSourceChannel] ?? "Bilinmiyor";
}

export function getOrderSourceRecordStatusLabel(
  status: OrderSourceRecordStatus | string | null | undefined
): string {
  switch (status) {
    case "consent_denied":
      return "İzin verilmedi";
    case "persist_failed":
      return "Kayıt başarısız";
    case "no_data":
      return "Veri yok";
    case "feature_disabled":
      return "Özellik kapalı";
    case "saved":
      return "Kayıtlı";
    default:
      return "Bilinmiyor";
  }
}

export const ORDER_SOURCE_FILTER_OPTIONS: { value: OrderSourceChannel | ""; label: string }[] = [
  { value: "", label: "Tüm kaynaklar" },
  ...Object.entries(CHANNEL_LABELS).map(([value, label]) => ({
    value: value as OrderSourceChannel,
    label,
  })),
];