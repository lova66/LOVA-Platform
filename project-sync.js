(function (root) {
  'use strict';

  const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

  class ProjectSyncError extends Error {
    constructor(code, status, message, currentRow) {
      super(message || code || 'Project sync failed');
      this.name = 'ProjectSyncError';
      this.code = code || 'project_sync_failed';
      this.status = Number.isFinite(status) ? status : 0;
      this.currentRow = currentRow || null;
    }
  }

  function createProjectSyncClient(options) {
    const config = options || {};
    const enabled = config.enabled === true;
    const apiBaseUrl = String(config.apiBaseUrl || '').replace(/\/+$/, '');
    const apiKey = String(config.publishableKey || '');
    const auth = config.auth;
    const fetchImpl = config.fetch || root.fetch;
    const HeadersCtor = config.Headers || root.Headers;
    const serialization = config.serialization || root.LOVA_PROJECT_SERIALIZATION;

    if (typeof fetchImpl !== 'function') throw new Error('Fetch is unavailable');
    if (!HeadersCtor) throw new Error('Headers is unavailable');
    if (!auth || typeof auth.getSession !== 'function') throw new Error('An Auth session provider is required');
    if (!serialization || typeof serialization.toRemoteProjectPayload !== 'function' ||
        typeof serialization.fromRemoteProjectRow !== 'function') {
      throw new Error('The LOVA project serialization adapter is required');
    }
    if (enabled && (!/^https:\/\//i.test(apiBaseUrl) || !apiKey || /service_role|secret/i.test(apiKey))) {
      throw new Error('A valid HTTPS API URL and public publishable key are required');
    }

    function validateRemoteId(remoteId) {
      if (typeof remoteId !== 'string' || !UUID.test(remoteId)) {
        throw new ProjectSyncError('invalid_remote_project_id', 0, 'معرّف المشروع البعيد غير صالح.');
      }
      return remoteId;
    }

    function validateLocalId(localProjectId) {
      if (typeof localProjectId !== 'string' || !localProjectId || localProjectId.length > 128) {
        throw new ProjectSyncError('invalid_local_project_id', 0, 'معرّف المشروع المحلي غير صالح.');
      }
      return localProjectId;
    }

    function validateTimestamp(value) {
      if (typeof value !== 'string' || !value || value.length > 100 || /[\r\n]/.test(value)) {
        throw new ProjectSyncError('expected_updated_at_required', 428, 'يلزم إصدار الحفظ الأخير من الخادم قبل التعديل.');
      }
      return value;
    }

    function payloadFor(input) {
      const values = input || {};
      validateLocalId(values.localProjectId);
      if (!['automatic', 'professional'].includes(values.creationMode) ||
          !Object.prototype.hasOwnProperty.call(values, 'specializationSlug')) {
        throw new ProjectSyncError('invalid_remote_project_metadata', 0, 'يلزم تحديد نمط الإنشاء وربط التخصص صراحةً.');
      }
      return serialization.toRemoteProjectPayload(values.project, values.localProjectId, {
        creationMode: values.creationMode,
        status: 'active',
        specializationSlug: values.specializationSlug,
        wrapperExtensions: values.wrapperExtensions
      });
    }

    async function request(path, method, body, extraHeaders) {
      if (!enabled) throw new ProjectSyncError('sync_disabled', 503, 'مزامنة المشاريع غير مفعّلة في هذه النسخة.');
      const session = await auth.getSession();
      if (!session || typeof session.access_token !== 'string' || !session.access_token) {
        throw new ProjectSyncError('auth_required', 401, 'سجّل الدخول إلى حساب LOVA قبل مزامنة المشاريع.');
      }
      const headers = new HeadersCtor(extraHeaders || {});
      headers.set('Authorization', 'Bearer ' + session.access_token);
      headers.set('apikey', apiKey);
      headers.set('Accept', 'application/json');
      if (body !== undefined) headers.set('Content-Type', 'application/json');
      let response;
      try {
        response = await fetchImpl(apiBaseUrl + path, {
          method: method || 'GET',
          headers,
          ...(body === undefined ? {} : { body: JSON.stringify(body) })
        });
      } catch (_) {
        throw new ProjectSyncError('network_error', 0, 'تعذر الاتصال بخدمة مزامنة المشاريع. بقيت النسخة المحلية كما هي.');
      }
      let payload = {};
      try { payload = await response.json(); } catch (_) {}
      if (!response.ok) {
        const code = typeof payload.error === 'string' ? payload.error
          : typeof payload.code === 'string' ? payload.code : 'project_sync_failed';
        throw new ProjectSyncError(code, response.status, code, payload.current || null);
      }
      return payload;
    }

    function decodeRow(row) {
      try { return serialization.fromRemoteProjectRow(row); }
      catch (_) { throw new ProjectSyncError('invalid_server_project', 502, 'أعاد الخادم بيانات مشروع غير صالحة؛ لم يتم استبدال النسخة المحلية.'); }
    }

    async function list() {
      const payload = await request('/api/v1/projects', 'GET');
      if (!payload || !Array.isArray(payload.items)) {
        throw new ProjectSyncError('invalid_server_response', 502, 'استجابة قائمة المشاريع غير صالحة.');
      }
      return payload.items.map(decodeRow);
    }

    async function get(remoteId) {
      const payload = await request('/api/v1/projects/' + encodeURIComponent(validateRemoteId(remoteId)), 'GET');
      if (!payload || !payload.item) throw new ProjectSyncError('invalid_server_response', 502, 'استجابة المشروع غير صالحة.');
      return decodeRow(payload.item);
    }

    async function create(input) {
      const payload = await request('/api/v1/projects', 'POST', payloadFor(input));
      if (!payload || !payload.item) throw new ProjectSyncError('invalid_server_response', 502, 'استجابة إنشاء المشروع غير صالحة.');
      return { item: decodeRow(payload.item), idempotentReplay: payload.idempotent_replay === true };
    }

    async function save(input) {
      const values = input || {};
      const remoteId = validateRemoteId(values.remoteId);
      const expected = validateTimestamp(values.expectedUpdatedAt);
      const headers = new HeadersCtor({ 'If-Match': expected });
      const payload = await request('/api/v1/projects/' + encodeURIComponent(remoteId) + '/save', 'POST', payloadFor(values), headers);
      if (!payload || !payload.item) throw new ProjectSyncError('invalid_server_response', 502, 'استجابة حفظ المشروع غير صالحة.');
      return decodeRow(payload.item);
    }

    async function archive(input) {
      const values = input || {};
      const remoteId = validateRemoteId(values.remoteId);
      const expected = validateTimestamp(values.expectedUpdatedAt);
      const payload = await request('/api/v1/projects/' + encodeURIComponent(remoteId) + '/archive', 'POST', {
        expected_updated_at: expected
      });
      if (!payload || !payload.item) throw new ProjectSyncError('invalid_server_response', 502, 'استجابة أرشفة المشروع غير صالحة.');
      return decodeRow(payload.item);
    }

    async function remove(input) {
      const values = input || {};
      const remoteId = validateRemoteId(values.remoteId);
      const expected = validateTimestamp(values.expectedUpdatedAt);
      const payload = await request('/api/v1/projects/' + encodeURIComponent(remoteId) + '/delete', 'POST', {
        expected_updated_at: expected
      });
      if (!payload || !payload.item) throw new ProjectSyncError('invalid_server_response', 502, 'استجابة حذف المشروع غير صالحة.');
      return { item: decodeRow(payload.item), alreadyDeleted: payload.already_deleted === true };
    }

    return Object.freeze({ list, get, create, save, archive, remove });
  }

  const api = Object.freeze({ createProjectSyncClient, ProjectSyncError });
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.LOVA_PROJECT_SYNC = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
