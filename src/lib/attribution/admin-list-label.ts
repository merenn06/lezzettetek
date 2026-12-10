import {
  getOrderSourceChannelLabel,
  getOrderSourceRecordStatusLabel,
} from "./channel-labels";

export function getAdminOrderSourceListLabel(input: {
  channel_primary: string | null | undefined;
  record_status: string | null | undefined;
} | null): string {
  if (!input) return "Bilinmiyor";
  if (input.record_status === "consent_denied") {
    return "İzin verilmedi";
  }
  if (input.record_status === "persist_failed") {
    return "Kayıt başarısız";
  }
  if (input.record_status === "no_data") {
    return "Veri yok";
  }
  if (input.record_status && input.record_status !== "saved") {
    return getOrderSourceRecordStatusLabel(input.record_status);
  }
  return getOrderSourceChannelLabel(input.channel_primary);
}