import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createProjectApi } from "../supabase/functions/lova-api/project-api.mjs";

const edgeSource = readFileSync(new URL("../supabase/functions/lova-api/index.ts", import.meta.url), "utf8");
assert(edgeSource.includes('import { createProjectApi } from "./project-api.mjs";'), "Edge Function must import the isolated project API module");
assert(edgeSource.includes("const handleProjectApi = createProjectApi({"), "Edge Function must instantiate the project API handler");
assert(edgeSource.includes("env: (name: string) => Deno.env.get(name)"), "Edge Function must read the feature gate from server environment only");
assert(edgeSource.includes("const projectResponse = await handleProjectApi(req, route, origin);"), "Edge Function must dispatch project routes");
assert(!readFileSync(new URL("../supabase/functions/lova-api/project-api.mjs", import.meta.url), "utf8").includes("SUPABASE_SERVICE_ROLE_KEY"), "Project API module must not reference the service-role key");

const rows = [];
const requests = [];
let nextId = 1;
let versionSnapshots = 0;
const now = () => new Date(Date.UTC(2026, 11, 24, 0, 0, nextId++)).toISOString();
const users = {
  "token-a": { id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", email: "a@example.test" },
  "token-b": { id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb", email: "b@example.test" }
};

async function fakeFetch(input, init = {}) {
  const url = new URL(String(input));
  const headers = new Headers(init.headers || {});
  requests.push({ url, init, headers });
  assert.equal(headers.get("apikey"), "public-anon-key", "project REST must use only the public anon key");
  assert.match(headers.get("Authorization") || "", /^Bearer token-[ab]$/, "project REST must forward the verified caller token");
  assert.notEqual(headers.get("Authorization"), "Bearer service-role-secret", "service role must never be used for user project CRUD");

  if (url.pathname.endsWith("/lova_specializations")) {
    const slug = url.searchParams.get("slug")?.slice(3);
    return Response.json(slug === "architecture" ? [{ slug }] : []);
  }
  if (!url.pathname.endsWith("/lova_projects")) return Response.json({ message: "missing" }, { status: 404 });

  const method = init.method || "GET";
  if (method === "GET") {
    let found = rows.filter(row => row.user_id === url.searchParams.get("user_id")?.slice(3));
    const id = url.searchParams.get("id");
    if (id) found = found.filter(row => row.id === id.slice(3));
    const localId = url.searchParams.get("workspace_state->>local_project_id");
    if (localId) found = found.filter(row => row.workspace_state.local_project_id === localId.slice(3));
    if (url.searchParams.get("status") === "neq.deleted") found = found.filter(row => row.status !== "deleted");
    const limit = Number(url.searchParams.get("limit") || 100);
    return Response.json(found.slice(0, limit));
  }
  if (method === "POST") {
    const body = JSON.parse(init.body);
    const duplicate = rows.find(row => row.user_id === body.user_id &&
      row.workspace_state.local_project_id === body.workspace_state.local_project_id);
    if (duplicate) return Response.json({ code: "23505" }, { status: 409 });
    const row = { ...body, id: "00000000-0000-4000-8000-" + String(nextId++).padStart(12, "0"), created_at: now(), updated_at: now() };
    rows.push(row);
    return Response.json([row], { status: 201 });
  }
  if (method === "PATCH") {
    const userId = url.searchParams.get("user_id")?.slice(3);
    const id = url.searchParams.get("id")?.slice(3);
    const expected = url.searchParams.get("updated_at")?.slice(3);
    const statusFilter = url.searchParams.get("status");
    const row = rows.find(item => item.user_id === userId && item.id === id &&
      item.updated_at === expected && (!statusFilter || (statusFilter === "neq.deleted" && item.status !== "deleted")));
    if (!row) return Response.json([]);
    const patch = JSON.parse(init.body);
    versionSnapshots++;
    Object.assign(row, patch, { updated_at: now() });
    return Response.json([row]);
  }
  return Response.json({ message: "method" }, { status: 405 });
}

const handler = createProjectApi({
  fetchImpl: fakeFetch,
  getUser: async req => users[(req.headers.get("Authorization") || "").replace(/^Bearer /, "")] || null,
  respond: (data, status = 200) => Response.json(data, { status }),
  env: name => ({
    SUPABASE_URL: "https://example.supabase.co",
    SUPABASE_ANON_KEY: "public-anon-key",
    LOVA_PROJECT_API_ENABLED: "true"
  })[name] || ""
});

async function call(route, { method = "GET", token = "token-a", body, headers = {} } = {}) {
  const request = new Request("https://edge.example" + route, {
    method,
    headers: {
      ...(token ? { Authorization: "Bearer " + token } : {}),
      ...(body === undefined ? {} : { "Content-Type": "application/json" }),
      ...headers
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) })
  });
  const response = await handler(request, route, "https://lova66.github.io");
  assert(response instanceof Response, "recognized project route must return a Response");
  return { status: response.status, data: await response.json() };
}

