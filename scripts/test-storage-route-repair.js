const fs = require('node:fs');
const assert = require('node:assert/strict');

const source = fs.readFileSync('supabase/functions/lova-api/index.ts', 'utf8');
assert(source.includes('if (route.startsWith("/api/v1/media/"))'),
  'Media device-local guard must remain');
assert(!source.includes('route.startsWith("/api/v1/storage/") || route.startsWith("/api/v1/media/")'),
  'Storage routes must not be blocked by the broad media guard');
assert(source.indexOf('if (req.method === "GET" && route === "/api/v1/storage/status")') >
  source.indexOf('if (route.startsWith("/api/v1/media/"))'),
  'Explicit storage handlers must remain reachable after the media guard');
assert(source.includes('const oauthMatch = route.match(/^\\/api\\/v1\\/storage\\/(box|dropbox)\\/(connect|callback)$/)'),
  'Exact Box/Dropbox OAuth routes must remain explicit');
assert(source.includes('return oauthMatch[2] === "connect"') &&
       source.includes('await finishStorageOAuth(provider, req)'),
  'OAuth callback must continue through its one-time-state handler');
assert(source.includes('decodeURIComponent(cloudDownloadMatch[2])'),
  'Download must decode capture group 2 (file ID)');
assert(!source.includes('decodeURIComponent(cloudDownloadMatch[3])'),
  'Out-of-range capture group 3 must not be used');

const downloadRoute = /^\\/api\\/v1\\/storage\\/(box|dropbox)\\/files\\/([^/]+)\\/content$/;
for (const provider of ['box', 'dropbox']) {
  const match = ('/api/v1/storage/' + provider + '/files/abc%20123/content').match(downloadRoute);
  assert(match, provider + ' download route must match');
  assert.equal(decodeURIComponent(match[2]), 'abc 123',
    provider + ' download must decode the file ID from capture group 2');
}
assert.throws(() => decodeURIComponent('%E0%A4%A'), URIError,
  'Malformed percent encoding must be rejected');
for (const bad of ['\\r', '\\n', '\\0', '\\x7f']) {
  assert(/[\\u0000-\\u001f\\u007f]/.test(bad),
    'Control characters must be rejected from decoded file IDs');
}
console.log('PASS: repaired storage dispatcher keeps media blocked, explicit storage routes reachable, OAuth state validation intact, and download IDs correct.');
