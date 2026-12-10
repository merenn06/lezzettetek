import Link from "next/link";
import { ORDER_SOURCE_FILTER_OPTIONS } from "@/lib/attribution/channel-labels";
import type { OrderSourceChannel } from "@/lib/attribution/channels";

type Props = {
  currentChannel: OrderSourceChannel | "";
  page: number;
};

export default function OrderSourceFilter({ currentChannel, page }: Props) {
  const basePath = "/admin/siparisler";
  return (
    <form method="get" action={basePath} className="flex flex-wrap items-end gap-3 mb-6">
      <input type="hidden" name="page" value="1" />
      <label className="text-sm text-gray-700">
        Sipariş kaynağı
        <select
          name="channel"
          defaultValue={currentChannel}
          className="mt-1 block min-w-[200px] rounded-lg border border-gray-300 px-3 py-2 text-sm"
        >
          {ORDER_SOURCE_FILTER_OPTIONS.map((opt) => (
            <option key={opt.value || "all"} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </label>
      <button
        type="submit"
        className="px-4 py-2 bg-[#35452E] text-white text-sm rounded-lg hover:opacity-90"
      >
        Filtrele
      </button>
      {currentChannel ? (
        <Link href={basePath} className="text-sm text-blue-600 hover:underline py-2">
          Filtreyi temizle
        </Link>
      ) : null}
      {page > 1 && !currentChannel ? (
        <input type="hidden" name="page" value={String(page)} />
      ) : null}
    </form>
  );
}