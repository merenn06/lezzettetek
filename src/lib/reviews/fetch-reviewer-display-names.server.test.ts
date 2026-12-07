import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { fetchReviewerDisplayNamesForProduct } from './fetch-reviewer-display-names.server';

describe('fetchReviewerDisplayNamesForProduct', () => {
  it('returns empty map without service client env', async () => {
    const prevUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const prevKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;

    const map = await fetchReviewerDisplayNamesForProduct('prod-1', [
      'user-1',
    ]);
    assert.equal(map.size, 0);

    if (prevUrl) process.env.NEXT_PUBLIC_SUPABASE_URL = prevUrl;
    if (prevKey) process.env.SUPABASE_SERVICE_ROLE_KEY = prevKey;
  });

  it('returns empty for empty user id list', async () => {
    const map = await fetchReviewerDisplayNamesForProduct('prod-1', []);
    assert.equal(map.size, 0);
  });
});