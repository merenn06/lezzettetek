import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { getRetailProductOrigin, getRetailUnitPrice } from './retail-unit-price';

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

  it('adet bilgisi olmayan ürünlerde birim fiyat göstermez', () => {
    assert.equal(
      getRetailUnitPrice({ name: '4 Adet Bezelye', description: 'İçindekiler: Bezelye', price: 995 }),
      null
    );
    assert.equal(
      getRetailUnitPrice({
        name: '4 Adet Tek Lezzet Enginar Salatası - 4 AL 3 ÖDE!',
        description: 'İçindekiler: Enginar, Zeytinyağı Net Ağırlık:370 gram',
        price: 1195,
      }),
      null
    );
    assert.equal(
      getRetailUnitPrice({
        name: '3 Adet Tek Lezzet Yemeklik Enginar',
        description: 'Adet (yaklaşık): 6-7 Kavanoz Hacmi: 660 cc',
        price: 895,
      }),
      null
    );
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

  const slugCases: Array<[string, number, string, string]> = [
    ['urun-ithal-enginar', 395, '56,43', '7 adet'],
    ['urun-kucuk-enginar-ithal', 345, '57,50', '6 adet'],
    ['urun-besli-enginar', 295, '59,00', '5 adet'],
    ['urun-tek-enginar', 260, '65,00', '4 adet'],
    ['dogranmis_enginar', 280, '40,00', '7 adet'],
    ['urun-tekli-kucuk-baklali-enginar', 270, '90,00', '3 adet'],
    ['urun-tekli-buyuk-baklali-enginar', 445, '111,25', '4 adet'],
    ['urun-buyuk-sapli-kalp', 545, '68,13', '7-8 adet'],
    ['byk-sapsz-enginar-kalbi', 745, '53,21', '13-14 adet'],
    ['urun-sapsiz-kalp', 495, '45,00', '10-11 adet'],
    ['urun-kereviz', 295, '49,17', '6 adet'],
    ['urun-dogranmis-kereviz', 295, '42,14', '7 adet'],
  ];

  for (const [slug, price, expected, pieceCountLabel] of slugCases) {
    it(`${slug}: ${price} TL → Adet fiyatı ${expected} TL (${pieceCountLabel})`, () => {
      const unit = getRetailUnitPrice({ slug, name: 'Farklı İsim', price });
      assert.equal(unit?.label, 'Adet fiyatı');
      assert.equal(format(unit!.amount), expected);
      assert.equal(unit?.pieceCountLabel, pieceCountLabel);
    });
  }

  it('enginar kavanozlarında menşei Aydın döner, taze enginar ve diğer ürünlerde dönmez', () => {
    assert.equal(getRetailProductOrigin({ slug: 'urun-besli-enginar', name: "5'li Enginar" }), 'Aydın');
    assert.equal(getRetailProductOrigin({ slug: 'urun-20-taze-enginar', name: '20 Adet Taze Enginar' }), null);
    assert.equal(getRetailProductOrigin({ slug: 'urun-enginar-damitma-suyu-1lt', name: 'Damıtılmış Enginar Suyu' }), null);
    assert.equal(getRetailProductOrigin({ slug: 'urun-bezelye', name: 'Bezelye' }), null);
  });
});
