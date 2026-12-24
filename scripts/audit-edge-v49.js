const fs = require('node:fs');
const assert = require('node:assert/strict');

const source = fs.readFileSync('docs/snapshots/lova-api-v49.index.ts', 'utf8');
assert(source.length > 60000, 'Deployed v49 source snapshot must be complete');

const guard = source.indexOf('if (route.startsWith("/api/v1/storage/") || route.startsWith("/api/v1/media/"))');
const status = source.indexOf('if (req.method === "GET" && route === "/api/v1/storage/status")');
const smoke = source.indexOf('const smokeMatch = route.match');
const files = source.indexOf('const cloudFilesMatch = route.match');
const oauth = source.indexOf('const oauthMatch = route.match');

assert(guard >= 0, 'Expected historical storage/media prefix guard');
assert(status > guard, 'Historical status handler must be present after the prefix guard');
assert(smoke > guard && files > guard && oauth > guard, 'All specific storage handlers must be present after the prefix guard');
assert(source.includes('return respond({ error: "device_local_storage_only" }, 410, origin);'),
  'Historical guard response must remain recorded');
const downloadPattern = source.match(/const cloudDownloadMatch = route\\.match\\(([^;]+)\\);/);
assert(downloadPattern, 'Historical Box/Dropbox download route matcher must be present');
assert(source.includes('decodeURIComponent(cloudDownloadMatch[3])'),
  'Historical v49 download capture-index defect must remain documented in the immutable snapshot');
assert(source.includes('return respond({ error: "unauthorized" }, 401, origin);'),
  'Historical auth rejection must remain recorded');

const credentialPatterns = [
  /sb_secret_[A-Za-z0-9_-]{20,}/,
  /eyJ[A-Za-z0-9_-]{30,}\.[A-Za-z0-9_-]{20,}/,
  /sk-[A-Za-z0-9_-]{20,}/
];
for (const pattern of credentialPatterns) {
  assert(!pattern.test(source), 'Source snapshot must not contain a literal credential/token pattern');
}

console.log('PASS: deployed LOVA API v49 snapshot is present and the storage route-order defect is reproducibly documented.');
