import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { isWoodFiredProduct } from './wood-fired-product';

describe('odun ateşinde kuşağı', () => {
  it('yalnızca belirtilen dört üründe aktif', () => {
    for (const slug of [
      'urun-domates-sos',
      'urun-domates-biber-sos',
      'urun-uzum-pekmezi',
      'urun-kapya-biberli-domates-salcasi',
    ]) {
      assert.equal(isWoodFiredProduct({ slug }), true, slug);
    }
  });

  it('benzer isimli diğer ürünlere uygulanmaz', () => {
    for (const slug of [
      '4-adet-domates-sos',
      'domates-sosu-2li',
      '4-adet-dogranmis-domates-ve-biber',
      'menemen-sosu-2li',
      'urun-besli-domates-salcasi',
      'urun-kurutulmus-domates-sosu',
      'urun-tombul-bamya',
      '',
      null,
    ]) {
      assert.equal(isWoodFiredProduct({ slug }), false, String(slug));
    }
  });
});
