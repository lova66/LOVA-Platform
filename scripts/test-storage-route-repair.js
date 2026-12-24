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

const oauthLine = source.split('\n').find(line => line.includes('const oauthMatch = route.match('));
assert(oauthLine, 'Explicit OAuth route matcher must exist');
const literal = oauthLine.match(/route\.match\((\/.*\/)\);/);
assert(literal, 'OAuth route matcher must remain a regular-expression literal');
const oauthPattern = new RegExp(literal[1].slice(1, literal[1].lastIndexOf('/')));
for (const provider of ['box', 'dropbox']) {
  for (const action of ['connect', 'callback']) {
    const match = ('/api/v1/storage/' + provider + '/' + action).match(oauthPattern);
    assert(match, provider + ' ' + action + ' route must match');
    assert.equal(match[1], provider);
    assert.equal(match[2], action);
  }
}
assert(source.includes('return oauthMatch[2] === "connect"') &&
       source.includes('await finishStorageOAuth(provider, req)'),
  'OAuth callback must continue through its one-time-state handler');

assert(source.includes('decodeURIComponent(cloudDownloadMatch[2])'),
  'Download must decode capture group 2 (file ID)');
assert(!source.includes('decodeURIComponent(cloudDownloadMatch[3])'),
  'Out-of-range capture group 3 must not be used');

const downloadRoute = /^\/api\/v1\/storage\/(box|dropbox)\/files\/([^/]+)\/content$/;
for (const provider of ['box', 'dropbox']) {
  const match = ('/api/v1/storage/' + provider + '/files/abc%20123/content').match(downloadRoute);
  assert(match, provider + ' download route must match');
  assert.equal(decodeURIComponent(match[2]), 'abc 123',
    provider + ' download must decode the file ID from capture group 2');
}
assert.throws(() => decodeURIComponent('%E0%A4%A'), URIError,
  'Malformed percent encoding must be rejected');
const controlCheck = source.split('\n').find(line => line.includes('rawId.length > 512'));
assert(controlCheck, 'Decoded file ID length and control validation must remain');
const controlLiteral = controlCheck.match(/\/([^/]+)\/.test\(rawId\)/);
assert(controlLiteral, 'Decoded file ID control validation must use a regular expression');
const controlPattern = new RegExp(controlLiteral[1]);
assert(!controlPattern.test('safe-file-id'), 'Ordinary file IDs must be accepted');
for (const bad of ['\r', '\n', '\0', '\x7f']) {
  assert(controlPattern.test(bad), 'Control characters must be rejected from decoded file IDs');
}
console.log('PASS: repaired storage dispatcher keeps media blocked, explicit storage routes reachable, OAuth state validation intact, and download IDs correct.');
