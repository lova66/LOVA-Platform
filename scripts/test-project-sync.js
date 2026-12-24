const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');

function response(payload, status = 200) {
  return { ok: status >= 200 && status < 300, status, json: async () => payload };
}

async function main() {
  const sandbox = { module: { exports: {} }, exports: {}, globalThis: null, Headers, URL, URLSearchParams, fetch: null };
  sandbox.globalThis = sandbox;
  sandbox.window = sandbox;
  vm.runInNewContext(fs.readFileSync('project-serialization.js', 'utf8'), sandbox);
  vm.runInNewContext(fs.readFileSync('project-sync.js', 'utf8'), sandbox);
  const serialization = sandbox.LOVA_PROJECT_SERIALIZATION;
  const { createProjectSyncClient, ProjectSyncError } = sandbox.module.exports;
  const localProjectId = 'local-project-01';
  const remoteId = 'a4d5e6f7-1234-4123-8123-123456789abc';
  const project = {
    name: 'مخطط تجريبي',
    description: 'اختبار مزامنة لا يغيّر بيانات الإنتاج',
    specialty: 'الهندسة المعمارية',
    program: 'مساحة العمل المعمارية',
    items: [{ x: 10, y: 20, w: 80, h: 60, name: 'جدار', color: '#123456', kind: 'wall', custom: { level: 2 } }],
    zoom: 1,
    savedAt: '2026-12-24T00:00:00.000Z'
  };
  const updatedAt = '2026-12-24T01:00:00.000Z';
  const row = {
    id: remoteId,
    user_id: 'server-owned-user',
    name: project.name,
    description: project.description,
    creation_mode: 'professional',
    status: 'active',
    specialization_slug: null,
    workspace_state: serialization.toWorkspaceState(project, localProjectId),
    created_at: '2026-12-24T00:00:00.000Z',
    updated_at: updatedAt
  };
  const calls = [];
  let queued = [];
  const auth = { getSession: async () => ({ access_token: 'user-access-token' }) };
  const fetchImpl = async (url, init) => {
    calls.push({ url, init });
    const next = queued.length ? queued.shift() : { payload: { item: row } };
    return response(next.payload, next.status || 200);
  };
  const client = createProjectSyncClient({
    enabled: true,
    apiBaseUrl: 'https://project.supabase.co/functions/v1/lova-api/',
    publishableKey: 'sb_publishable_test',
    auth,
    fetch: fetchImpl,
    serialization,
    Headers
  });

  queued.push({ payload: { items: [row] } });
  const listed = await client.list();
  assert.equal(listed.length, 1);
  assert.equal(listed[0].remoteId, remoteId);
  assert.equal(listed[0].localProjectId, localProjectId);

  queued.push({ payload: { item: row, idempotent_replay: false } });
  const created = await client.create({
    project,
    localProjectId,
    creationMode: 'professional',
    specializationSlug: null
  });
  assert.equal(created.idempotentReplay, false);
  const createCall = calls.at(-1);
  assert.equal(createCall.init.method, 'POST');
  assert.equal(createCall.init.headers.get('Authorization'), 'Bearer user-access-token');
  assert.equal(createCall.init.headers.get('apikey'), 'sb_publishable_test');
  const createBody = JSON.parse(createCall.init.body);
  assert.equal(createBody.workspace_state.local_project_id, localProjectId);
  assert.equal(createBody.specialization_slug, null);
  assert.equal(createBody.creation_mode, 'professional');
  for (const forbidden of ['id', 'user_id', 'updated_at', 'remoteId']) {
    assert.equal(Object.prototype.hasOwnProperty.call(createBody, forbidden), false, 'Client must not send server-owned field ' + forbidden);
  }

  queued.push({ payload: { item: row } });
  const saved = await client.save({
    remoteId,
    project,
    localProjectId,
    expectedUpdatedAt: updatedAt,
    creationMode: 'professional',
    specializationSlug: null
  });
  assert.equal(saved.updatedAt, updatedAt);
  const saveCall = calls.at(-1);
  assert.equal(saveCall.init.method, 'POST');
  assert.equal(saveCall.init.headers.get('If-Match'), updatedAt);
  assert.equal(saveCall.url.endsWith('/api/v1/projects/' + remoteId + '/save'), true);

  queued.push({ payload: { item: { ...row, status: 'archived' } } });
  const archived = await client.archive({ remoteId, expectedUpdatedAt: updatedAt });
  assert.equal(archived.status, 'archived');
  assert.equal(JSON.parse(calls.at(-1).init.body).expected_updated_at, updatedAt);

  queued.push({ payload: { item: { ...row, status: 'deleted' }, already_deleted: true } });
  const removed = await client.remove({ remoteId, expectedUpdatedAt: updatedAt });
  assert.equal(removed.alreadyDeleted, true);
  assert.equal(removed.item.status, 'deleted');

  const conflictRow = { ...row, updated_at: '2026-12-24T02:00:00.000Z' };
  queued.push({ payload: { error: 'project_version_conflict', current: conflictRow }, status: 409 });
  await assert.rejects(() => client.save({
    remoteId, project, localProjectId, expectedUpdatedAt: updatedAt,
    creationMode: 'professional', specializationSlug: null
  }), error => error instanceof ProjectSyncError && error.status === 409 &&
    error.code === 'project_version_conflict' && error.currentRow.updated_at === conflictRow.updated_at);
  assert.equal(calls.length, 6, 'A conflict must not trigger an automatic retry or overwrite.');

  await assert.rejects(() => client.create({
    project, localProjectId, creationMode: 'professional'
  }), error => error instanceof ProjectSyncError && error.code === 'invalid_remote_project_metadata');

  let disabledFetches = 0;
  const disabled = createProjectSyncClient({
    enabled: false, auth, serialization, Headers,
    fetch: async () => { disabledFetches++; return response({}); }
  });
  await assert.rejects(() => disabled.list(), error => error.code === 'sync_disabled');
  assert.equal(disabledFetches, 0, 'Disabled sync must not perform network requests.');

  const signedOut = createProjectSyncClient({
    enabled: true, apiBaseUrl: 'https://project.supabase.co/functions/v1/lova-api',
    publishableKey: 'sb_publishable_test',
    auth: { getSession: async () => null }, fetch: fetchImpl, serialization, Headers
  });
  const beforeUnauthenticated = calls.length;
  await assert.rejects(() => signedOut.list(), error => error.code === 'auth_required' && error.status === 401);
  assert.equal(calls.length, beforeUnauthenticated, 'Unauthenticated sync must not call the API.');

  console.log('PASS: LOVA project sync adapter is gated, caller-token-only, serialization-safe, optimistic-concurrency aware, and never auto-retries conflicts.');
}

main().catch(error => { console.error(error); process.exitCode = 1; });
