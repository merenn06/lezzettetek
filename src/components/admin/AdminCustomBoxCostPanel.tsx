'use client';

import { useMemo, useState } from 'react';
import {
  calculateRemainingAmount,
  type CustomBoxCostSettings,
} from '@/lib/custom-box/cost-model';
import { formatTurkishLira } from '@/lib/format/currency';

export type CostSimRow = {
  id: string;
  name: string;
  qty: number;
  unitPrice: number;
  targetNet: number;
};

type Props = {
  costSettings: CustomBoxCostSettings;
  onChange: (next: CustomBoxCostSettings) => void;
  onSave: () => void;
  simulationRows: CostSimRow[];
};

const COST_FIELDS: Array<{
  key: keyof CustomBoxCostSettings;
  label: string;
  group: string;
}> = [
  { key: 'adExpensePercent', label: 'Reklam %', group: 'Genel giderler' },
  { key: 'otherExpensePercent', label: 'Diğer giderler % (iyzico dahil)', group: 'Genel giderler' },
  { key: 'packagingSingle', label: 'Tekli paketleme ₺', group: 'Paketleme' },
  { key: 'packaging3', label: '3\'lü paketleme ₺', group: 'Paketleme' },
  { key: 'packaging6', label: '6\'lı paketleme ₺', group: 'Paketleme' },
  { key: 'packaging12', label: '12\'li paketleme ₺', group: 'Paketleme' },
  { key: 'shippingPrepaidSingle', label: 'Tekli tahsilatsız kargo ₺', group: 'Tahsilatsız kargo' },
  { key: 'shippingPrepaid3', label: '3\'lü tahsilatsız kargo ₺', group: 'Tahsilatsız kargo' },
  { key: 'shippingPrepaid6', label: '6\'lı tahsilatsız kargo ₺', group: 'Tahsilatsız kargo' },
  { key: 'shippingPrepaid12', label: '12\'li tahsilatsız kargo ₺', group: 'Tahsilatsız kargo' },
  { key: 'shippingCodSingle', label: 'Tekli kapıda kargo ₺', group: 'Kapıda ödemeli kargo' },
  { key: 'shippingCod3', label: '3\'lü kapıda kargo ₺', group: 'Kapıda ödemeli kargo' },
  { key: 'shippingCod6', label: '6\'lı kapıda kargo ₺', group: 'Kapıda ödemeli kargo' },
  { key: 'shippingCod12', label: '12\'li kapıda kargo ₺', group: 'Kapıda ödemeli kargo' },
  { key: 'customerShippingFee', label: 'Müşteriden alınan kargo ₺', group: 'Müşteri kargo' },
  { key: 'freeShippingThreshold', label: 'Ücretsiz kargo eşiği ₺', group: 'Müşteri kargo' },
];

export default function AdminCustomBoxCostPanel({
  costSettings,
  onChange,
  onSave,
  simulationRows,
}: Props) {
  const [simCapacity, setSimCapacity] = useState<3 | 6 | 12>(6);

  const sim = useMemo(() => {
    const productTotal = simulationRows.reduce((s, r) => s + r.unitPrice * r.qty, 0);
    const targetNetTotal = simulationRows.reduce((s, r) => s + r.targetNet * r.qty, 0);
    const online = calculateRemainingAmount({
      productTotal,
      capacity: simCapacity,
      paymentKind: 'online',
      settings: costSettings,
      targetNetTotal,
    });
    const cod = calculateRemainingAmount({
      productTotal,
      capacity: simCapacity,
      paymentKind: 'cod',
      settings: costSettings,
      targetNetTotal,
    });
    return { productTotal, targetNetTotal, online, cod };
  }, [simulationRows, simCapacity, costSettings]);

  const groups = [...new Set(COST_FIELDS.map((f) => f.group))];

  return (
    <section className="rounded-xl border border-gray-200 bg-white p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-semibold text-gray-900">Maliyet modeli</h2>
          <p className="text-xs text-gray-600 mt-1">
            Kalan = (ürün toplamı + müşteri kargo) × (1 − reklam% − diğer%) − gerçek kargo − paketleme
          </p>
        </div>
        <button
          type="button"
          onClick={onSave}
          className="rounded-lg bg-green-700 px-3 py-1.5 text-sm font-semibold text-white hover:bg-green-800"
        >
          Maliyet ayarlarını kaydet
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {groups.map((group) => (
          <fieldset key={group} className="rounded-lg border border-gray-100 p-3">
            <legend className="px-1 text-xs font-semibold uppercase tracking-wide text-gray-500">
              {group}
            </legend>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {COST_FIELDS.filter((f) => f.group === group).map((field) => (
                <label key={field.key} className="text-xs text-gray-700">
                  {field.label}
                  <input
                    type="number"
                    step="any"
                    className="mt-0.5 w-full rounded border px-2 py-1 text-sm"
                    value={costSettings[field.key]}
                    onChange={(e) =>
                      onChange({
                        ...costSettings,
                        [field.key]: Number(e.target.value),
                      })
                    }
                  />
                </label>
              ))}
            </div>
          </fieldset>
        ))}
      </div>

      <div className="rounded-lg border border-dashed border-gray-300 bg-gray-50 p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-sm font-medium text-gray-800">Kutu simülasyonu (taslak fiyatlar)</span>
          <label className="text-sm">
            Boyut
            <select
              className="ml-2 rounded border px-2 py-1"
              value={simCapacity}
              onChange={(e) => setSimCapacity(Number(e.target.value) as 3 | 6 | 12)}
            >
              <option value={3}>3</option>
              <option value={6}>6</option>
              <option value={12}>12</option>
            </select>
          </label>
        </div>
        {simulationRows.length === 0 ? (
          <p className="text-sm text-gray-600">Katalogda simülasyon için ürün yok.</p>
        ) : (
          <p className="text-xs text-gray-600">
            Örnek tam kutu: ilk ürün × {simCapacity} adet (
            {simulationRows[0]?.name ?? '—'})
          </p>
        )}
        <p className="text-sm text-gray-800">
          Ürün toplamı: {formatTurkishLira(sim.productTotal)} · Hedef kalan toplam:{' '}
          {formatTurkishLira(sim.targetNetTotal)}
        </p>
        <div className="grid gap-3 sm:grid-cols-2 text-sm">
          <ResultCard title="Online ödeme" result={sim.online} />
          <ResultCard title="Kapıda ödeme" result={sim.cod} />
        </div>
      </div>
    </section>
  );
}

function ResultCard({
  title,
  result,
}: {
  title: string;
  result: ReturnType<typeof calculateRemainingAmount>;
}) {
  return (
    <div
      className={`rounded-lg border p-3 ${
        result.belowTarget ? 'border-amber-400 bg-amber-50' : 'border-gray-200 bg-white'
      }`}
    >
      <p className="font-semibold text-gray-900">{title}</p>
      <p className="mt-1 text-gray-700">Kalan tutar: {formatTurkishLira(result.remainingAmount)}</p>
      <p className="text-gray-600">Hedef: {formatTurkishLira(result.targetNetTotal)}</p>
      {result.belowTarget ? (
        <p className="mt-2 text-xs font-medium text-amber-900">Hedefin altında — fiyatları gözden geçirin.</p>
      ) : (
        <p className="mt-2 text-xs text-green-800">Hedef karşılandı.</p>
      )}
    </div>
  );
}