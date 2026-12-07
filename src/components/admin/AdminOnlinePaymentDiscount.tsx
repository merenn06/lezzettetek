'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { calculateOnlinePaymentDiscountAmount } from '@/lib/payment/online-discount-settings';
import { formatOnlinePaymentAdvantageLine } from '@/lib/payment/online-discount-marketing';

type Settings = {
  isEnabled: boolean;
  discountPercent: number;
  maxDiscountAmount: number;
  minCartAmount: number;
  liveActivated: boolean;
};

export default function AdminOnlinePaymentDiscount() {
  const [loading, setLoading] = useState(true);
  const [settings, setSettings] = useState<Settings>({
    isEnabled: false,
    discountPercent: 3,
    maxDiscountAmount: 100,
    minCartAmount: 0,
    liveActivated: false,
  });
  const [draftEnabled, setDraftEnabled] = useState(false);
  const [draftPercent, setDraftPercent] = useState(3);
  const [draftMax, setDraftMax] = useState(100);
  const [draftMinCart, setDraftMinCart] = useState(0);
  const [confirmLive, setConfirmLive] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/online-payment-discount', {
        cache: 'no-store',
        credentials: 'include',
      });
      const data = await res.json();
      if (data?.settings) {
        setSettings(data.settings);
        setDraftEnabled(data.settings.isEnabled === true);
        setDraftPercent(Number(data.settings.discountPercent ?? 3));
        setDraftMax(Number(data.settings.maxDiscountAmount ?? 100));
        setDraftMinCart(Number(data.settings.minCartAmount ?? 0));
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const previewLine = useMemo(
    () => formatOnlinePaymentAdvantageLine(draftPercent, draftMax),
    [draftPercent, draftMax]
  );

  const previewSamples = useMemo(() => {
    const amounts = [500, 1500, 1990, 4995];
    return amounts.map((subtotal) => ({
      subtotal,
      discount: calculateOnlinePaymentDiscountAmount(
        subtotal,
        draftPercent,
        draftMax,
        draftMinCart
      ),
    }));
  }, [draftPercent, draftMax, draftMinCart]);

  const saveDraft = async (activateLive: boolean) => {
    setMessage(null);
    const res = await fetch('/api/admin/online-payment-discount', {
      method: 'PUT',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        isEnabled: draftEnabled,
        discountPercent: draftPercent,
        maxDiscountAmount: draftMax,
        minCartAmount: draftMinCart,
        liveActivated: activateLive,
        confirmLiveActivation: activateLive ? confirmLive : false,
      }),
    });
    const data = await res.json();
    if (!data.success) {
      setMessage(data.error ?? 'Kayıt hatası');
      return;
    }
    setMessage(activateLive ? 'Canlıda aktif edildi.' : 'Ayarlar kaydedildi.');
    setConfirmLive(false);
    void load();
  };

  if (loading) return <p className="text-sm text-gray-600">Yükleniyor…</p>;

  return (
    <div className="max-w-xl space-y-4 rounded-xl border border-gray-200 bg-white p-6">
      <p className="text-sm text-gray-600">
        Yalnızca <strong>iyzico</strong> online kart ödemesinde uygulanır. İndirim ürün toplamına
        (kutu dahil) uygulanır; kargo ve kapıda/havale etkilenmez.
      </p>

      <label className="flex items-center gap-2 text-sm font-medium">
        <input
          type="checkbox"
          checked={draftEnabled}
          onChange={(e) => setDraftEnabled(e.target.checked)}
        />
        Online ödeme indirimini etkinleştir (taslak)
      </label>

      <label className="block text-sm">
        İndirim oranı (%)
        <input
          type="number"
          min={0}
          max={50}
          step={0.1}
          className="mt-1 w-32 rounded border px-2 py-1.5"
          value={draftPercent}
          onChange={(e) => setDraftPercent(Number(e.target.value))}
        />
      </label>

      <label className="block text-sm">
        Sipariş başına maksimum indirim (TL)
        <input
          type="number"
          min={0}
          max={10000}
          step={1}
          className="mt-1 w-32 rounded border px-2 py-1.5"
          value={draftMax}
          onChange={(e) => setDraftMax(Number(e.target.value))}
        />
      </label>

      <label className="block text-sm">
        Minimum sepet tutarı (TL)
        <input
          type="number"
          min={0}
          max={100000}
          step={1}
          className="mt-1 w-32 rounded border px-2 py-1.5"
          value={draftMinCart}
          onChange={(e) => setDraftMinCart(Number(e.target.value))}
        />
      </label>

      <div className="rounded-lg border border-[#E8E2D8] bg-[#F7F3E8] p-3 text-sm">
        <p className="font-semibold text-[#35452E]">Mağaza önizleme metni</p>
        <p className="mt-1 text-[#242424]">{previewLine}</p>
        <ul className="mt-2 space-y-1 text-xs text-[#242424]/85">
          {previewSamples.map((s) => (
            <li key={s.subtotal}>
              {s.subtotal.toLocaleString('tr-TR')} TL ürün →{' '}
              <strong>{s.discount.toFixed(2)} TL</strong> indirim
            </li>
          ))}
        </ul>
        <p className="mt-2 text-xs text-[#242424]/70">
          Yerel önizleme:{' '}
          <code className="rounded bg-white px-1">ONLINE_PAYMENT_DISCOUNT_PREVIEW=1</code> (canlıda
          geçersiz; gerçek tahsilat yapılmaz).
        </p>
      </div>

      <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-950">
        <p className="font-semibold">Canlı aktivasyon</p>
        <p className="mt-1 text-xs">
          Müşteri tarafında indirimin görünmesi ve uygulanması için ayrı onay gerekir. Şu an canlı:{' '}
          <strong>{settings.liveActivated ? 'Açık' : 'Kapalı'}</strong>
        </p>
        <label className="mt-2 flex items-start gap-2 text-xs">
          <input
            type="checkbox"
            checked={confirmLive}
            onChange={(e) => setConfirmLive(e.target.checked)}
          />
          Canlı ortamda bu indirimi müşterilere uygulamak istediğimi onaylıyorum.
        </label>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => void saveDraft(false)}
          className="rounded-lg bg-gray-800 px-4 py-2 text-sm font-semibold text-white"
        >
          Ayarları Kaydet (canlı kapalı)
        </button>
        <button
          type="button"
          onClick={() => void saveDraft(true)}
          className="rounded-lg bg-green-700 px-4 py-2 text-sm font-semibold text-white"
        >
          Canlıda Aktifleştir
        </button>
      </div>

      {message && <p className="text-sm text-green-700">{message}</p>}
    </div>
  );
}