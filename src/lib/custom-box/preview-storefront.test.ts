import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { isCustomBoxLocalPreview } from './preview';

describe('custom box dev preview', () => {
  it('is disabled in production NODE_ENV', () => {
    const prev = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    process.env.NEXT_PUBLIC_CUSTOM_BOX_LOCAL_PREVIEW = '1';
    assert.equal(isCustomBoxLocalPreview(), false);
    process.env.NODE_ENV = prev;
    delete process.env.NEXT_PUBLIC_CUSTOM_BOX_LOCAL_PREVIEW;
  });
});