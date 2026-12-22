import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { getRetailUnitPrice } from './retail-unit-price';

function format(amount: number): string {
  return amount.toLocaleString('tr-TR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

describe('retail unit price', () => {
  it('4 adet 5’li enginarı toplam 20 enginara böler', () => {
    const unit = getRetailUnitPrice({
      name: "4 Adet Tek Lezzet 5'li Enginar 5-6cm",
      description:
        'İçindekiler: Enginar, Su, Asit Düzenleyici (Sitrik Asit), Tuz Net Ağırlık: 540 gr Süzme Ağırlık: 340 gr Adet: 5 Kavanoz Hacmi: 580 cc',
      price: 1095,
    });
    assert.equal(unit?.label, 'Adet fiyatı');
    assert.equal(format(unit!.amount), '54,75');
  });

  it('4 adet 4’lü sofralık enginarı toplam 16 enginara böler', () => {
    const unit = getRetailUnitPrice({
      name: '4 Adet Tek Lezzet 4’lü Sofralık Enginar 5-6cm',
      description:
        'İçindekiler: Enginar, Su, Asit Net Ağırlık: 370 gr Süzme Ağırlık: 180 gr Adet: 4 Kavanoz Hacmi: 425 cc',
      price: 1145,
    });
    assert.equal(unit?.label, 'Adet fiyatı');
    assert.equal(format(unit!.amount), '71,56');
  });

  it('taze enginarı kavanoz değil adet üzerinden böler', () => {
    const unit = getRetailUnitPrice({
      name: '20 Adet Taze Enginar 7-9 cm',
      description: 'İçindekiler: 20 adet soyulmuş taze çanak enginar',
      price: 1195,
    });
    assert.equal(unit?.label, 'Adet fiyatı');
    assert.equal(format(unit!.amount), '59,75');
  });

  it('tane sayısı olmayan pakette kavanoz başına birim fiyat verir', () => {
    const unit = getRetailUnitPrice({
      name: '4 Adet Bezelye',
      description: 'İçindekiler: Bezelye',
      price: 995,
    });
    assert.equal(unit?.label, 'Birim fiyat');
    assert.equal(format(unit!.amount), '248,75');
  });

  it('enginar salatasında kavanoz başına birim fiyat verir', () => {
    const unit = getRetailUnitPrice({
      name: '4 Adet Tek Lezzet Enginar Salatası - 4 AL 3 ÖDE!',
      description: 'İçindekiler: Enginar, Zeytinyağı Net Ağırlık:370 gram',
      price: 1195,
    });
    assert.equal(unit?.label, 'Birim fiyat');
    assert.equal(format(unit!.amount), '298,75');
  });

  it('yaklaşık adet yazan yemeklik enginarda tahmin yapmaz', () => {
    const unit = getRetailUnitPrice({
      name: '3 Adet Tek Lezzet Yemeklik Enginar',
      description: 'Adet (yaklaşık): 6-7 Kavanoz Hacmi: 660 cc',
      price: 895,
    });
    assert.equal(unit?.label, 'Birim fiyat');
    assert.equal(format(unit!.amount), '298,33');
  });

  it('9 kavanoz paketini toplam kavanoz sayısına böler', () => {
    const unit = getRetailUnitPrice({
      name: 'Tek Lezzet 9 Kavanoz Lezzet Paketi',
      description: 'PAKET İÇERİĞİ:\n\n• 1 Adet Bamya Konservesi – 660 cc\n\nToplam 9 kavanoz.',
      price: 2500,
    });
    assert.equal(unit?.label, 'Birim fiyat');
    assert.equal(format(unit!.amount), '277,78');
  });

  it('baklalı enginarda kavanoz başına yazılı kesin adedi kullanır', () => {
    const unit = getRetailUnitPrice({
      name: '3 Adet Tek Lezzet Baklalı Enginar',
      description: 'Her Kavanozda: 3 adet enginar ve 100 g bakla Paket İçeriği: 3 adet',
      price: 1395,
    });
    assert.equal(unit?.label, 'Adet fiyatı');
    assert.equal(format(unit!.amount), '155,00');
  });
});
