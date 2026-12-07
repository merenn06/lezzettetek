type FulfillmentBoxLine = {
  display_name: string;
  gramaj: string | null;
  quantity: number;
};

type FulfillmentBox = {
  id: string;
  label: string;
  lines: FulfillmentBoxLine[];
};

type FulfillmentRetailLine = {
  product_name: string;
  quantity: number;
};

type AdminOrderFulfillmentListProps = {
  customBoxes: FulfillmentBox[];
  retailLines: FulfillmentRetailLine[];
};

function aggregateFulfillment(
  customBoxes: FulfillmentBox[],
  retailLines: FulfillmentRetailLine[]
): Array<{ label: string; quantity: number }> {
  const totals = new Map<string, number>();

  for (const box of customBoxes) {
    for (const line of box.lines) {
      const key = line.gramaj
        ? `${line.display_name} (${line.gramaj})`
        : line.display_name;
      totals.set(key, (totals.get(key) || 0) + line.quantity);
    }
  }

  for (const line of retailLines) {
    const key = line.product_name.trim();
    totals.set(key, (totals.get(key) || 0) + line.quantity);
  }

  return [...totals.entries()]
    .map(([label, quantity]) => ({ label, quantity }))
    .sort((a, b) => a.label.localeCompare(b.label, 'tr'));
}

export default function AdminOrderFulfillmentList({
  customBoxes,
  retailLines,
}: AdminOrderFulfillmentListProps) {
  const aggregated = aggregateFulfillment(customBoxes, retailLines);
  if (aggregated.length === 0) return null;

  return (
    <div className="mb-8 rounded-lg border border-emerald-200 bg-emerald-50/60 p-4">
      <h2 className="text-lg font-bold text-gray-900">Hazırlama listesi (ürün bazlı toplam)</h2>
      <p className="mt-1 text-sm text-gray-600">
        Paketleme sırasında tüm kutular ve tekil ürünler birleştirilmiştir.
      </p>
      <ul className="mt-3 space-y-1 text-sm text-gray-900">
        {aggregated.map((row) => (
          <li
            key={row.label}
            className="flex justify-between gap-4 border-b border-emerald-100/80 py-1.5"
          >
            <span>{row.label}</span>
            <span className="font-semibold tabular-nums">{row.quantity} adet</span>
          </li>
        ))}
      </ul>
    </div>
  );
}