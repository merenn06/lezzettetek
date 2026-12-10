import {
  getOrderSourceChannelLabel,
  getOrderSourceRecordStatusLabel,
} from "@/lib/attribution/channel-labels";
import type { OrderSourceAttributionAdminRow } from "@/lib/attribution/order-source-attribution-db";

type Props = {
  row: OrderSourceAttributionAdminRow | null;
};

function fmt(value: unknown): string {
  if (value == null || value === "") return "—";
  return String(value);
}

function TouchBlock(props: {
  title: string;
  prefix: "ft" | "lnd";
  row: OrderSourceAttributionAdminRow;
}) {
  const p = props.prefix;
  const channel = props.row[`${p}_channel`];
  return (
    <div className="rounded-lg border border-gray-200 p-4 space-y-2">
      <h4 className="font-semibold text-gray-900">{props.title}</h4>
      <p className="text-sm text-gray-700">
        Kanal: <span className="font-medium">{getOrderSourceChannelLabel(String(channel ?? ""))}</span>
      </p>
      <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1 text-sm text-gray-600">
        <div>
          <dt className="text-gray-500">Kampanya adı</dt>
          <dd>{fmt(props.row[`${p}_campaign_name`] ?? props.row[`${p}_utm_campaign`])}</dd>
        </div>
        <div>
          <dt className="text-gray-500">Kampanya ID</dt>
          <dd>{fmt(props.row[`${p}_campaign_id`] ?? props.row[`${p}_utm_id`])}</dd>
        </div>
        <div>
          <dt className="text-gray-500">Reklam seti adı</dt>
          <dd>{fmt(props.row[`${p}_adset_name`])}</dd>
        </div>
        <div>
          <dt className="text-gray-500">Reklam seti ID</dt>
          <dd>{fmt(props.row[`${p}_adset_id`])}</dd>
        </div>
        <div>
          <dt className="text-gray-500">Reklam adı</dt>
          <dd>{fmt(props.row[`${p}_ad_name`] ?? props.row[`${p}_utm_content`])}</dd>
        </div>
        <div>
          <dt className="text-gray-500">Reklam ID</dt>
          <dd>{fmt(props.row[`${p}_ad_id`])}</dd>
        </div>
        <div>
          <dt className="text-gray-500">UTM source / medium</dt>
          <dd>
            {fmt(props.row[`${p}_utm_source`])} / {fmt(props.row[`${p}_utm_medium`])}
          </dd>
        </div>
        <div>
          <dt className="text-gray-500">Gözlem zamanı</dt>
          <dd>{fmt(props.row[`${p}_observed_at`])}</dd>
        </div>
      </dl>
    </div>
  );
}

export default function OrderSourceAttributionCard({ row }: Props) {
  if (!row) {
    return (
      <section className="bg-white rounded-xl shadow-md p-6 mt-6">
        <h3 className="text-xl font-bold text-gray-900 mb-2">Sipariş Kaynağı</h3>
        <p className="text-gray-600">Bilinmiyor — bu sipariş için kaynak kaydı yok.</p>
      </section>
    );
  }

  const listLabel = getOrderSourceChannelLabel(String(row.channel_primary ?? ""));
  const statusLabel = getOrderSourceRecordStatusLabel(String(row.record_status ?? ""));

  return (
    <section className="bg-white rounded-xl shadow-md p-6 mt-6">
      <h3 className="text-xl font-bold text-gray-900 mb-4">Sipariş Kaynağı</h3>
      <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm mb-6">
        <div>
          <dt className="text-gray-500">Kaynak platform (sipariş)</dt>
          <dd className="font-semibold text-gray-900">{listLabel}</dd>
        </div>
        <div>
          <dt className="text-gray-500">Kayıt durumu</dt>
          <dd className="font-medium text-gray-800">{statusLabel}</dd>
        </div>
        <div>
          <dt className="text-gray-500">Pazarlama izni</dt>
          <dd>{row.consent_granted === true ? "Verildi" : "Verilmedi"}</dd>
        </div>
        <div>
          <dt className="text-gray-500">Attribution kayıt zamanı</dt>
          <dd>{fmt(row.captured_at)}</dd>
        </div>
      </dl>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <TouchBlock title="İlk ziyaret" prefix="ft" row={row} />
        <TouchBlock title="Son doğrudan olmayan ziyaret" prefix="lnd" row={row} />
      </div>
    </section>
  );
}