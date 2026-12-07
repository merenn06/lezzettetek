import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  assertProfileSelfInsertPayload,
  buildProfileSelfInsertPayload,
} from './profile-write-payload';

describe('profile self insert payload', () => {
  it('allows signup fields only', () => {
    const row = buildProfileSelfInsertPayload({
      id: '11111111-1111-4111-8111-111111111111',
      full_name: 'Ada Lovelace',
      email: 'ada@example.com',
      phone: null,
    });
    assert.equal(row.full_name, 'Ada Lovelace');
    assert.equal(row.email, 'ada@example.com');
  });

  it('rejects role in payload', () => {
    assert.throws(
      () =>
        assertProfileSelfInsertPayload({
          id: 'x',
          full_name: 'n',
          role: 'admin',
        }),
      /profiles_insert_forbidden_field:role/
    );
  });

  it('rejects created_at in payload', () => {
    assert.throws(
      () =>
        assertProfileSelfInsertPayload({
          id: 'x',
          full_name: 'n',
          created_at: new Date().toISOString(),
        }),
      /profiles_insert_forbidden_field:created_at/
    );
  });
});