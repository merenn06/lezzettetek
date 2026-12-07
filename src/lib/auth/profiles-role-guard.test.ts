import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { resolveProfileRoleForWrite, isPrivilegedRoleWriter } from './profiles-role-guard';

describe('profiles role guard (trigger parity)', () => {
  it('privileged PostgreSQL role may assign admin', () => {
    assert.equal(isPrivilegedRoleWriter({ dbRole: 'service_role' }), true);
    assert.equal(isPrivilegedRoleWriter({ dbRole: 'postgres' }), true);
    assert.equal(
      resolveProfileRoleForWrite({
        dbRole: 'service_role',
        operation: 'INSERT',
        existingRole: null,
        requestedRole: 'admin',
      }),
      'admin'
    );
  });

  it('authenticated db role is not privileged', () => {
    assert.equal(isPrivilegedRoleWriter({ dbRole: 'authenticated' }), false);
  });

  it('authenticated cannot escalate on insert', () => {
    assert.equal(
      resolveProfileRoleForWrite({
        dbRole: 'authenticated',
        operation: 'INSERT',
        existingRole: null,
        requestedRole: 'admin',
      }),
      'user'
    );
  });

  it('authenticated cannot change role on update', () => {
    assert.equal(
      resolveProfileRoleForWrite({
        dbRole: 'authenticated',
        operation: 'UPDATE',
        existingRole: 'user',
        requestedRole: 'admin',
      }),
      'user'
    );
    assert.equal(
      resolveProfileRoleForWrite({
        dbRole: 'authenticated',
        operation: 'UPDATE',
        existingRole: 'admin',
        requestedRole: 'user',
      }),
      'admin'
    );
  });
});