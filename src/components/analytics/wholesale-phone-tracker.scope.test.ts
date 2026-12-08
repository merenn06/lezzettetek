import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

/**
 * Modal portal kullanılmıyorsa tel: linkleri #toptan-satis-page altında kalır ve
 * WholesalePhoneConversionTracker capture listener ile yakalanır.
 */
describe('wholesale phone tracker DOM scope', () => {
  it('toptan client renders modal inside page root (no portal)', () => {
    const dir = dirname(fileURLToPath(import.meta.url));
    const source = readFileSync(
      join(dir, '../../app/toptan-satis/ToptanSatisClient.tsx'),
      'utf8'
    );
    assert.equal(source.includes('createPortal'), false);
    assert.match(source, /id=\{TOPTAN_SATIS_PAGE_ROOT_ID\}/);
    assert.match(source, /href="tel:\+905532350634"/g);
    const telCount = source.match(/href="tel:\+905532350634"/g)?.length ?? 0;
    assert.equal(telCount, 2, 'Bizi Arayın + Hemen Arayın');
  });
});