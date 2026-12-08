import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { User } from '@supabase/supabase-js';
import {
  canLinkOrderToAuthenticatedUser,
  resolveOrderLinkUserId,
} from './customer-auth';
import { phoneToEmail } from './phoneEmail';

function mockUser(partial: Partial<User>): User {
  return partial as User;
}

describe('customer-auth order linking', () => {
  it('rejects unconfirmed real email', () => {
    const user = mockUser({
      id: 'u1',
      email: 'a@example.com',
      email_confirmed_at: undefined,
    });
    assert.equal(canLinkOrderToAuthenticatedUser(user), false);
    assert.equal(resolveOrderLinkUserId(user), null);
  });

  it('rejects synthetic phone auth email even if confirmed', () => {
    const phoneEmail = phoneToEmail('+905551112233');
    const user = mockUser({
      id: 'u2',
      email: phoneEmail,
      email_confirmed_at: new Date().toISOString(),
    });
    assert.equal(canLinkOrderToAuthenticatedUser(user), false);
  });

  it('allows confirmed real email', () => {
    const user = mockUser({
      id: 'u3',
      email: 'musteri@ornek.com',
      email_confirmed_at: '2026-01-01T00:00:00Z',
    });
    assert.equal(canLinkOrderToAuthenticatedUser(user), true);
    assert.equal(resolveOrderLinkUserId(user), 'u3');
  });
});