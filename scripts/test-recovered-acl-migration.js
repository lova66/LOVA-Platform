const fs = require('node:fs');
const assert = require('node:assert/strict');

const sql = fs.readFileSync(
  'docs/recovered-migrations/20261216011002_revoke_unsafe_authenticated_table_privileges.sql',
  'utf8'
).replace(/--[^\n]*/g, '').trim().replace(/\s+/g, ' ').toLowerCase();

assert.equal(
  sql,
  'revoke truncate, trigger, references on table public.lova_specialty_tools from authenticated;',
  'Recovered historical migration must remain an exact transcription of the ledger'
);
assert(!sql.includes('maintain'), 'Historical migration did not revoke MAINTAIN');
assert(!sql.includes('all tables'), 'Historical migration was not a schema-wide cleanup');
assert(!sql.includes('default privileges'), 'Historical migration did not alter default ACLs');
assert(!sql.includes(' from anon'), 'Historical migration did not revoke from anon');

console.log('PASS: recovered migration transcription and its narrow historical scope are pinned.');
