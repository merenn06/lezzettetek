import test from 'node:test';
import assert from 'node:assert/strict';
import {
  encodePublicAssetPath,
  CAMPAIGN_995_IMAGE_FALLBACK_BY_SLUG,
  resolveCampaign995ImageUrl,
} from './resolve-image-url';

test('encodePublicAssetPath encodes spaces and Turkish characters', () => {
  const raw = '/995/20 Adet Enginar Dev Kampanyası.webp';
  const encoded = encodePublicAssetPath(raw);
  assert.ok(encoded.includes('%20'));
  assert.ok(encoded.includes('%C4%B1')); // ı
});

test('resolveCampaign995ImageUrl ignores wrong DB path when slug canonical exists', () => {
  const url = resolveCampaign995ImageUrl(
    '995-bamya-4',
    '/995/wrong-bamya.webp',
    '/wrong/path.webp'
  );
  assert.equal(
    url,
    encodePublicAssetPath(CAMPAIGN_995_IMAGE_FALLBACK_BY_SLUG['995-bamya-4'])
  );
});

test('resolveCampaign995ImageUrl maps legacy DB filenames to public files', () => {
  const url = resolveCampaign995ImageUrl(
    'unknown-slug',
    '/995/enginar-20-adet-995.webp',
    null
  );
  assert.equal(
    url,
    encodePublicAssetPath('/995/20 Adet Enginar Dev Kampanyası.webp')
  );
});

test('resolveCampaign995ImageUrl uses slug fallback when DB empty', () => {
  const url = resolveCampaign995ImageUrl('995-kornison-6', null, null);
  assert.equal(
    url,
    encodePublicAssetPath(CAMPAIGN_995_IMAGE_FALLBACK_BY_SLUG['995-kornison-6'])
  );
});