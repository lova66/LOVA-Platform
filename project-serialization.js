(function (root) {
  'use strict';

  const ENVELOPE_VERSION = 1;
  const RESERVED = new Set(['schemaVersion', 'name', 'specialty', 'program', 'items', 'zoom', 'savedAt', 'extensions']);

  function assertJsonSafe(value, seen) {
    if (value === null || typeof value === 'string' || typeof value === 'boolean') return;
    if (typeof value === 'number') {
      if (!Number.isFinite(value)) throw new Error('non-finite JSON number');
      return;
    }
    if (typeof value !== 'object') throw new Error('non-JSON value');
    const visited = seen || new Set();
    if (visited.has(value)) throw new Error('cyclic JSON value');
    if (Object.getOwnPropertySymbols(value).length) throw new Error('symbol keys are not JSON-safe');
    visited.add(value);
    for (const key of Object.keys(value)) assertJsonSafe(value[key], visited);
    visited.delete(value);
  }

  function cloneJson(value, message) {
    let encoded;
    try {
      assertJsonSafe(value);
      encoded = JSON.stringify(value);
    } catch (_) {
      throw new Error(message || 'project is not JSON-safe');
    }
    if (typeof encoded !== 'string') throw new Error(message || 'project is not JSON-safe');
    try { return JSON.parse(encoded); } catch (_) { throw new Error(message || 'project is not JSON-safe'); }
  }

  function normalizeItem(item, fallbackColor) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) throw new Error('invalid project item');
    const numeric = ['x', 'y', 'w', 'h'].map(key => Number(item[key]));
    if (!numeric.every(Number.isFinite) ||
        Math.abs(numeric[0]) > 100000 || Math.abs(numeric[1]) > 100000 ||
        numeric[2] <= 0 || numeric[3] <= 0 ||
        numeric[2] > 100000 || numeric[3] > 100000 ||
        typeof item.name !== 'string' || item.name.length > 120) {
      throw new Error('invalid project geometry');
    }

    // Keep every imported program-specific field (including nested metadata).
    // Only the shared workspace geometry and display fields are normalized.
    return {
      ...item,
      x: numeric[0],
      y: numeric[1],
      w: numeric[2],
      h: numeric[3],
      name: item.name,
      color: typeof item.color === 'string' && /^#[0-9a-f]{6}$/i.test(item.color)
        ? item.color
        : fallbackColor,
      kind: typeof item.kind === 'string' && /^[a-z][a-z0-9-]{0,63}$/.test(item.kind)
        ? item.kind
        : 'brand'
    };
  }

  function importProject(data, fallbackName, fallbackColor) {
    if (!data || typeof data !== 'object' || Array.isArray(data) ||
        !Array.isArray(data.items) || data.items.length > 10000) {
      throw new Error('invalid project file');
    }
    const items = data.items.map(item => normalizeItem(item, fallbackColor));
    const zoomValue = Number(data.zoom) || 1;
    return {
      items,
      specialty: String(data.specialty || ''),
      program: String(data.program || ''),
      zoom: Math.min(2.2, Math.max(0.55, zoomValue)),
      name: String(data.name || fallbackName || 'مشروع دون اسم')
    };
  }

  // Versioned transport is additive: local project records and their IDs are untouched.
  function toTransportEnvelope(project) {
    if (!project || typeof project !== 'object' || Array.isArray(project) ||
        !Array.isArray(project.items) || project.items.length > 10000 ||
        typeof project.name !== 'string' ||
        typeof project.specialty !== 'string' ||
        typeof project.program !== 'string' ||
        !Number.isFinite(project.zoom) ||
        (project.savedAt !== undefined && typeof project.savedAt !== 'string')) {
      throw new Error('invalid project transport payload');
    }

    const snapshot = cloneJson(project, 'project contains non-JSON data');
    const topLevelExtensions = {};
    for (const [key, value] of Object.entries(snapshot)) {
      if (!RESERVED.has(key)) topLevelExtensions[key] = value;
    }

    return {
      schemaVersion: ENVELOPE_VERSION,
      name: snapshot.name,
      specialty: snapshot.specialty,
      program: snapshot.program,
      items: snapshot.items,
      zoom: snapshot.zoom,
      savedAt: snapshot.savedAt === undefined ? null : snapshot.savedAt,
      extensions: {
        topLevel: cloneJson(topLevelExtensions, 'project top-level extensions are not JSON-safe'),
        projectPresent: Object.prototype.hasOwnProperty.call(snapshot, 'extensions'),
        project: Object.prototype.hasOwnProperty.call(snapshot, 'extensions')
          ? cloneJson(snapshot.extensions, 'project extensions are not JSON-safe')
          : null
      }
    };
  }

  function removeProjectFromCollection(collection, projectId) {
    if (!collection || typeof collection !== 'object' || Array.isArray(collection) ||
        typeof projectId !== 'string' || !projectId) {
      throw new Error('invalid project collection deletion request');
    }
    const projects = {};
    for (const [id, project] of Object.entries(collection)) {
      if (id !== projectId) projects[id] = project;
    }
    const latestEntry = Object.entries(projects)
      .sort((a, b) => (b[1]?.savedAt || '').localeCompare(a[1]?.savedAt || ''))[0];
    return {
      projects,
      latestProject: latestEntry ? latestEntry[1] : null
    };
  }

  // Full workspace state is distinct from the lightweight JSON export envelope above.
  // Read legacy v2 records losslessly; write the next wrapper version without parsing
  // program fields such as drawing that may intentionally be stored as strings.
  function toWorkspaceState(project, localProjectId, wrapperExtensions) {
    if (!project || typeof project !== 'object' || Array.isArray(project) ||
        typeof localProjectId !== 'string' || !localProjectId || localProjectId.length > 128) {
      throw new Error('invalid workspace state payload');
    }
    const snapshot = cloneJson(project, 'workspace project is not JSON-safe');
    if (snapshot.id !== undefined && snapshot.id !== localProjectId) {
      throw new Error('workspace local project ID mismatch');
    }
    const extras = cloneJson(wrapperExtensions || {}, 'workspace wrapper extensions are not JSON-safe');
    if (!extras || typeof extras !== 'object' || Array.isArray(extras) ||
        ['version', 'local_project_id', 'project'].some(key => Object.prototype.hasOwnProperty.call(extras, key))) {
      throw new Error('invalid workspace wrapper extensions');
    }
    return {
      ...extras,
      version: 3,
      local_project_id: localProjectId,
      project: snapshot
    };
  }

  // Build only the caller-writable columns. Identity, ownership and timestamps
  // are always assigned by the authenticated server/database, never by this adapter.
  function toRemoteProjectPayload(project, localProjectId, options) {
    if (!options || typeof options !== 'object' || Array.isArray(options) ||
        !['automatic', 'professional'].includes(options.creationMode) ||
        !['active', 'archived', 'deleted'].includes(options.status) ||
        !Object.prototype.hasOwnProperty.call(options, 'specializationSlug')) {
      throw new Error('invalid remote project metadata');
    }
    const snapshot = cloneJson(project, 'workspace project is not JSON-safe');
    const name = typeof snapshot.name === 'string' ? snapshot.name.trim() : '';
    const description = snapshot.description === undefined ? '' : snapshot.description;
    const slug = options.specializationSlug;
    if (!name || name.length > 120 || typeof description !== 'string' ||
        !(slug === null || (typeof slug === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) && slug.length <= 128))) {
      throw new Error('invalid remote project fields');
    }
    return {
      name,
      description,
      creation_mode: options.creationMode,
      status: options.status,
      specialization_slug: slug,
      workspace_state: toWorkspaceState(snapshot, localProjectId, options.wrapperExtensions)
    };
  }

  function fromRemoteProjectRow(row) {
    if (!row || typeof row !== 'object' || Array.isArray(row) ||
        typeof row.id !== 'string' || !row.id ||
        typeof row.updated_at !== 'string' || !row.updated_at ||
        typeof row.name !== 'string' || !row.name ||
        typeof row.description !== 'string' ||
        !['automatic', 'professional'].includes(row.creation_mode) ||
        !['active', 'archived', 'deleted'].includes(row.status) ||
        !(row.specialization_slug === null || typeof row.specialization_slug === 'string')) {
      throw new Error('invalid remote project row');
    }
    const decoded = fromWorkspaceState(row.workspace_state);
    return {
      remoteId: row.id,
      updatedAt: row.updated_at,
      name: row.name,
      description: row.description,
      creationMode: row.creation_mode,
      status: row.status,
      specializationSlug: row.specialization_slug,
      localProjectId: decoded.localProjectId,
      project: decoded.project,
      wrapperExtensions: decoded.wrapperExtensions
    };
  }

  function fromWorkspaceState(state) {
    if (!state || typeof state !== 'object' || Array.isArray(state) ||
        ![2, 3].includes(state.version) ||
        typeof state.local_project_id !== 'string' || !state.local_project_id ||
        state.local_project_id.length > 128 ||
        !state.project || typeof state.project !== 'object' || Array.isArray(state.project)) {
      throw new Error('unsupported or invalid workspace state');
    }
    const project = cloneJson(state.project, 'workspace project is not JSON-safe');
    if (project.id !== undefined && project.id !== state.local_project_id) {
      throw new Error('workspace local project ID mismatch');
    }
    const wrapperExtensions = {};
    for (const [key, value] of Object.entries(state)) {
      if (!['version', 'local_project_id', 'project'].includes(key)) wrapperExtensions[key] = value;
    }
    return {
      sourceVersion: state.version,
      localProjectId: state.local_project_id,
      project,
      wrapperExtensions: cloneJson(wrapperExtensions, 'workspace wrapper extensions are not JSON-safe')
    };
  }

  function fromTransportEnvelope(envelope) {
    if (!envelope || typeof envelope !== 'object' || Array.isArray(envelope) ||
        envelope.schemaVersion !== ENVELOPE_VERSION ||
        !Array.isArray(envelope.items) || envelope.items.length > 10000 ||
        typeof envelope.name !== 'string' ||
        typeof envelope.specialty !== 'string' ||
        typeof envelope.program !== 'string' ||
        !Number.isFinite(envelope.zoom) ||
        !(envelope.savedAt === null || typeof envelope.savedAt === 'string') ||
        !envelope.extensions || typeof envelope.extensions !== 'object' ||
        Array.isArray(envelope.extensions) ||
        !envelope.extensions.topLevel || typeof envelope.extensions.topLevel !== 'object' ||
        Array.isArray(envelope.extensions.topLevel) ||
        typeof envelope.extensions.projectPresent !== 'boolean') {
      throw new Error('unsupported or invalid project transport envelope');
    }

    const extensions = cloneJson(envelope.extensions.topLevel, 'project top-level extensions are not JSON-safe');
    for (const key of Object.keys(extensions)) {
      if (RESERVED.has(key)) throw new Error('project extension shadows a reserved field');
    }
    const restored = {
      ...extensions,
      name: envelope.name,
      specialty: envelope.specialty,
      program: envelope.program,
      items: cloneJson(envelope.items, 'project items are not JSON-safe'),
      zoom: envelope.zoom,
      ...(envelope.savedAt === null ? {} : { savedAt: envelope.savedAt })
    };
    if (envelope.extensions.projectPresent) {
      restored.extensions = cloneJson(envelope.extensions.project, 'project extensions are not JSON-safe');
    }
    return restored;
  }

  root.LOVA_PROJECT_SERIALIZATION = Object.freeze({
    importProject,
    removeProjectFromCollection,
    toTransportEnvelope,
    fromTransportEnvelope,
    toWorkspaceState,
    fromWorkspaceState,
    toRemoteProjectPayload,
    fromRemoteProjectRow
  });
})(window);
