const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const { webcrypto } = require('node:crypto');

class MemoryStorage {
  constructor() { this.values = new Map(); }
  getItem(key) { return this.values.has(key) ? this.values.get(key) : null; }
  setItem(key, value) { this.values.set(key, String(value)); }
  removeItem(key) { this.values.delete(key); }
}

async function main() {
  const storage = new MemoryStorage();
  const calls = [];
  let now = 1_800_000_000_000;
  let refreshCount = 0;
  let failRefresh = false;
  const fakeFetch = async (url, init) => {
    calls.push({ url, init });
    const body = init.body ? JSON.parse(init.body) : null;
    if (url.includes('/signup')) return response({ user: { id: 'user-1', email: body.email } });
    if (url.includes('/token?grant_type=password')) return response(session('access-1', 'refresh-1', body.email));
    if (url.includes('/token?grant_type=pkce')) return response(session('pkce-access', 'pkce-refresh', 'user@example.com'));
    if (url.includes('/token?grant_type=refresh_token')) {
      refreshCount++;
      if (failRefresh) return response({ message: 'invalid refresh token' }, 400);
      return response(session('access-' + (refreshCount + 1), 'refresh-' + (refreshCount + 1), 'user@example.com'));
    }
    if (url.endsWith('/user') && init.method === 'GET') return response({ id: 'user-1', email: 'user@example.com' });
    if (url.endsWith('/user') && init.method === 'PUT') return response({ id: 'user-1', email: 'user@example.com' });
    if (url.includes('/logout')) return response({});
    if (url.includes('/recover')) return response({});
    return response({ message: 'unexpected request' }, 404);
  };
  function response(payload, status = 200) {
    return { ok: status >= 200 && status < 300, status, json: async () => payload };
  }
  function session(access, refresh, email) {
    return { access_token: access, refresh_token: refresh, token_type: 'bearer', expires_in: 3600, expires_at: Math.floor(now / 1000) + 3600, user: { id: 'user-1', email } };
  }
  const sandbox = { module: { exports: {} }, exports: {}, globalThis: null, Headers, URLSearchParams, URL, TextEncoder, Date, setTimeout, clearTimeout, btoa, crypto: webcrypto, location: { origin: 'https://lova.example', href: 'https://lova.example/auth/callback?source=email', pathname: '/auth/callback', search: '?source=email' }, history: { state: null, cleanedUrl: null, replaceState(state, title, url) { this.cleanedUrl = url; } } };
  sandbox.globalThis = sandbox;
  vm.runInNewContext(fs.readFileSync('auth-client.js', 'utf8'), sandbox);
  const { createAuthClient } = sandbox.module.exports;
  assert.throws(() => createAuthClient({ url: 'http://localhost', publishableKey: 'public', storage, fetch: fakeFetch }), /HTTPS/);
  assert.throws(() => createAuthClient({ url: 'https://project.supabase.co', publishableKey: 'service_role_secret', storage, fetch: fakeFetch }), /publishable/);
  const auth = createAuthClient({ url: 'https://project.supabase.co/', publishableKey: 'sb_publishable_public-only', storage, fetch: fakeFetch, crypto: webcrypto, now: () => now });
  await assert.rejects(() => auth.signInWithPassword({ email: 'bad', password: '12345678' }), /بريداً/);
  await assert.rejects(() => auth.signUp({ email: 'user@example.com', password: '123' }), /8 أحرف/);
  const signedUp = await auth.signUp({ email: 'user@example.com', password: 'password-123', emailRedirectTo: 'https://lova.example/account.html' });
  assert.equal(signedUp.needsEmailConfirmation, true, 'Email confirmation state must be explicit when no session is issued');
  const signupCall = calls.find(call => call.url.includes('/signup?'));
  assert(signupCall && new URL(signupCall.url).searchParams.get('redirect_to') === 'https://lova.example/account.html', 'Signup must use the configured confirmation redirect');
  const signupBody = JSON.parse(signupCall.init.body);
  assert.equal(signupBody.code_challenge_method, 's256', 'Signup must send S256 in the request body');
  assert.equal(signupBody.code_challenge.length, 43, 'Signup must send a SHA-256 base64url challenge');
  const signupVerifier = storage.getItem('lova-auth-v1-pkce-verifier');
  assert(signupVerifier && signupVerifier.length >= 43, 'Signup must persist its PKCE verifier until the email callback');
  assert.equal(storage.getItem('lova-auth-v1-pkce-verifier-type'), 'signup');
  const signupDigest = await webcrypto.subtle.digest('SHA-256', new TextEncoder().encode(signupVerifier));
  const signupChallenge = btoa(String.fromCharCode(...new Uint8Array(signupDigest))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
  assert.equal(signupBody.code_challenge, signupChallenge, 'Signup challenge must be derived from its stored verifier');
  const signedIn = await auth.signInWithPassword({ email: 'user@example.com', password: 'password-123' });
  assert.equal(signedIn.session.access_token, 'access-1');
  assert.equal(JSON.parse(storage.getItem('lova-auth-v1')).refresh_token, 'refresh-1');
  assert.equal(calls[0].init.headers.get('apikey'), 'sb_publishable_public-only');
  assert.equal(calls[1].init.headers.get('Authorization'), 'Bearer sb_publishable_public-only');
  const user = await auth.getUser();
  assert.equal(user.id, 'user-1');
  const listenerEvents = [];
  const subscription = auth.onAuthStateChange(event => listenerEvents.push(event));
  assert.equal(listenerEvents[0], 'INITIAL_SESSION');
  await auth.resetPasswordForEmail('user@example.com', 'https://lova.example/auth/callback');
  const recoveryCall = calls.find(call => call.url.includes('/recover?'));
  assert(recoveryCall && new URL(recoveryCall.url).searchParams.get('redirect_to') === 'https://lova.example/auth/callback', 'Recovery must use the configured redirect URL');
  const recoveryBody = JSON.parse(recoveryCall.init.body);
  assert.equal(recoveryBody.code_challenge_method, 's256', 'Recovery must send S256 in the request body');
  assert.equal(recoveryBody.code_challenge.length, 43, 'Recovery must send a SHA-256 base64url challenge');
  const recoveryVerifier = storage.getItem('lova-auth-v1-pkce-verifier');
  assert(recoveryVerifier && recoveryVerifier.length >= 43, 'Recovery must persist a high-entropy PKCE verifier');
  assert.equal(storage.getItem('lova-auth-v1-pkce-verifier-type'), 'recovery');
  const callback = await auth.handleAuthCallback('https://lova.example/account.html?code=one-time-code&source=email');
  assert.equal(callback.type, 'recovery');
  const pkceCall = calls.find(call => call.url.includes('/token?grant_type=pkce'));
  assert.equal(JSON.parse(pkceCall.init.body).auth_code, 'one-time-code');
  assert.equal(JSON.parse(pkceCall.init.body).code_verifier, recoveryVerifier);
  assert.equal(storage.getItem('lova-auth-v1-pkce-verifier'), null, 'Successful PKCE exchange must consume the stored verifier');
  assert.equal(storage.getItem('lova-auth-v1-pkce-verifier-type'), null, 'Successful PKCE exchange must consume the stored flow type');
  assert.equal(sandbox.history.cleanedUrl, '/account.html?source=email', 'PKCE callback must remove one-time code and auth parameters from the address bar');
  assert(listenerEvents.includes('PASSWORD_RECOVERY'));
  await auth.updatePassword('a-new-password');
  assert(calls.some(call => call.url.endsWith('/user') && call.init.method === 'PUT'));
  await auth.signOut();
  assert.equal(storage.getItem('lova-auth-v1'), null);
  assert(listenerEvents.includes('SIGNED_OUT'));
  subscription.data.subscription.unsubscribe();

  const refreshStorage = new MemoryStorage();
  const refreshAuth = createAuthClient({ url: 'https://project.supabase.co', publishableKey: 'sb_publishable_public-only', storage: refreshStorage, fetch: fakeFetch, now: () => now, refreshMarginSeconds: 120 });
  await refreshAuth.signInWithPassword({ email: 'user@example.com', password: 'password-123' });
  now += 3_500_000;
  const [a, b] = await Promise.all([refreshAuth.getSession(), refreshAuth.getSession()]);
  assert.equal(a.access_token, b.access_token);
  assert.equal(refreshCount, 1, 'Concurrent reads must share one refresh request');
  assert.equal(a.refresh_token, 'refresh-2');

  const expiredStorage = new MemoryStorage();
  const expiredAuth = createAuthClient({ url: 'https://project.supabase.co', publishableKey: 'sb_publishable_public-only', storage: expiredStorage, fetch: fakeFetch, now: () => now, refreshMarginSeconds: 120 });
  await expiredAuth.signInWithPassword({ email: 'user@example.com', password: 'password-123' });
  now += 3_500_000;
  failRefresh = true;
  await assert.rejects(() => expiredAuth.getSession(), /invalid refresh token/);
  assert.equal(expiredStorage.getItem('lova-auth-v1'), null, 'Rejected refresh token must clear stale local session');

  const callbackStorage = new MemoryStorage();
  const callbackAuth = createAuthClient({ url: 'https://project.supabase.co', publishableKey: 'sb_publishable_public-only', storage: callbackStorage, fetch: fakeFetch, now: () => now });
  callbackStorage.setItem('lova-auth-v1-pkce-verifier', 'valid-local-verifier');
  const beforeForeignCallback = calls.length;
  await assert.rejects(() => callbackAuth.handleAuthCallback('https://other.invalid/account.html?code=sample-code'), /نطاق LOVA/);
  assert.equal(calls.length, beforeForeignCallback, 'A callback URL from a different origin must never be exchanged.');
  assert.equal(callbackStorage.getItem('lova-auth-v1-pkce-verifier'), 'valid-local-verifier', 'A foreign callback input must not consume the local PKCE verifier.');
  const verified = await callbackAuth.handleAuthCallback('https://lova.example/auth/callback?source=email#access_token=verified-access&refresh_token=verified-refresh&expires_in=1200&type=signup');
  assert.equal(verified.type, 'signup');
  assert.equal(JSON.parse(callbackStorage.getItem('lova-auth-v1')).access_token, 'verified-access');
  assert.equal(sandbox.history.cleanedUrl, '/auth/callback?source=email', 'Auth callback must strip access and refresh tokens from the URL fragment');
  callbackStorage.removeItem('lova-auth-v1-pkce-verifier');
  callbackStorage.removeItem('lova-auth-v1-pkce-verifier-type');
  await assert.rejects(() => callbackAuth.handleAuthCallback('https://lova.example/auth/callback?code=missing-verifier'), /انتهت صلاحية التحقق/);
  await assert.rejects(() => callbackAuth.handleAuthCallback('https://lova.example/auth/callback#error=access_denied&error_description=Email%20link%20expired'), /Email link expired/);
  assert.equal(sandbox.history.cleanedUrl, '/auth/callback', 'Fragment callback errors must be removed from the address bar');
  const errorStorage = new MemoryStorage();
  errorStorage.setItem('lova-auth-v1-pkce-verifier', 'pending-verifier');
  errorStorage.setItem('lova-auth-v1-pkce-verifier-type', 'recovery');
  const errorAuth = createAuthClient({ url: 'https://project.supabase.co', publishableKey: 'sb_publishable_public-only', storage: errorStorage, fetch: fakeFetch, now: () => now });
  await assert.rejects(() => errorAuth.handleAuthCallback('https://lova.example/account.html?error_code=otp_expired&error_description=Link%20expired'), /Link expired/);
  assert.equal(errorStorage.getItem('lova-auth-v1-pkce-verifier'), null, 'Failed PKCE callbacks must discard the verifier');
  assert.equal(errorStorage.getItem('lova-auth-v1-pkce-verifier-type'), null, 'Failed PKCE callbacks must discard the flow type');
  assert.equal(sandbox.history.cleanedUrl, '/account.html', 'Query callback errors must be removed from the address bar');
  console.log('PASS: LOVA auth client validation, PKCE signup/recovery exchange, email confirmation state, password sign-in, user lookup, password update, local sign-out, legacy fragment callback, URL cleanup, and serialized token refresh.');
}

main().catch(error => { console.error(error); process.exitCode = 1; });
