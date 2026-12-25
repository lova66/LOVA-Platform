import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

const root = process.cwd();
const web = path.join(root, "www");
const html = readFileSync(path.join(web, "index.html"), "utf8");
const config = JSON.parse(readFileSync(path.join(root, "tauri.conf.json"), "utf8"));
const packageJson = JSON.parse(readFileSync(path.join(root, "package.json"), "utf8"));

for (const match of html.matchAll(/<script\\s+src=["']([^"']+\\.js)["']/g)) {
  const asset = path.join(web, match[1].replace(/^\\.\\//, ""));
  assert.ok(existsSync(asset), `Missing script asset: ${match[1]}`);
}
for (const match of html.matchAll(/<link\\s+rel=["']stylesheet["']\\s+href=["']([^"']+)["']/g)) {
  assert.ok(existsSync(path.join(web, match[1])), `Missing stylesheet: ${match[1]}`);
}
assert.ok(existsSync(path.join(web, "icons", "lova.svg")), "Missing LOVA web icon");
assert.equal(config.identifier, "com.lova.platform");
assert.equal(config.build.frontendDist, "../www");
assert.equal(config.app.windows[0].minWidth, 360);
assert.ok(packageJson.scripts["android:apk"]);
assert.ok(packageJson.scripts["desktop:build"]);
console.log("LOVA native shell asset and configuration checks passed.");
