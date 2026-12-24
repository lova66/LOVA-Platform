const assert = require('node:assert/strict');
const fs = require('node:fs');

const html = fs.readFileSync('account.html', 'utf8');
const css = fs.readFileSync('account.css', 'utf8');
const js = fs.readFileSync('account.js', 'utf8');
const config = fs.readFileSync('auth-config.js', 'utf8');
const index = fs.readFileSync('index.html', 'utf8');
const sw = fs.readFileSync('sw.js', 'utf8');

for (const id of ['signinForm', 'signupForm', 'recoveryForm', 'newPasswordForm', 'signOutButton', 'accountStatus']) {
  assert(html.includes('id="' + id + '"'), 'Account page must include ' + id);
}
for (const asset of ['auth-config.js', 'auth-client.js', 'account.js']) {
  assert(html.includes('src="' + asset + '"'), 'Account page must load ' + asset);
  assert(sw.includes("'./" + asset + "'"), 'PWA cache must include ' + asset);
}
assert(index.includes('href="account.html"'), 'Main navigation must expose the account page');
assert(config.includes('enabled: false'), 'Auth must remain disabled until dashboard redirect and email settings are verified');
assert(js.includes("config.enabled !== true"), 'Account UI must fail closed when auth is not explicitly enabled');
assert(js.includes('emailRedirectTo: window.location.origin + window.location.pathname'), 'Signup must return confirmation to the account page');
assert(js.includes('await auth.handleAuthCallback(window.location.href)'), 'Account page must asynchronously exchange PKCE confirmation/recovery codes');
assert(js.includes('checkPasswords(data)'), 'Account page must validate password confirmation');
assert(js.includes('auth.resetPasswordForEmail'), 'Account page must expose recovery flow');
assert(css.includes('@media(max-width:600px)'), 'Account page must have a mobile layout');
assert(![html, css, js, config].join('\n').includes('SUPABASE_SERVICE_ROLE_KEY'), 'Browser account assets must never contain a service-role key');
console.log('PASS: LOVA account page structure, navigation, PWA cache, disabled-by-default auth gate, callback/recovery wiring, password confirmation, and browser secret boundary.');
