import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { evaluateAdminAccess } from './admin-access';
import { sanitizeAdminRedirectPath } from './admin-redirect';

describe('admin access', () => {
  it('grants admin and staff roles only', () => {
    assert.equal(evaluateAdminAccess('admin'), true);
    assert.equal(evaluateAdminAccess('staff'), true);
    assert.equal(evaluateAdminAccess('customer'), false);
    assert.equal(evaluateAdminAccess(null), false);
    assert.equal(evaluateAdminAccess(undefined), false);
    assert.equal(evaluateAdminAccess('user'), false);
  });

  it('does not grant access by email alone', () => {
    assert.equal(evaluateAdminAccess(null), false);
  });

  it('sanitizes redirect paths', () => {
    assert.equal(sanitizeAdminRedirectPath('/admin/kutu-olusturma'), '/admin/kutu-olusturma');
    assert.equal(sanitizeAdminRedirectPath('/admin/login'), '/admin');
    assert.equal(sanitizeAdminRedirectPath('https://evil.com/admin'), '/admin');
    assert.equal(sanitizeAdminRedirectPath(null), '/admin');
  });
});