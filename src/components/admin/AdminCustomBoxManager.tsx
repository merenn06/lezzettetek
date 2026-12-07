'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ChevronDown, ChevronUp, Plus } from 'lucide-react';
import AdminCustomBoxCostPanel from '@/components/admin/AdminCustomBoxCostPanel';
import {
  DEFAULT_CUSTOM_BOX_COST_SETTINGS,
  type CustomBoxCostSettings,
} from '@/lib/custom-box/cost-model';
import { calculateRealDiscountPercent } from '@/lib/custom-box/size-pricing';

type CatalogRow = {
  id: string;
  source_product_id: string | null;
  is_enabled: boolean;
  sort_order: number;
  unit_jar_price: number | null;
  price_3: number | null;
  price_6: number | null;
  price_12: number | null;
  target_net_amount: number | null;
  allowed_capacities: number[];
  product_role?: string;
  source?: {
    name: string;
    image_url?: string;
    stock?: number;
  } | null;
  retailPrice: number | null;
};

type PriceDraft = {
  price_3: string;
  price_6: string;
  price_12: string;
  target_net_amount: string;
  unit_jar_price: string;
};

type BulkCandidate = { id: string; name: string; price: number; stock: number };

export default function AdminCustomBoxManager() {
  const [loading, setLoading] = useState(true);
  const [isEnabled, setIsEnabled] = useState(false);
  const [sizes, setSizes] = useState<
    Array<{ id: string; label: string; discountPercent: number; isEnabled: boolean }>
  >([]);
  const [jarCatalog, setJarCatalog] = useState<CatalogRow[]>([]);
  const [freshCatalog, setFreshCatalog] = useState<CatalogRow[]>([]);
  const [bulkJarCandidates, setBulkJarCandidates] = useState<BulkCandidate[]>([]);
  const [bulkFreshCandidates, setBulkFreshCandidates] = useState<BulkCandidate[]>([]);
  const [selectedBulkJar, setSelectedBulkJar] = useState<Set<string>>(new Set());
  const [selectedBulkFresh, setSelectedBulkFresh] = useState<Set<string>>(new Set());
  const [draftPrices, setDraftPrices] = useState<Record<string, PriceDraft>>({});
  const [costSettings, setCostSettings] = useState<CustomBoxCostSettings>(
    DEFAULT_CUSTOM_BOX_COST_SETTINGS
  );
  const [message, setMessage] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/custom-box', { cache: 'no-store', credentials: 'include' });
      const data = await res.json();
      if (!data.success) {
        setMessage(data.error ?? 'Yükleme hatası');
        return;
      }
      setIsEnabled(data.settings?.isEnabled === true);
      setSizes(
        (data.settings?.sizes ?? []).map((s: Record<string, unknown>) => ({
          id: String(s.id),
          label: String(s.label),
          discountPercent: Number(s.discountPercent),
          isEnabled: s.isEnabled !== false,
        }))
      );

      const mapRow = (p: Record<string, unknown>): CatalogRow => ({
        id: String(p.id),
        source_product_id: p.source_product_id ? String(p.source_product_id) : null,
        is_enabled: p.is_enabled === true,
        sort_order: Number(p.sort_order ?? 0),
        unit_jar_price:
          p.unit_jar_price === null || p.unit_jar_price === undefined
            ? null
            : Number(p.unit_jar_price),
        price_3: p.price_3 != null ? Number(p.price_3) : null,
        price_6: p.price_6 != null ? Number(p.price_6) : null,
        price_12: p.price_12 != null ? Number(p.price_12) : null,
        target_net_amount:
          p.target_net_amount != null ? Number(p.target_net_amount) : null,
        allowed_capacities: (p.allowed_capacities as number[]) ?? [3, 6, 12],
        product_role: p.product_role ? String(p.product_role) : 'jar',
        source: p.source as CatalogRow['source'],
        retailPrice: p.retailPrice != null ? Number(p.retailPrice) : null,
      });

      const jars = (data.jarCatalog ?? []).map(mapRow);
      const fresh = (data.freshCatalog ?? []).map(mapRow);
      setJarCatalog(jars);
      setFreshCatalog(fresh);
      setBulkJarCandidates(data.bulkJarCandidates ?? []);
      setBulkFreshCandidates(data.bulkFreshCandidates ?? []);

      if (data.costSettings) {
        setCostSettings({ ...DEFAULT_CUSTOM_BOX_COST_SETTINGS, ...data.costSettings });
      }

      const prices: Record<string, PriceDraft> = {};
      for (const row of [...jars, ...fresh]) {
        prices[row.id] = {
          price_3: row.price_3 != null ? String(row.price_3) : '',
          price_6: row.price_6 != null ? String(row.price_6) : '',
          price_12: row.price_12 != null ? String(row.price_12) : '',
          target_net_amount:
            row.target_net_amount != null ? String(row.target_net_amount) : '',
          unit_jar_price: row.unit_jar_price != null ? String(row.unit_jar_price) : '',
        };
      }
      setDraftPrices(prices);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const saveSettings = async () => {
    setMessage(null);
    const res = await fetch('/api/admin/custom-box', {
      method: 'PUT',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        isEnabled,
        sizes: sizes.map((s) => ({
          id: s.id,
          discountPercent: s.discountPercent,
          isEnabled: s.isEnabled,
        })),
      }),
    });
    const data = await res.json();
    setMessage(data.success ? 'Ayarlar kaydedildi.' : data.error ?? 'Hata');
    void load();
  };

  const bulkAdd = async (role: 'jar' | 'fresh_addon', ids: string[]) => {
    if (ids.length === 0) return;
    setMessage(null);
    const res = await fetch('/api/admin/custom-box', {
      method: 'PUT',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        bulkAdd: { sourceProductIds: ids, productRole: role },
      }),
    });
    const data = await res.json();
    setMessage(data.success ? `${ids.length} ürün kataloğa eklendi (pasif).` : data.error ?? 'Hata');
    setSelectedBulkJar(new Set());
    setSelectedBulkFresh(new Set());
    void load();
  };

  const saveCostSettings = async () => {
    setMessage(null);
    const res = await fetch('/api/admin/custom-box', {
      method: 'PUT',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ costSettings }),
    });
    const data = await res.json();
    setMessage(data.success ? 'Maliyet ayarları kaydedildi.' : data.error ?? 'Hata');
    void load();
  };

  const parseDraftNum = (raw: string | undefined) => {
    const t = raw?.trim();
    if (!t) return null;
    const n = Number(t.replace(',', '.'));
    return Number.isFinite(n) ? n : null;
  };

  const saveBulkPrices = async (rows: CatalogRow[], isFresh: boolean) => {
    setMessage(null);
    const payload = rows.map((r) => {
      const d = draftPrices[r.id];
      if (isFresh) {
        return {
          id: r.id,
          unit_jar_price: parseDraftNum(d?.unit_jar_price),
          target_net_amount: parseDraftNum(d?.target_net_amount),
        };
      }
      return {
        id: r.id,
        price_3: parseDraftNum(d?.price_3),
        price_6: parseDraftNum(d?.price_6),
        price_12: parseDraftNum(d?.price_12),
        target_net_amount: parseDraftNum(d?.target_net_amount),
      };
    });
    const res = await fetch('/api/admin/custom-box', {
      method: 'PUT',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ bulkPrices: payload }),
    });
    const data = await res.json();
    setMessage(data.success ? 'Kutu fiyatları güncellendi.' : data.error ?? 'Hata');
    void load();
  };

  const toggleRow = async (id: string, next: boolean) => {
    setMessage(null);
    const res = await fetch('/api/admin/custom-box', {
      method: 'PUT',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ toggleEnabled: { id, is_enabled: next } }),
    });
    const data = await res.json();
    setMessage(data.success ? (next ? 'Ürün aktif.' : 'Ürün pasif.') : data.error ?? 'Hata');
    void load();
  };

  const moveProduct = async (list: CatalogRow[], id: string, dir: -1 | 1, setter: (v: CatalogRow[]) => void) => {
    const idx = list.findIndex((p) => p.id === id);
    if (idx < 0) return;
    const swapIdx = idx + dir;
    if (swapIdx < 0 || swapIdx >= list.length) return;
    const reordered = [...list];
    [reordered[idx], reordered[swapIdx]] = [reordered[swapIdx], reordered[idx]];
    setter(reordered);
    await fetch('/api/admin/custom-box', {
      method: 'PUT',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        reorder: reordered.map((p, i) => ({ id: p.id, sort_order: i })),
      }),
    });
    void load();
  };

  const deleteRow = async (id: string) => {
    if (!confirm('Katalog satırını silmek istiyor musunuz?')) return;
    await fetch('/api/admin/custom-box', {
      method: 'PUT',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ deleteProductId: id }),
    });
    void load();
  };

  const addAllFresh = useMemo(
    () => bulkFreshCandidates.map((c) => c.id),
    [bulkFreshCandidates]
  );

  const emptyDraft = (): PriceDraft => ({
    price_3: '',
    price_6: '',
    price_12: '',
    target_net_amount: '',
    unit_jar_price: '',
  });

  const costSimulationRows = useMemo(() => {
    const first = jarCatalog[0];
    if (!first) return [];
    const d = draftPrices[first.id];
    const unit =
      parseDraftNum(d?.price_6) ??
      parseDraftNum(d?.price_3) ??
      parseDraftNum(d?.price_12) ??
      first.price_6 ??
      0;
  const target = parseDraftNum(d?.target_net_amount) ?? first.target_net_amount ?? 0;
    return [
      {
        id: first.id,
        name: first.source?.name ?? 'Ürün',
        qty: 6,
        unitPrice: unit,
        targetNet: target,
      },
    ];
  }, [jarCatalog, draftPrices]);

  const renderPriceInput = (id: string, field: keyof PriceDraft, width = 'w-20') => (
    <input
      type="text"
      inputMode="decimal"
      placeholder="—"
      className={`${width} rounded border px-1.5 py-1 text-xs`}
      value={draftPrices[id]?.[field] ?? ''}
      onChange={(e) =>
        setDraftPrices((prev) => ({
          ...prev,
          [id]: { ...(prev[id] ?? emptyDraft()), [field]: e.target.value },
        }))
      }
    />
  );

  const renderCatalogTable = (
    title: string,
    rows: CatalogRow[],
    setRows: (v: CatalogRow[]) => void,
    emptyHint: string,
    isFresh = false
  ) => (
    <section className="rounded-xl border border-gray-200 bg-white p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-semibold text-gray-900">{title}</h2>
        <button
          type="button"
          onClick={() => void saveBulkPrices(rows, isFresh)}
          className="rounded-lg border border-green-700 px-3 py-1.5 text-sm font-semibold text-green-800 hover:bg-green-50"
        >
          Kutu fiyatlarını kaydet
        </button>
      </div>

      {rows.length === 0 ? (
        <p className="text-sm text-gray-600">{emptyHint}</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1100px] text-left text-sm">
            <thead>
              <tr className="border-b text-xs uppercase tracking-wide text-gray-500">
                <th className="py-2 pr-2">Ürün</th>
                <th className="py-2 px-1">Perakende</th>
                {!isFresh ? (
                  <>
                    <th className="py-2 px-1">Hedef kalan</th>
                    <th className="py-2 px-1">3&apos;lü ₺</th>
                    <th className="py-2 px-1">İnd.%</th>
                    <th className="py-2 px-1">6&apos;lı ₺</th>
                    <th className="py-2 px-1">İnd.%</th>
                    <th className="py-2 px-1">12&apos;li ₺</th>
                    <th className="py-2 px-1">İnd.%</th>
                  </>
                ) : (
                  <th className="py-2 px-1">Ek ürün ₺</th>
                )}
                <th className="py-2 px-1">Stok</th>
                <th className="py-2 px-1">Aktif</th>
                <th className="py-2 pl-1">Sıra</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((p, idx) => {
                const name = p.source?.name ?? p.source_product_id ?? '—';
                const img = p.source?.image_url;
                return (
                  <tr key={p.id} className="border-b border-gray-100 align-middle">
                    <td className="py-2 pr-2">
                      <div className="flex items-center gap-2">
                        <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded bg-gray-100">
                          {img ? (
                            <Image src={img} alt="" fill sizes="36px" className="object-contain" />
                          ) : null}
                        </div>
                        <span className="font-medium text-gray-900">{name}</span>
                      </div>
                    </td>
                    <td className="py-2 px-2 text-gray-600">
                      {p.retailPrice != null
                        ? p.retailPrice.toLocaleString('tr-TR', { minimumFractionDigits: 2 })
                        : '—'}
                    </td>
                    {!isFresh ? (
                      <>
                        <td className="py-2 px-1">{renderPriceInput(p.id, 'target_net_amount')}</td>
                        <td className="py-2 px-1">{renderPriceInput(p.id, 'price_3')}</td>
                        <td className="py-2 px-1 text-xs text-gray-500">
                          %
                          {calculateRealDiscountPercent(
                            p.retailPrice,
                            parseDraftNum(draftPrices[p.id]?.price_3) ?? p.price_3
                          )}
                        </td>
                        <td className="py-2 px-1">{renderPriceInput(p.id, 'price_6')}</td>
                        <td className="py-2 px-1 text-xs text-gray-500">
                          %
                          {calculateRealDiscountPercent(
                            p.retailPrice,
                            parseDraftNum(draftPrices[p.id]?.price_6) ?? p.price_6
                          )}
                        </td>
                        <td className="py-2 px-1">{renderPriceInput(p.id, 'price_12')}</td>
                        <td className="py-2 px-1 text-xs text-gray-500">
                          %
                          {calculateRealDiscountPercent(
                            p.retailPrice,
                            parseDraftNum(draftPrices[p.id]?.price_12) ?? p.price_12
                          )}
                        </td>
                      </>
                    ) : (
                      <td className="py-2 px-1">
                        {renderPriceInput(p.id, 'unit_jar_price', 'w-24')}
                      </td>
                    )}
                    <td className="py-2 px-1">{p.source?.stock ?? '—'}</td>
                    <td className="py-2 px-2">
                      <input
                        type="checkbox"
                        checked={p.is_enabled}
                        onChange={(e) => void toggleRow(p.id, e.target.checked)}
                        title={
                          p.unit_jar_price == null
                            ? 'Önce kutu fiyatı girin'
                            : undefined
                        }
                      />
                    </td>
                    <td className="py-2 pl-2">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          aria-label="Yukarı"
                          disabled={idx === 0}
                          onClick={() => void moveProduct(rows, p.id, -1, setRows)}
                        >
                          <ChevronUp className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          aria-label="Aşağı"
                          disabled={idx === rows.length - 1}
                          onClick={() => void moveProduct(rows, p.id, 1, setRows)}
                        >
                          <ChevronDown className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          className="ml-2 text-red-600"
                          onClick={() => void deleteRow(p.id)}
                        >
                          Sil
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );

  if (loading) return <p className="text-gray-600">Yükleniyor…</p>;

  return (
    <div className="max-w-6xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-gray-600">
          Vitrin yalnızca <strong>custom_box_products</strong> kayıtlarını kullanır.{' '}
          <code className="text-xs">products.price</code> salt okunur referanstır.
        </p>
        <Link href="/kendi-kutunu-olustur" className="text-sm font-medium text-green-800 underline">
          Vitrin önizlemesi
        </Link>
      </div>

      <section className="rounded-xl border border-gray-200 bg-white p-5 space-y-4">
        <label className="flex items-center gap-2 text-sm font-medium">
          <input type="checkbox" checked={isEnabled} onChange={(e) => setIsEnabled(e.target.checked)} />
          Kutu sistemini aktif et (migration uygulandıktan sonra)
        </label>
        <div className="space-y-3">
          {sizes.map((size, idx) => (
            <div key={size.id} className="flex flex-wrap items-center gap-3 rounded-lg border p-3">
              <span className="font-medium text-gray-800">{size.label}</span>
              <label className="flex items-center gap-1 text-sm">
                <input
                  type="checkbox"
                  checked={size.isEnabled}
                  onChange={(e) => {
                    const next = [...sizes];
                    next[idx] = { ...size, isEnabled: e.target.checked };
                    setSizes(next);
                  }}
                />
                Aktif
              </label>
              <span
                className="text-sm text-gray-500"
                title="Müşteri fiyatına uygulanmaz; yalnızca tier birim fiyatları geçerlidir."
              >
                Genel indirim % (salt okunur): {size.discountPercent}
              </span>
            </div>
          ))}
        </div>
        <button
          type="button"
          onClick={() => void saveSettings()}
          className="rounded-lg bg-green-700 px-4 py-2 text-sm font-semibold text-white hover:bg-green-800"
        >
          Ayarları Kaydet
        </button>
      </section>

      <section className="rounded-xl border border-dashed border-gray-300 bg-gray-50 p-5 space-y-3">
        <h2 className="font-semibold text-gray-900">Kavanoz kataloğuna toplu ekle</h2>
        <p className="text-sm text-gray-600">
          Tekli perakende ürünler (kampanya / çoklu paket hariç). Eklenen satırlar pasif ve fiyatsız
          başlar.
        </p>
        {bulkJarCandidates.length === 0 ? (
          <p className="text-sm text-gray-500">Eklenecek uygun ürün kalmadı.</p>
        ) : (
          <>
            <ul className="max-h-48 overflow-y-auto rounded border bg-white p-2 text-sm space-y-1">
              {bulkJarCandidates.map((c) => (
                <li key={c.id}>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={selectedBulkJar.has(c.id)}
                      onChange={(e) => {
                        const next = new Set(selectedBulkJar);
                        if (e.target.checked) next.add(c.id);
                        else next.delete(c.id);
                        setSelectedBulkJar(next);
                      }}
                    />
                    <span>
                      {c.name} — perakende {c.price.toLocaleString('tr-TR')} ₺
                    </span>
                  </label>
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={() => void bulkAdd('jar', [...selectedBulkJar])}
              className="inline-flex items-center gap-1 rounded-lg bg-green-700 px-4 py-2 text-sm font-semibold text-white"
            >
              <Plus className="h-4 w-4" /> Seçilenleri ekle
            </button>
          </>
        )}
      </section>

      <AdminCustomBoxCostPanel
        costSettings={costSettings}
        onChange={setCostSettings}
        onSave={() => void saveCostSettings()}
        simulationRows={costSimulationRows}
      />

      {renderCatalogTable(
        'Kavanoz Lezzetleri (katalog)',
        jarCatalog,
        setJarCatalog,
        'Henüz katalog satırı yok. Toplu ekleyin veya migration sonrası yönetin.',
        false
      )}

      <section className="rounded-xl border border-dashed border-amber-200 bg-amber-50/50 p-5 space-y-3">
        <h2 className="font-semibold text-gray-900">Taze enginar paketleri</h2>
        <p className="text-sm text-gray-600">
          Kutu kapasitesine dahil değil. İleride ayrı sepet satırı olacak; şimdilik vitrin bölümünde
          gösterilir.
        </p>
        {bulkFreshCandidates.length > 0 && (
          <button
            type="button"
            onClick={() => void bulkAdd('fresh_addon', addAllFresh)}
            className="rounded-lg border border-amber-700 px-3 py-1.5 text-sm font-medium text-amber-900"
          >
            4 taze paketi kataloğa ekle
          </button>
        )}
      </section>

      {renderCatalogTable(
        'Taze enginar (katalog)',
        freshCatalog,
        setFreshCatalog,
        'Taze paket satırı yok.',
        true
      )}

      {message && <p className="text-sm text-green-700">{message}</p>}
    </div>
  );
}