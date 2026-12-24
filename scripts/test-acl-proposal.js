const fs = require('node:fs');
const assert = require('node:assert/strict');

const proposal = fs.readFileSync('docs/proposed-migrations/20261224_revoke_unsafe_public_api_table_privileges.sql.md', 'utf8');
const fence = ['`','`','`'].join('');
const start = proposal.indexOf(fence + 'sql');
assert(start >= 0, 'Draft must contain a SQL block');
const bodyStart = proposal.indexOf('\n', start) + 1;
const end = proposal.indexOf(fence, bodyStart);
assert(end > bodyStart, 'Draft SQL block must close');
const body = proposal.slice(bodyStart, end).toLowerCase();

for (const privilege of ['truncate', 'trigger', 'references', 'maintain']) {
  assert(body.includes(privilege), 'Draft must explicitly address ' + privilege);
}
assert(/revoke\s+truncate\s*,\s*trigger\s*,\s*references\s*,\s*maintain\s+on\s+all\s+tables\s+in\s+schema\s+public\s+from\s+anon\s*,\s*authenticated/s.test(body),
  'Existing-table revoke must be limited to four dangerous privileges and API roles');
assert(/alter\s+default\s+privileges\s+for\s+role\s+postgres\s+in\s+schema\s+public\s+revoke\s+truncate\s*,\s*trigger\s*,\s*references\s*,\s*maintain\s+on\s+tables\s+from\s+anon\s*,\s*authenticated/s.test(body),
  'Default ACL change must be scoped to postgres-created public tables');
assert(body.includes('begin;') && body.includes('commit;'), 'Draft must be transactional');
assert(body.includes('raise exception'), 'Draft must fail closed if dangerous grants remain');
assert(!/revoke\s+(all|select|insert|update|delete)\b/.test(body), 'Draft must not revoke CRUD or ALL privileges');
assert(proposal.includes('supabase_admin') && proposal.includes('Do not apply to production yet'),
  'Draft must preserve the supabase_admin limitation and production warning');
console.log('PASS: ACL proposal remains narrowly scoped, transactional, guarded, and explicitly non-production.');
