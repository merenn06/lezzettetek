import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { evaluateAdminAccess } from '@/lib/auth/admin-access';

describe('mutation route authorization (policy)', () => {
  it('POST /api/products requires admin or staff role', () => {
    assert.equal(evaluateAdminAccess('admin'), true);
    assert.equal(evaluateAdminAccess('staff'), true);
    assert.equal(evaluateAdminAccess('user'), false);
    assert.equal(evaluateAdminAccess(null), false);
  });

  it('shipping label routes require admin or staff role', () => {
    assert.equal(evaluateAdminAccess('admin'), true);
    assert.equal(evaluateAdminAccess('customer'), false);
  });
});