const disabledHandler = createProjectApi({
  fetchImpl: fakeFetch,
  getUser: async () => users["token-a"],
  respond: (data, status = 200) => Response.json(data, { status }),
  env: name => ({ SUPABASE_URL: "https://example.supabase.co", SUPABASE_ANON_KEY: "public-anon-key" })[name] || ""
});
const disabledResponse = await disabledHandler(
  new Request("https://edge.example/api/v1/projects", { headers: { Authorization: "Bearer token-a" } }),
  "/api/v1/projects"
);
assert.equal(disabledResponse.status, 503, "project API must remain disabled unless the explicit feature flag is enabled");

const project = {
  name: "Architecture test project",
  description: "round trip",
  creation_mode: "professional",
  status: "active",
  specialization_slug: "architecture",
  workspace_state: {
    version: 3,
    local_project_id: "local-project-a",
    project: {
      name: "Architecture test project",
      specialty: "الهندسة المعمارية",
      program: "CAD",
      items: [{ x: 1, y: 2, w: 3, h: 4, kind: "arch-wall", cad: { area: 12 } }],
      zoom: 1.25,
      savedAt: "2026-12-24T00:00:00.000Z"
    }
  }
};

const unauth = await call("/api/v1/projects", { token: null });
assert.equal(unauth.status, 401, "missing authentication must be rejected");

const injectedOwner = await call("/api/v1/projects", {
  method: "POST",
  body: { ...project, user_id: users["token-b"].id }
});
assert.equal(injectedOwner.status, 400, "client-supplied owner ID must be rejected");

const created = await call("/api/v1/projects", { method: "POST", body: project });
assert.equal(created.status, 201);
const row = created.data.item;
assert.equal(row.user_id, users["token-a"].id, "server derives owner from verified auth user");
assert.equal(row.workspace_state.local_project_id, "local-project-a");
assert.equal(created.data.idempotent_replay, false);

// PostgreSQL JSONB may return object keys in a different order than the original request.
row.workspace_state = {
  project: {
    savedAt: project.workspace_state.project.savedAt,
    zoom: project.workspace_state.project.zoom,
    items: project.workspace_state.project.items,
    program: project.workspace_state.project.program,
    specialty: project.workspace_state.project.specialty,
    name: project.workspace_state.project.name
  },
  local_project_id: project.workspace_state.local_project_id,
  version: project.workspace_state.version
};
const replay = await call("/api/v1/projects", { method: "POST", body: project });
assert.equal(replay.status, 200, "retry of the same local project must not create another row");
assert.equal(replay.data.item.id, row.id);
assert.equal(replay.data.idempotent_replay, true);
assert.equal(rows.length, 1, "idempotent retry must leave one remote row");
const mismatchedReplay = await call("/api/v1/projects", {
  method: "POST",
  body: { ...project, name: "Different payload with same local ID" }
});
assert.equal(mismatchedReplay.status, 409, "same local ID with different content must not be silently treated as a successful retry");
assert.equal(mismatchedReplay.data.error, "local_project_id_conflict");
assert.equal(rows.length, 1, "mismatched retry must not create another remote row");

