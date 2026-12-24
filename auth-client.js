(function (root) {
  'use strict';

  const DEFAULT_STORAGE_KEY = 'lova-auth-v1';
  const DEFAULT_REFRESH_MARGIN_SECONDS = 60;

  function createAuthClient(options) {
    const config = options || {};
    const baseUrl = String(config.url || '').replace(/\/+$/, '');
    const apiKey = String(config.publishableKey || '');
    const storage = config.storage || root.localStorage;
    const fetchImpl = config.fetch || root.fetch;
    const cryptoImpl = config.crypto || root.crypto;
    const now = typeof config.now === 'function' ? config.now : () => Date.now();
    const storageKey = config.storageKey || DEFAULT_STORAGE_KEY;
    const verifierKey = storageKey + '-pkce-verifier';
    const verifierTypeKey = verifierKey + '-type';
    const refreshMargin = Number.isFinite(config.refreshMarginSeconds)
      ? Math.max(0, config.refreshMarginSeconds)
      : DEFAULT_REFRESH_MARGIN_SECONDS;
    const listeners = new Set();
    let refreshPromise = null;
    let session = readSession();

    if (!baseUrl || !/^https:\/\//i.test(baseUrl)) throw new Error('A valid HTTPS Supabase project URL is required');
    if (!apiKey || /service_role|secret/i.test(apiKey)) throw new Error('A public Supabase publishable key is required');
    if (!storage || typeof storage.getItem !== 'function' ||
        typeof storage.setItem !== 'function' || typeof storage.removeItem !== 'function') {
      throw new Error('A compatible session storage adapter is required');
    }
    if (typeof fetchImpl !== 'function') throw new Error('Fetch is unavailable');

    function readSession() {
      try {
        const raw = storage.getItem(storageKey);
        if (!raw) return null;
        const value = JSON.parse(raw);
        if (!value || typeof value !== 'object' ||
            typeof value.access_token !== 'string' || !value.access_token ||
            typeof value.refresh_token !== 'string' || !value.refresh_token ||
            !Number.isFinite(Number(value.expires_at))) return null;
        return value;
      } catch (_) {
        return null;
      }
    }

    function persist(next) {
      if (!next || typeof next.access_token !== 'string' ||
          typeof next.refresh_token !== 'string') throw new Error('Auth server returned an invalid session');
      const expiresIn = Number(next.expires_in);
      const expiresAt = Number.isFinite(Number(next.expires_at))
        ? Number(next.expires_at)
        : Math.floor(now() / 1000) + (Number.isFinite(expiresIn) ? expiresIn : 3600);
      session = {
        access_token: next.access_token,
        refresh_token: next.refresh_token,
        token_type: typeof next.token_type === 'string' ? next.token_type : 'bearer',
        expires_in: Number.isFinite(expiresIn) ? expiresIn : Math.max(0, expiresAt - Math.floor(now() / 1000)),
        expires_at: expiresAt,
        user: next.user && typeof next.user === 'object' ? next.user : null
      };
      storage.setItem(storageKey, JSON.stringify(session));
      emit('SESSION_CHANGED', session);
      return session;
    }

    function clear() {
      session = null;
      storage.removeItem(storageKey);
      emit('SIGNED_OUT', null);
    }

    function emit(event, value) {
      for (const listener of listeners) {
        try { listener(event, value); } catch (_) { /* Listener errors must not break auth state. */ }
      }
    }

    async function request(path, init, bearer) {
      const headers = new Headers(init && init.headers ? init.headers : {});
      headers.set('apikey', apiKey);
      headers.set('Accept', 'application/json');
      if (bearer) headers.set('Authorization', 'Bearer ' + bearer);
      else headers.set('Authorization', 'Bearer ' + apiKey);
      if (init && init.body !== undefined) headers.set('Content-Type', 'application/json');
      let response;
      try {
        response = await fetchImpl(baseUrl + '/auth/v1' + path, { ...init, headers });
      } catch (_) {
        throw new Error('تعذر الاتصال بخدمة الحسابات. تحقق من اتصال الإنترنت وحاول مجدداً.');
      }
      let payload = {};
      try { payload = await response.json(); } catch (_) {}
      if (!response.ok) {
        const message = payload.msg || payload.message || payload.error_description || payload.error;
        const error = new Error(typeof message === 'string' ? message : 'Auth request failed (' + response.status + ')');
        error.status = response.status;
        error.code = typeof payload.code === 'string' ? payload.code : null;
        throw error;
      }
      return payload;
    }

    function validateCredentials(email, password) {
      if (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        throw new Error('أدخل بريداً إلكترونياً صالحاً.');
      }
      if (typeof password !== 'string' || password.length < 8) {
        throw new Error('يجب ألا تقل كلمة المرور عن 8 أحرف.');
      }
    }

    async function createPkceChallenge(flowType) {
      if (!cryptoImpl || !cryptoImpl.subtle || typeof cryptoImpl.getRandomValues !== 'function') {
        throw new Error('متصفحك لا يدعم التحقق الآمن PKCE. استخدم متصفحاً حديثاً عبر HTTPS.');
      }
      const random = new Uint8Array(32);
      cryptoImpl.getRandomValues(random);
      const verifier = Array.from(random, value => value.toString(16).padStart(2, '0')).join('');
      const digest = await cryptoImpl.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
      let binary = '';
      for (const byte of new Uint8Array(digest)) binary += String.fromCharCode(byte);
      if (typeof root.btoa !== 'function') throw new Error('متصفحك لا يدعم ترميز PKCE المطلوب.');
      const challenge = root.btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
      storage.setItem(verifierKey, verifier);
      storage.setItem(verifierTypeKey, flowType || 'session');
      return challenge;
    }

    function clearPkceVerifier() {
      storage.removeItem(verifierKey);
      storage.removeItem(verifierTypeKey);
    }

    function redirectPath(path, redirectTo) {
      return redirectTo ? path + '?redirect_to=' + encodeURIComponent(redirectTo) : path;
    }

    function pkceBody(values, challenge) {
      return { ...values, code_challenge: challenge, code_challenge_method: 's256' };
    }

    async function signUp(input) {
      const values = input || {};
      validateCredentials(values.email, values.password);
      const challenge = await createPkceChallenge('signup');
      try {
        const result = await request(redirectPath('/signup', values.emailRedirectTo), {
          method: 'POST',
          body: JSON.stringify(pkceBody({
            email: values.email.trim(),
            password: values.password,
            data: values.metadata && typeof values.metadata === 'object' ? values.metadata : {}
          }, challenge))
        });
        if (result.access_token && result.refresh_token) {
          clearPkceVerifier();
          persist(result);
        }
        return { user: result.user || null, session: session, needsEmailConfirmation: !result.access_token };
      } catch (error) {
        clearPkceVerifier();
        throw error;
      }
    }

    async function signInWithPassword(input) {
      const values = input || {};
      validateCredentials(values.email, values.password);
      const result = await request('/token?grant_type=password', {
        method: 'POST',
        body: JSON.stringify({ email: values.email.trim(), password: values.password })
      });
      const next = persist(result);
      emit('SIGNED_IN', next);
      return { user: next.user, session: next };
    }

    async function refreshSession() {
      if (refreshPromise) return refreshPromise;
      if (!session || !session.refresh_token) return null;
      const previousRefreshToken = session.refresh_token;
      refreshPromise = (async () => {
        try {
          const result = await request('/token?grant_type=refresh_token', {
            method: 'POST',
            body: JSON.stringify({ refresh_token: previousRefreshToken })
          });
          const next = persist(result);
          emit('TOKEN_REFRESHED', next);
          return next;
        } catch (error) {
          if (error.status === 400 || error.status === 401) clear();
          throw error;
        } finally {
          refreshPromise = null;
        }
      })();
      return refreshPromise;
    }

    async function getSession() {
      if (!session) return null;
      const nowSeconds = Math.floor(now() / 1000);
      if (session.expires_at <= nowSeconds + refreshMargin) return refreshSession();
      return session;
    }

    async function getUser() {
      const active = await getSession();
      if (!active) return null;
      const result = await request('/user', { method: 'GET' }, active.access_token);
      if (!result || typeof result.id !== 'string') throw new Error('Auth server returned an invalid user');
      session = { ...active, user: result };
      storage.setItem(storageKey, JSON.stringify(session));
      return result;
    }

    async function signOut() {
      const active = await getSession();
      try {
        if (active) await request('/logout?scope=local', { method: 'POST' }, active.access_token);
      } finally {
        clear();
        clearPkceVerifier();
      }
      return true;
    }

    async function resetPasswordForEmail(email, redirectTo) {
      if (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        throw new Error('أدخل بريداً إلكترونياً صالحاً.');
      }
      const challenge = await createPkceChallenge('recovery');
      try {
        await request(redirectPath('/recover', redirectTo), {
          method: 'POST',
          body: JSON.stringify(pkceBody({ email: email.trim() }, challenge))
        });
      } catch (error) {
        clearPkceVerifier();
        throw error;
      }
      return true;
    }

    async function updatePassword(password) {
      if (typeof password !== 'string' || password.length < 8) throw new Error('يجب ألا تقل كلمة المرور عن 8 أحرف.');
      const active = await getSession();
      if (!active) throw new Error('انتهت جلسة الاسترداد. افتح رابط الاسترداد من بريدك مجدداً.');
      const result = await request('/user', {
        method: 'PUT',
        body: JSON.stringify({ password })
      }, active.access_token);
      session = { ...active, user: result };
      storage.setItem(storageKey, JSON.stringify(session));
      clearPkceVerifier();
      return result;
    }

    function onAuthStateChange(callback) {
      if (typeof callback !== 'function') throw new Error('Auth listener must be a function');
      listeners.add(callback);
      try { callback('INITIAL_SESSION', session); } catch (_) {}
      return { data: { subscription: { unsubscribe: () => listeners.delete(callback) } } };
    }

    function cleanCallbackAddress(url) {
      if (!root.history || !root.location || typeof root.history.replaceState !== 'function') return;
      ['code', 'error', 'error_code', 'error_description', 'type'].forEach(key => url.searchParams.delete(key));
      const clean = url.pathname + (url.searchParams.toString() ? '?' + url.searchParams.toString() : '');
      root.history.replaceState(root.history.state, '', clean);
    }

    async function handleAuthCallback(input) {
      const source = typeof input === 'string' ? input : '';
      const fallback = (root.location && root.location.origin ? root.location.origin : baseUrl) + '/';
      const currentUrl = root.location && root.location.href ? root.location.href : fallback;
      let url;
      try { url = new URL(source || currentUrl, source.startsWith('#') ? currentUrl : fallback); }
      catch (_) { url = new URL(fallback); }
      if (root.location && root.location.origin && url.origin !== root.location.origin) {
        throw new Error('رابط العودة للمصادقة ليس من نطاق LOVA الحالي.');
      }
      const fragment = url.hash.startsWith('#') ? url.hash.slice(1) : url.hash;
      const params = new URLSearchParams(fragment);
      const callbackError = url.searchParams.get('error_description') ||
        url.searchParams.get('error') || url.searchParams.get('error_code') ||
        params.get('error_description') || params.get('error') || params.get('error_code');
      if (callbackError) {
        clearPkceVerifier();
        cleanCallbackAddress(url);
        throw new Error(callbackError.slice(0, 500));
      }
      const code = url.searchParams.get('code');
      if (code) {
        const verifier = storage.getItem(verifierKey);
        if (!verifier) {
          cleanCallbackAddress(url);
          throw new Error('انتهت صلاحية التحقق من رابط البريد أو فُتح على جهاز آخر. اطلب رابطاً جديداً.');
        }
        try {
          const result = await request('/token?grant_type=pkce', {
            method: 'POST',
            body: JSON.stringify({ auth_code: code, code_verifier: verifier })
          });
          const type = url.searchParams.get('type') || storage.getItem(verifierTypeKey) || 'session';
          const next = persist(result);
          clearPkceVerifier();
          cleanCallbackAddress(url);
          emit(type === 'recovery' ? 'PASSWORD_RECOVERY' : 'SIGNED_IN', next);
          return { type, session: next };
        } catch (error) {
          clearPkceVerifier();
          cleanCallbackAddress(url);
          throw error;
        }
      }
      const accessToken = params.get('access_token');
      const refreshToken = params.get('refresh_token');
      if (!accessToken || !refreshToken) return null;
      const expiresIn = Number(params.get('expires_in')) || 3600;
      const next = persist({
        access_token: accessToken,
        refresh_token: refreshToken,
        expires_in: expiresIn,
        token_type: params.get('token_type') || 'bearer',
        user: null
      });
      const type = params.get('type') || 'session';
      if (root.history && root.location && typeof root.history.replaceState === 'function') {
        root.history.replaceState(root.history.state, '', url.pathname + url.search);
      }
      emit(type === 'recovery' ? 'PASSWORD_RECOVERY' : 'SIGNED_IN', next);
      return { type, session: next };
    }

    return Object.freeze({
      signUp,
      signInWithPassword,
      signOut,
      getSession,
      getUser,
      refreshSession,
      resetPasswordForEmail,
      updatePassword,
      onAuthStateChange,
      handleAuthCallback
    });
  }

  const api = Object.freeze({ createAuthClient, DEFAULT_STORAGE_KEY });
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.LOVA_AUTH = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
