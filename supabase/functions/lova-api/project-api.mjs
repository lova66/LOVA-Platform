const PROJECT_SELECT = "id,user_id,specialization_slug,name,description,creation_mode,status,workspace_state,created_at,updated_at";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const MAX_BODY_BYTES = 2 * 1024 * 1024;

export function createProjectApi({ fetchImpl = fetch, getUser, respond, env }) {
  if (typeof getUser !== "function" || typeof respond !== "function" || typeof env !== "function") {
    throw new TypeError("project API dependencies are required");
  }

  const send = (data, status, origin) => respond(data, status, origin);
  const isProjectRoute = route => route === "/api/v1/projects" || /^\/api\/v1\/projects\/[0-9a-f-]{36}(?:\/(?:save|archive|delete))?$/i.test(route);

  async function readBody(req) {
    const length = Number(req.headers.get("Content-Length") || 0);
    if (Number.isFinite(length) && length > MAX_BODY_BYTES) return { error: "payload_too_large" };
    const raw = await req.text();
    if (new TextEncoder().encode(raw).byteLength > MAX_BODY_BYTES) return { error: "payload_too_large" };
    try {
      const value = JSON.parse(raw);
      if (!value || typeof value !== "object" || Array.isArray(value)) return { error: "invalid_json" };
      return { value };
    } catch {
      return { error: "invalid_json" };
    }
  }

  function validWorkspaceState(state) {
    return Boolean(state && typeof state === "object" && !Array.isArray(state) &&
      state.version === 3 && typeof state.local_project_id === "string" &&
      state.local_project_id.length > 0 && state.local_project_id.length <= 128 &&
      state.project && typeof state.project === "object" && !Array.isArray(state.project) &&
      (state.project.id === undefined || state.project.id === state.local_project_id));
  }

  function validateWritable(body, { creating = false } = {}) {
    const allowed = ["name", "description", "creation_mode", "status", "specialization_slug", "workspace_state"];
    if (Object.keys(body).some(key => !allowed.includes(key))) return "unexpected_field";
    const name = typeof body.name === "string" ? body.name.trim() : "";
    if (!name || name.length > 120) return "invalid_name";
    if (typeof body.description !== "string" || body.description.length > 20000) return "invalid_description";
    if (!["automatic", "professional"].includes(body.creation_mode)) return "invalid_creation_mode";
    if (body.status !== "active") return "invalid_status";
    if (!(body.specialization_slug === null ||
      (typeof body.specialization_slug === "string" && body.specialization_slug.length <= 128 && SLUG.test(body.specialization_slug)))) {
      return "invalid_specialization_slug";
    }
    if (!validWorkspaceState(body.workspace_state)) return "invalid_workspace_state";
    return null;
  }

  async function rest(req, user, resource, method = "GET", body = undefined, prefer = undefined) {
    const base = env("SUPABASE_URL");
    const key = env("SUPABASE_ANON_KEY");
    const authorization = req.headers.get("Authorization") || "";
    const token = authorization.startsWith("Bearer ") ? authorization.slice(7).trim() : "";
    if (!base || !key || !token) throw new Error("project_api_unavailable");
    const headers = {
      apikey: key,
      Authorization: "Bearer " + token,
      Accept: "application/json"
    };
    if (body !== undefined) headers["Content-Type"] = "application/json";
    if (prefer) headers.Prefer = prefer;
    const response = await fetchImpl(new URL("/rest/v1/" + resource, base), {
      method, headers,
      ...(body === undefined ? {} : { body: JSON.stringify(body) })
    });
    const text = await response.text();
    let data = null;
    if (text) {
      try { data = JSON.parse(text); } catch { data = null; }
    }
    return { ok: response.ok, status: response.status, data };
  }

  async function ownedRow(req, user, id) {
    const query = new URLSearchParams({
      select: PROJECT_SELECT,
      id: "eq." + id,
      user_id: "eq." + user.id,
      limit: "1"
    });
    const result = await rest(req, user, "lova_projects?" + query.toString());
    if (!result.ok) throw new Error("project_read_failed");
    return Array.isArray(result.data) ? result.data[0] || null : null;
  }

  async function validateSpecialty(req, user, slug) {
    if (slug === null) return true;
    const query = new URLSearchParams({
      select: "slug",
      slug: "eq." + slug,
      is_active: "eq.true",
      limit: "1"
    });
    const result = await rest(req, user, "lova_specializations?" + query.toString());
    if (!result.ok) throw new Error("specialty_lookup_failed");
    return Array.isArray(result.data) && result.data.length === 1;
  }

  async function findLocal(req, user, localId) {
    const query = new URLSearchParams({
      select: PROJECT_SELECT,
      user_id: "eq." + user.id,
      "workspace_state->>local_project_id": "eq." + localId,
      limit: "1"
    });
    const result = await rest(req, user, "lova_projects?" + query.toString());
    if (!result.ok) throw new Error("project_lookup_failed");
    return Array.isArray(result.data) ? result.data[0] || null : null;
  }

  function canonicalJson(value) {
    if (Array.isArray(value)) return "[" + value.map(canonicalJson).join(",") + "]";
    if (value && typeof value === "object") {
      return "{" + Object.keys(value).sort().map(key =>
        JSON.stringify(key) + ":" + canonicalJson(value[key])
      ).join(",") + "}";
    }
    return JSON.stringify(value);
  }

  function isExactCreateReplay(row, body) {
    return Boolean(row &&
      row.name === body.name.trim() &&
      row.description === body.description &&
      row.creation_mode === body.creation_mode &&
      row.status === "active" &&
      row.specialization_slug === body.specialization_slug &&
      canonicalJson(row.workspace_state) === canonicalJson(body.workspace_state));
  }

  async function parseAndValidate(req, origin, creating) {
    const parsed = await readBody(req);
    if (parsed.error) return { response: send({ error: parsed.error }, parsed.error === "payload_too_large" ? 413 : 400, origin) };
    const error = validateWritable(parsed.value, { creating });
    if (error) return { response: send({ error }, 400, origin) };
    return { body: parsed.value };
  }

  async function handle(req, route, origin = "") {
    if (!isProjectRoute(route)) return null;
    if (env("LOVA_PROJECT_API_ENABLED") !== "true") {
      return send({ error: "projects_api_disabled" }, 503, origin);
    }
    const user = await getUser(req);
    if (!user) return send({ error: "unauthorized" }, 401, origin);

    try {
      if (route === "/api/v1/projects" && req.method === "GET") {
        const query = new URLSearchParams({
          select: PROJECT_SELECT,
          user_id: "eq." + user.id,
          status: "neq.deleted",
          order: "updated_at.desc",
          limit: "100"
        });
        const result = await rest(req, user, "lova_projects?" + query.toString());
        if (!result.ok) return send({ error: "projects_unavailable" }, 503, origin);
        return send({ items: Array.isArray(result.data) ? result.data : [] }, 200, origin);
      }

      if (route === "/api/v1/projects" && req.method === "POST") {
        const parsed = await parseAndValidate(req, origin, true);
        if (parsed.response) return parsed.response;
        const body = parsed.body;
        if (!await validateSpecialty(req, user, body.specialization_slug)) {
          return send({ error: "specialization_unavailable" }, 400, origin);
        }
        const localId = body.workspace_state.local_project_id;
        const existing = await findLocal(req, user, localId);
        if (existing) return isExactCreateReplay(existing, body)
          ? send({ item: existing, idempotent_replay: true }, 200, origin)
          : send({ error: "local_project_id_conflict" }, 409, origin);
        const insert = {
          user_id: user.id,
          name: body.name.trim(),
          description: body.description,
          creation_mode: body.creation_mode,
          status: "active",
          specialization_slug: body.specialization_slug,
          workspace_state: body.workspace_state
        };
        const result = await rest(req, user, "lova_projects?select=" + encodeURIComponent(PROJECT_SELECT), "POST", insert, "return=representation");
        if (result.ok && Array.isArray(result.data) && result.data[0]) {
          return send({ item: result.data[0], idempotent_replay: false }, 201, origin);
        }
        // A unique local-ID index is a deployment prerequisite. If concurrent
        // creates race after that index is installed, re-read the winner.
        if (result.status === 409 || result.status === 23505) {
          const winner = await findLocal(req, user, localId);
          if (winner) return isExactCreateReplay(winner, body)
            ? send({ item: winner, idempotent_replay: true }, 200, origin)
            : send({ error: "local_project_id_conflict" }, 409, origin);
          return send({ error: "project_create_conflict" }, 409, origin);
        }
        return send({ error: "project_create_failed" }, result.status >= 400 && result.status < 500 ? result.status : 503, origin);
      }

      const match = route.match(/^\/api\/v1\/projects\/([0-9a-f-]{36})(?:\/(save|archive|delete))?$/i);
      if (!match || !UUID.test(match[1])) return send({ error: "not_found" }, 404, origin);
      const id = match[1];
      const action = match[2] || "read";

      if (req.method === "GET" && action === "read") {
        const item = await ownedRow(req, user, id);
        return item ? send({ item }, 200, origin) : send({ error: "not_found" }, 404, origin);
      }

      if (req.method === "POST" && action === "save") {
        const parsed = await parseAndValidate(req, origin, false);
        if (parsed.response) return parsed.response;
        const expected = req.headers.get("If-Match") || "";
        if (!expected || expected.length > 100 || /[\r\n]/.test(expected)) {
          return send({ error: "expected_updated_at_required" }, 428, origin);
        }
        const body = parsed.body;
        if (!await validateSpecialty(req, user, body.specialization_slug)) {
          return send({ error: "specialization_unavailable" }, 400, origin);
        }
        const query = new URLSearchParams({
          id: "eq." + id,
          user_id: "eq." + user.id,
          updated_at: "eq." + expected,
          status: "neq.deleted",
          select: PROJECT_SELECT
        });
        const patch = {
          name: body.name.trim(),
          description: body.description,
          creation_mode: body.creation_mode,
          specialization_slug: body.specialization_slug,
          workspace_state: body.workspace_state
        };
        const result = await rest(req, user, "lova_projects?" + query.toString(), "PATCH", patch, "return=representation");
        if (result.ok && Array.isArray(result.data) && result.data[0]) {
          return send({ item: result.data[0] }, 200, origin);
        }
        if (result.ok && Array.isArray(result.data) && result.data.length === 0) {
          const current = await ownedRow(req, user, id);
          return current && current.status !== "deleted"
            ? send({ error: "project_version_conflict", current }, 409, origin)
            : send({ error: "not_found" }, 404, origin);
        }
        return send({ error: "project_save_failed" }, result.status >= 400 && result.status < 500 ? result.status : 503, origin);
      }

      if (req.method === "POST" && (action === "archive" || action === "delete")) {
        const parsed = await readBody(req);
        if (parsed.error) return send({ error: parsed.error }, parsed.error === "payload_too_large" ? 413 : 400, origin);
        if (Object.keys(parsed.value).some(key => key !== "expected_updated_at") ||
            typeof parsed.value.expected_updated_at !== "string" ||
            !parsed.value.expected_updated_at || parsed.value.expected_updated_at.length > 100) {
          return send({ error: "expected_updated_at_required" }, 428, origin);
        }
        const current = await ownedRow(req, user, id);
        if (!current) return send({ error: "not_found" }, 404, origin);
        if (current.status === "deleted") {
          return action === "delete"
            ? send({ item: current, already_deleted: true }, 200, origin)
            : send({ error: "not_found" }, 404, origin);
        }
        if (current.updated_at !== parsed.value.expected_updated_at) {
          return send({ error: "project_version_conflict", current }, 409, origin);
        }
        const query = new URLSearchParams({
          id: "eq." + id,
          user_id: "eq." + user.id,
          updated_at: "eq." + parsed.value.expected_updated_at,
          status: "neq.deleted",
          select: PROJECT_SELECT
        });
        const result = await rest(req, user, "lova_projects?" + query.toString(), "PATCH", {
          status: action === "archive" ? "archived" : "deleted"
        }, "return=representation");
        if (result.ok && Array.isArray(result.data) && result.data[0]) {
          return send({ item: result.data[0] }, 200, origin);
        }
        if (result.ok && Array.isArray(result.data) && result.data.length === 0) {
          const current = await ownedRow(req, user, id);
          return current && current.status !== "deleted"
            ? send({ error: "project_version_conflict", current }, 409, origin)
            : (action === "delete" && current
              ? send({ item: current, already_deleted: true }, 200, origin)
              : send({ error: "not_found" }, 404, origin));
        }
        return send({ error: "project_status_update_failed" }, result.status >= 400 && result.status < 500 ? result.status : 503, origin);
      }

      return send({ error: "method_not_allowed" }, 405, origin);
    } catch {
      return send({ error: "project_api_unavailable" }, 503, origin);
    }
  }

  return handle;
}