const listA = await call("/api/v1/projects");
assert.equal(listA.status, 200);
assert.equal(listA.data.items.length, 1);
const readB = await call("/api/v1/projects/" + row.id, { token: "token-b" });
assert.equal(readB.status, 404, "another user must not read a project by known UUID");

const changed = {
  ...project,
  name: "Architecture revised",
  workspace_state: {
    ...project.workspace_state,
    project: { ...project.workspace_state.project, name: "Architecture revised" }
  }
};
const saved = await call("/api/v1/projects/" + row.id + "/save", {
  method: "POST",
  body: changed,
  headers: { "If-Match": row.updated_at }
});
assert.equal(saved.status, 200, "matching updated_at must allow save");
assert.equal(saved.data.item.name, "Architecture revised");
assert.equal(versionSnapshots, 1, "successful save is expected to pass through the database version trigger");

const stale = await call("/api/v1/projects/" + row.id + "/save", {
  method: "POST",
  body: project,
  headers: { "If-Match": row.updated_at }
});
assert.equal(stale.status, 409, "stale updated_at must return a conflict");
assert.equal(stale.data.error, "project_version_conflict");

const otherUserList = await call("/api/v1/projects", { token: "token-b" });
assert.equal(otherUserList.status, 200);
assert.equal(otherUserList.data.items.length, 0, "list must be scoped to verified caller");

const latest = saved.data.item;
const archived = await call("/api/v1/projects/" + row.id + "/archive", {
  method: "POST",
  body: { expected_updated_at: latest.updated_at }
});
assert.equal(archived.status, 200);
assert.equal(archived.data.item.status, "archived");

const deleted = await call("/api/v1/projects/" + row.id + "/delete", {
  method: "POST",
  body: { expected_updated_at: archived.data.item.updated_at }
});
assert.equal(deleted.status, 200);
assert.equal(deleted.data.item.status, "deleted");
const deleteReplay = await call("/api/v1/projects/" + row.id + "/delete", {
  method: "POST",
  body: { expected_updated_at: deleted.data.item.updated_at }
});
assert.equal(deleteReplay.status, 200, "repeated soft-delete must be idempotent");
assert.equal(deleteReplay.data.already_deleted, true);
const archiveDeleted = await call("/api/v1/projects/" + row.id + "/archive", {
  method: "POST",
  body: { expected_updated_at: deleted.data.item.updated_at }
});
assert.equal(archiveDeleted.status, 404, "archive must not revive a soft-deleted project");
const saveDeleted = await call("/api/v1/projects/" + row.id + "/save", {
  method: "POST",
  body: changed,
  headers: { "If-Match": deleted.data.item.updated_at }
});
assert.equal(saveDeleted.status, 404, "save must not revive a soft-deleted project");
const afterDeleteList = await call("/api/v1/projects");
assert.equal(afterDeleteList.data.items.length, 0, "soft-deleted project must leave active list");

// Two simultaneous create requests with the same per-user local ID must converge on one row.
const concurrentProject = {
  ...project,
  name: "Concurrent create test",
  workspace_state: {
    ...project.workspace_state,
    local_project_id: "local-project-concurrent",
    project: { ...project.workspace_state.project, name: "Concurrent create test" }
  }
};
const concurrentCreates = await Promise.all([
  call("/api/v1/projects", { method: "POST", body: concurrentProject }),
  call("/api/v1/projects", { method: "POST", body: concurrentProject })
]);
assert.deepEqual(concurrentCreates.map(result => result.status).sort(), [200, 201]);
assert.equal(concurrentCreates[0].data.item.id, concurrentCreates[1].data.item.id);
assert.equal(rows.filter(item => item.workspace_state.local_project_id === "local-project-concurrent").length, 1,
  "concurrent create retries must converge to one remote row");

assert(requests.every(item => item.headers.get("apikey") === "public-anon-key"));
console.log("PASS: RLS-first project API auth, owner derivation, retry replay, cross-user isolation, optimistic concurrency, version-trigger path, archive and soft-delete.");
