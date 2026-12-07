import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  getBoxSizeMarketing,
  getCustomBoxSummaryHeading,
  isTwelveJarBestUnitValue,
} from './box-size-marketing';

describe('box size marketing', () => {
  it('uses family names and badges', () => {
    const three = getBoxSizeMarketing(3);
    assert.equal(three.familyName, 'Çekirdek Aile');
    assert.equal(three.jarTitle, '3 Kavanoz');
    assert.equal(three.topBadge, null);

    const six = getBoxSizeMarketing(6);
    assert.equal(six.topBadge, 'Önerilen Seçim');

    const twelve = getBoxSizeMarketing(12);
    if (isTwelveJarBestUnitValue()) {
      assert.equal(twelve.topBadge, 'En Avantajlı Seçim');
    }
  });

  it('summary heading', () => {
    assert.equal(getCustomBoxSummaryHeading(6), 'Geniş Aile Kutunuz');
  });
});