#!/usr/bin/env node
/**
 * Gerçek PostgreSQL üzerinde profiles role koruması (TRANSACTION + ROLLBACK).
 * DATABASE_URL tanımlı değilse atlanır (exit 0).
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const { Client } = pg;
const connectionString = process.env.DATABASE_URL?.trim();

if (!connectionString) {
  console.log(
    '[profiles-role-pg] SKIP: DATABASE_URL yok — yerel PG self-test çalıştırılmadı.'
  );
  process.exit(0);
}

const __dirname = dirname(fileURLToPath(import.meta.url));
const migrationSql = readFileSync(
  join(__dirname, '../supabase/migrations/20260414_protect_profiles_role.sql'),
  'utf8'
);

function stripTransactionWrappers(sql) {
  return sql
    .replace(/^\s*BEGIN;\s*/i, '')
    .replace(/\s*COMMIT;\s*$/i, '');
}

const client = new Client({ connectionString });

async function run() {
  await client.connect();
  await client.query('BEGIN');

  try {
    await client.query(stripTransactionWrappers(migrationSql));

    await client.query(`
      CREATE TEMP TABLE profiles_role_harness (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        full_name text NOT NULL DEFAULT 'Test',
        role text NOT NULL DEFAULT 'user',
        email text,
        phone text
      ) ON COMMIT DROP;
    `);

    await client.query(`
      CREATE TRIGGER profiles_protect_role_column_harness
      BEFORE INSERT OR UPDATE ON profiles_role_harness
      FOR EACH ROW
      EXECUTE FUNCTION public.profiles_protect_role_column();
    `);

    await client.query(`SET LOCAL request.jwt.claim.role = 'authenticated'`);

    const ins = await client.query(
      `INSERT INTO profiles_role_harness (full_name, role) VALUES ($1, $2) RETURNING role`,
      ['Alice', 'admin']
    );
    assert.equal(ins.rows[0].role, 'user');

    const id = (
      await client.query(`SELECT id FROM profiles_role_harness LIMIT 1`)
    ).rows[0].id;

    const upd = await client.query(
      `UPDATE profiles_role_harness SET role = $1 WHERE id = $2 RETURNING role`,
      ['staff', id]
    );
    assert.equal(upd.rows[0].role, 'user');

    await client.query(`RESET request.jwt.claim.role`);

    const hasServiceRole = await client.query(
      `SELECT 1 FROM pg_roles WHERE rolname = 'service_role'`
    );
    if (hasServiceRole.rowCount > 0) {
      await client.query(`SET LOCAL ROLE service_role`);
      const priv = await client.query(
        `INSERT INTO profiles_role_harness (full_name, role) VALUES ($1, $2) RETURNING role`,
        ['Bob', 'admin']
      );
      assert.equal(priv.rows[0].role, 'admin');
      await client.query(`RESET ROLE`);
    } else {
      console.log(
        '[profiles-role-pg] service_role DB rolü yok — ayrıcalıklı INSERT atlandı'
      );
    }

    console.log('[profiles-role-pg] OK — rol yükseltme engellendi (ROLLBACK ile)');
  } finally {
    await client.query('ROLLBACK');
    await client.end();
  }
}

run().catch((err) => {
  console.error('[profiles-role-pg] FAIL', err);
  process.exit(1);
});