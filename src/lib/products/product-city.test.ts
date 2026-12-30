import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { getProductCity } from './product-city';

describe('ürün şehir kuşağı', () => {
  const cases: Record<string, string[]> = {
    AYDIN: ['urun-25-adet-yerli-enginar', 'urun-50-adet-yerli-enginar', 'urun-ithal-enginar', 'urun-kucuk-enginar-ithal', 'urun-besli-enginar', 'urun-tek-enginar', 'dogranmis_enginar', 'tekli-enginar-salatasi', 'urun-tekli-enginar-kalbi-salatasi', 'urun-buyuk-sapli-kalp', 'byk-sapsz-enginar-kalbi', 'urun-sapsiz-kalp', 'urun-tekli-kucuk-baklali-enginar', 'urun-tekli-buyuk-baklali-enginar', 'urun-teklibakla', 'urun-enginar-damitma-suyu-1lt', 'urun-tekli-enginar-tursusu'],
    BALIKESİR: ['urun-tombul-bamya', 'urun-domates-sos', 'urun-kapya-biberli-domates-salcasi', 'urun-domates-biber-sos', 'urun-tekli-bamya-tursusu'],
    İZMİR: ['urun-kereviz', 'urun-dogranmis-kereviz', 'urun-garnitur', 'urun-bezelye', 'urun-sevketibostan', 'urun-borulce', 'urun-tekli-misir', 'urun-tekli-marine-enginar', 'urun-tekli-korili-marine-enginar', 'urun-tekli-isli-enginar-kalbi'],
    KASTAMONU: ['urun-sarimsak', 'urun-tekli-sarimsak-tursusu'],
    ADANA: ['urun-tekli-ceyhan-aci-biber-tursusu', 'urun-tekli-jalapeno-tursusu', 'urun-tekli-karisik-tursu', 'urun-tekli-kornison-tursusu', 'urun-tekli-pancar-tursusu'],
    SİİRT: ['urun-uzum-pekmezi'],
    AFYON: ['urun-kabak-puresi'],
    ADAPAZARI: ['urun-vakumlu-balkabagi'],
  };

  for (const [city, slugs] of Object.entries(cases)) {
    it(city, () => {
      for (const slug of slugs) assert.equal(getProductCity({ slug }), city, slug);
    });
  }

  it('şehri belirtilmeyen üründe ve taze enginarlarda kuşak yok', () => {
    for (const slug of ['urun-20-taze-enginar', 'urun-50-taze-enginar', '9-kavanoz-lezzet-paketi', '', null]) {
      assert.equal(getProductCity({ slug }), null);
    }
  });
});
