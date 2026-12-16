#!/usr/bin/env node
/**
 * verify-key-rotation.mjs — post-rotation verification for a compromised
 * Supabase secret key.
 *
 * SAFETY CONTRACT
 *   - Reads ALL credentials from environment variables only. No secret is ever
 *     hardcoded, and no key/token/row value is ever printed (only HTTP status
 *     codes, counts, and booleans). Output is safe to paste into a ticket.
 *   - Talks ONLY to the Supabase project in SUPABASE_URL via its public REST /
 *     Auth API over HTTPS. Point it at a SYNTHETIC / non-prod project. It never
 *     reads or exports row contents — it fetches only `id` / `workspace_id` to
 *     compare tenant sets, and reports counts, not values.
 *   - Run this yourself, with your own env, AFTER you rotate+revoke the key in
 *     the Supabase dashboard. It is not run in CI and connects to no project by
 *     default (missing env => usage error, no network).
 *
 * CHECKS
 *   1. NEW service-role key is authorized (REST call returns 200).
 *   2. OLD (compromised) key is rejected (401/403) — proves revocation.
 *   3. Two-tenant RLS isolation still holds against the configured DB: two
 *      synthetic tenant users see disjoint row-id and workspace sets.
 *
 * ENV
 *   SUPABASE_URL                    (required)  https://<ref>.supabase.co
 *   SUPABASE_ANON_KEY               (required)  anon/publishable key (RLS-gated)
 *   SUPABASE_SERVICE_ROLE_KEY       (required)  the NEW secret key to validate
 *   SUPABASE_SERVICE_ROLE_KEY_OLD   (optional)  the OLD/compromised key; when set,
 *                                               check 2 asserts it is rejected
 *   VERIFY_TABLE                    (optional)  table to probe (default: contacts)
 *   E2E_TENANT_A_EMAIL / _PASSWORD  (optional)  tenant A synthetic user  } check 3
 *   E2E_TENANT_B_EMAIL / _PASSWORD  (optional)  tenant B synthetic user  }
 *
 * USAGE
 *   node scripts/verify-key-rotation.mjs           # or: npm run verify:key-rotation
 *   node scripts/verify-key-rotation.mjs --help
 *
 * EXIT CODES  0 = all checks passed (skips allowed) · 1 = a check failed · 2 = usage/env error
 */

const HELP = process.argv.includes('--help') || process.argv.includes('-h');

const env = {
  url: process.env.SUPABASE_URL,
  anon: process.env.SUPABASE_ANON_KEY,
  svcNew: process.env.SUPABASE_SERVICE_ROLE_KEY,
  svcOld: process.env.SUPABASE_SERVICE_ROLE_KEY_OLD,
  table: process.env.VERIFY_TABLE || 'contacts',
  aEmail: process.env.E2E_TENANT_A_EMAIL,
  aPass: process.env.E2E_TENANT_A_PASSWORD,
  bEmail: process.env.E2E_TENANT_B_EMAIL,
  bPass: process.env.E2E_TENANT_B_PASSWORD,
};

function usage(msg) {
  if (msg) console.error(`error: ${msg}\n`);
  console.error(
    [
      'verify-key-rotation.mjs — verify a Supabase secret-key rotation (no secrets printed).',
      '',
      'Required env: SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY',
      'Optional env: SUPABASE_SERVICE_ROLE_KEY_OLD, VERIFY_TABLE (default contacts),',
      '              E2E_TENANT_A_EMAIL/_PASSWORD, E2E_TENANT_B_EMAIL/_PASSWORD',
      '',
      'Run AFTER rotating+revoking the key, against a SYNTHETIC/non-prod project:',
      '  node scripts/verify-key-rotation.mjs',
      '',
      'Never commit real values; keep them in a gitignored .env.local or your shell.',
    ].join('\n'),
  );
}

if (HELP) {
  usage();
  process.exit(0);
}

const results = [];
const record = (name, status, detail) => {
  results.push({ name, status, detail });
  const tag = status === 'PASS' ? 'PASS' : status === 'FAIL' ? 'FAIL' : 'SKIP';
  console.log(`[${tag}] ${name}${detail ? ` — ${detail}` : ''}`);
};

// Guard BEFORE any network call: missing required env => usage error, no egress.
const missing = [];
if (!env.url) missing.push('SUPABASE_URL');
if (!env.anon) missing.push('SUPABASE_ANON_KEY');
if (!env.svcNew) missing.push('SUPABASE_SERVICE_ROLE_KEY');
if (missing.length) {
  usage(`missing required env: ${missing.join(', ')}`);
  process.exit(2);
}

const base = env.url.replace(/\/+$/, '');

/** REST GET with a key or bearer token. Returns { status, ok, rows }. Never logs the body. */
async function restGet(table, { apikey, bearer, select = 'id', limit }) {
  const u = new URL(`${base}/rest/v1/${encodeURIComponent(table)}`);
  u.searchParams.set('select', select);
  if (limit != null) u.searchParams.set('limit', String(limit));
  const res = await fetch(u, {
    headers: { apikey, Authorization: `Bearer ${bearer ?? apikey}` },
  });
  let rows = null;
  if (res.ok) {
    try {
      const body = await res.json();
      rows = Array.isArray(body) ? body : null;
    } catch {
      rows = null;
    }
  }
  return { status: res.status, ok: res.ok, rows };
}

