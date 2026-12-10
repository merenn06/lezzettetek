import { supabase } from "@/lib/supabaseClient";
import type { OrderSourceChannel } from "@/lib/attribution/channels";
import { isOrderSourceAttributionAdminReadEnabled } from "@/lib/attribution/feature-flag";
import { isMissingOrderSourceAttributionRelationError } from "@/lib/attribution/postgrest-errors";

export { isMissingOrderSourceAttributionRelationError } from "@/lib/attribution/postgrest-errors";

export const ADMIN_ORDERS_PAGE_SIZE = 50;

const ORDER_COLUMNS = `
  id,
  created_at,
  customer_name,
  phone,
  city,
  district,
  payment_method,
  shipping_payment_type,
  status,
  total_price,
  shipping_fee
`;

function buildOrderSelect(channelFilter: string): string {
  const embed = channelFilter
    ? "order_source_attribution!inner(channel_primary, record_status)"
    : "order_source_attribution(channel_primary, record_status)";
  return `${ORDER_COLUMNS}, ${embed}`;
}

export type AdminOrderListRow = {
  id: string;
  created_at: string;
  customer_name: string;
  phone: string;
  city: string;
  district: string;
  payment_method: string;
  shipping_payment_type?: string | null;
  status: string;
  total_price: number;
  shipping_fee?: number | null;
  order_source_attribution?:
    | {
        channel_primary: string | null;
        record_status: string | null;
      }
    | Array<{
        channel_primary: string | null;
        record_status: string | null;
      }>
    | null;
};

export type AdminOrdersPageResult = {
  orders: AdminOrderListRow[];
  page: number;
  totalCount: number;
  totalPages: number;
};

function normalizeAttributionEmbed(
  row: AdminOrderListRow
): { channel_primary: string | null; record_status: string | null } | null {
  const raw = row.order_source_attribution;
  if (!raw) return null;
  if (Array.isArray(raw)) return raw[0] ?? null;
  return raw;
}

export function getAdminOrderListAttribution(
  row: AdminOrderListRow
): { channel_primary: string | null; record_status: string | null } | null {
  return normalizeAttributionEmbed(row);
}

async function fetchAdminOrdersPageBasic(input: {
  page: number;
}): Promise<AdminOrdersPageResult> {
  const { count, error: countError } = await supabase!
    .from("orders")
    .select("id", { count: "exact", head: true });

  if (countError) {
    throw new Error(`Sipariş sayısı alınamadı: ${countError.message}`);
  }

  const totalCount = count ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / ADMIN_ORDERS_PAGE_SIZE));
  const page = Math.min(Math.max(1, input.page), totalPages);
  const from = (page - 1) * ADMIN_ORDERS_PAGE_SIZE;
  const to = from + ADMIN_ORDERS_PAGE_SIZE - 1;

  const { data, error } = await supabase!
    .from("orders")
    .select(ORDER_COLUMNS)
    .order("created_at", { ascending: false })
    .range(from, to);

  if (error) {
    throw new Error(`Siparişler yüklenirken hata oluştu: ${error.message}`);
  }

  return {
    orders: (data ?? []) as unknown as AdminOrderListRow[],
    page,
    totalCount,
    totalPages,
  };
}

async function fetchAdminOrdersPageWithAttribution(input: {
  page: number;
  channelFilter?: OrderSourceChannel | "";
}): Promise<AdminOrdersPageResult> {
  const channelFilter = input.channelFilter?.trim() ?? "";
  const orderSelect = buildOrderSelect(channelFilter);

  const countResult = channelFilter
    ? await supabase!
        .from("orders")
        .select("id, order_source_attribution!inner(channel_primary)", {
          count: "exact",
          head: true,
        })
        .eq("order_source_attribution.channel_primary", channelFilter)
    : await supabase!.from("orders").select("id", { count: "exact", head: true });

  if (countResult.error && isMissingOrderSourceAttributionRelationError(countResult.error)) {
    return fetchAdminOrdersPageBasic({ page: input.page });
  }
  if (countResult.error) {
    throw new Error(`Sipariş sayısı alınamadı: ${countResult.error.message}`);
  }

  const totalCount = countResult.count ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / ADMIN_ORDERS_PAGE_SIZE));
  const page = Math.min(Math.max(1, input.page), totalPages);
  const from = (page - 1) * ADMIN_ORDERS_PAGE_SIZE;
  const to = from + ADMIN_ORDERS_PAGE_SIZE - 1;

  let dataQuery = supabase!
    .from("orders")
    .select(orderSelect)
    .order("created_at", { ascending: false });
  if (channelFilter) {
    dataQuery = dataQuery.eq("order_source_attribution.channel_primary", channelFilter);
  }

  const { data, error } = await dataQuery.range(from, to);
  if (error && isMissingOrderSourceAttributionRelationError(error)) {
    return fetchAdminOrdersPageBasic({ page: input.page });
  }
  if (error) {
    throw new Error(`Siparişler yüklenirken hata oluştu: ${error.message}`);
  }

  return {
    orders: (data ?? []) as unknown as AdminOrderListRow[],
    page,
    totalCount,
    totalPages,
  };
}

export async function fetchAdminOrdersPage(input: {
  page: number;
  channelFilter?: OrderSourceChannel | "";
}): Promise<AdminOrdersPageResult> {
  if (!supabase) {
    throw new Error("Supabase client başlatılamadı.");
  }

  if (!isOrderSourceAttributionAdminReadEnabled()) {
    return fetchAdminOrdersPageBasic({ page: input.page });
  }

  return fetchAdminOrdersPageWithAttribution(input);
}