/** Password sign-in via the Auth API. Returns an access token, or null. Never logs it. */
async function signIn(email, password) {
  const res = await fetch(`${base}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: { apikey: env.anon, 'content-type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) return { token: null, status: res.status };
  const body = await res.json().catch(() => ({}));
  return { token: body?.access_token ?? null, status: res.status };
}

async function main() {
  console.log(`Target: ${base}  ·  probe table: ${env.table}`);
  console.log('(no key, token, or row value is printed below)\n');

  // ── Check 1: NEW service-role key is authorized ──────────────────────────
  try {
    const r = await restGet(env.table, { apikey: env.svcNew, limit: 1 });
    if (r.ok) record('new-key-authorized', 'PASS', `REST returned ${r.status}`);
    else record('new-key-authorized', 'FAIL', `expected 200, got ${r.status} (is the NEW key correct and active?)`);
  } catch (e) {
    record('new-key-authorized', 'FAIL', `request error: ${e.code || e.name || 'network'}`);
  }

  // ── Check 2: OLD (compromised) key is rejected ───────────────────────────
  if (env.svcOld) {
    try {
      const r = await restGet(env.table, { apikey: env.svcOld, limit: 1 });
      if (r.status === 401 || r.status === 403) record('old-key-rejected', 'PASS', `REST returned ${r.status}`);
      else if (r.ok) record('old-key-rejected', 'FAIL', `OLD key still ACCEPTED (${r.status}); revocation incomplete`);
      else record('old-key-rejected', 'FAIL', `inconclusive status ${r.status}; expected 401/403`);
    } catch (e) {
      record('old-key-rejected', 'FAIL', `request error: ${e.code || e.name || 'network'}`);
    }
  } else {
    record('old-key-rejected', 'SKIP', 'set SUPABASE_SERVICE_ROLE_KEY_OLD to assert the old key is rejected');
  }

  // ── Check 3: two-tenant RLS isolation against the configured DB ───────────
  if (env.aEmail && env.aPass && env.bEmail && env.bPass) {
    try {
      const a = await signIn(env.aEmail, env.aPass);
      const b = await signIn(env.bEmail, env.bPass);
      if (!a.token || !b.token) {
        record('tenant-signin', 'FAIL', `sign-in failed (A:${a.status} B:${b.status})`);
      } else {
        record('tenant-signin', 'PASS', 'both synthetic tenants signed in');
        const ra = await restGet(env.table, { apikey: env.anon, bearer: a.token, select: 'id,workspace_id', limit: 1000 });
        const rb = await restGet(env.table, { apikey: env.anon, bearer: b.token, select: 'id,workspace_id', limit: 1000 });
        if (!ra.ok || !rb.ok || !ra.rows || !rb.rows) {
          record('tenant-isolation', 'FAIL', `read failed (A:${ra.status} B:${rb.status})`);
        } else {
          const idA = new Set(ra.rows.map((r) => r.id));
          const idB = new Set(rb.rows.map((r) => r.id));
          const wsA = new Set(ra.rows.map((r) => r.workspace_id));
          const wsB = new Set(rb.rows.map((r) => r.workspace_id));
          const sharedIds = [...idA].filter((x) => idB.has(x)).length;
          const sharedWs = [...wsA].filter((x) => wsB.has(x)).length;
          const detail = `A:${idA.size} rows/${wsA.size} ws · B:${idB.size} rows/${wsB.size} ws · shared rows=${sharedIds} shared ws=${sharedWs}`;
          if (sharedIds === 0 && sharedWs === 0 && wsA.size > 0 && wsB.size > 0) {
            record('tenant-isolation', 'PASS', detail);
          } else if (wsA.size === 0 || wsB.size === 0) {
            record('tenant-isolation', 'FAIL', `${detail} (a tenant saw 0 workspaces — check fixtures/grants)`);
          } else {
            record('tenant-isolation', 'FAIL', `${detail} (CROSS-TENANT LEAK)`);
          }
        }
      }
    } catch (e) {
      record('tenant-isolation', 'FAIL', `request error: ${e.code || e.name || 'network'}`);
    }
  } else {
    record('tenant-isolation', 'SKIP', 'set E2E_TENANT_A/B_EMAIL+PASSWORD (synthetic) to re-run isolation');
  }

  const failed = results.filter((r) => r.status === 'FAIL').length;
  const passed = results.filter((r) => r.status === 'PASS').length;
  const skipped = results.filter((r) => r.status === 'SKIP').length;
  console.log(`\n${passed} passed, ${failed} failed, ${skipped} skipped.`);
  if (failed > 0) {
    console.log('RESULT: rotation NOT verified — resolve the failures above.');
    process.exit(1);
  }
  console.log('RESULT: all executed checks passed.');
  process.exit(0);
}

main().catch((e) => {
  console.error(`fatal: ${e.code || e.name || 'error'}`);
  process.exit(1);
});
