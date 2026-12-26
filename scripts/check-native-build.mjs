import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { spawnSync } from "node:child_process";
import path from "node:path";

const root = process.cwd();
const web = path.join(root, "www");
const html = readFileSync(path.join(web, "index.html"), "utf8");
const entry = readFileSync(path.join(web, "entry.html"), "utf8");
const appJs = readFileSync(path.join(web, "app.js"), "utf8");
const css = readFileSync(path.join(web, "styles.css"), "utf8");
const config = JSON.parse(readFileSync(path.join(root, "src-tauri", "tauri.conf.json"), "utf8"));
const packageJson = JSON.parse(readFileSync(path.join(root, "package.json"), "utf8"));

const scripts = [...html.matchAll(/src="([^"]+\.js)"/g)].map((match) => match[1]);
const stylesheets = [...html.matchAll(/href="([^"]+\.css)"/g)].map((match) => match[1]);
assert.ok(scripts.length > 0, "No frontend scripts were found in index.html");
assert.ok(html.includes("viewport-fit=cover"), "Missing mobile safe-area viewport configuration");
assert.ok(css.includes("env(safe-area-inset-left)"), "Missing mobile safe-area CSS");
assert.ok(appJs.includes("window.__TAURI_INTERNALS__"), "Native shell detection is missing");
assert.ok(appJs.includes("isNativeLOVAApp"), "Native app install prompt gate is missing");
const syntaxFiles = [
  ...readdirSync(root).filter((entry) => entry.endsWith(".js")).map((name) => path.join(root, name)),
  ...readdirSync(path.join(root, "scripts")).filter((entry) => entry.endsWith(".mjs")).map((name) => path.join(root, "scripts", name))
];
for (const file of syntaxFiles) {
  const result = spawnSync(process.execPath, ["--check", file], { encoding: "utf8" });
  assert.equal(result.status, 0, "JavaScript syntax check failed for " + file + ": " + result.stderr);
}
for (const src of scripts) {
  assert.ok(existsSync(path.join(web, src.replace(/^\.\//, ""))), "Missing script asset: " + src);
}
for (const href of stylesheets) {
  assert.ok(existsSync(path.join(web, href.replace(/^\.\//, ""))), "Missing stylesheet: " + href);
}
assert.ok(existsSync(path.join(web, "icons", "lova.svg")), "Missing Lova app icon");
assert.ok(existsSync(path.join(web, "icons", "lova-symbol.svg")), "Missing shared Lova brand symbol");
assert.ok(entry.includes("icons/lova-symbol.svg"), "Native app entry screen must load the shared Lova brand symbol");
assert.ok(entry.includes("منصة وتطبيق لإنشاء المشاريع الجامعية والمهنية"), "Native app entry screen must include the approved Arabic descriptor");
assert.ok(packageJson.scripts["app:icons"].includes("icons/lova.svg"), "Native icon generation must use the approved Lova app icon source");
assert.equal(config.identifier, "com.lova.platform");
assert.equal(config.build.frontendDist, "../www");
assert.equal(config.app.windows[0].minWidth, 360);
assert.ok(packageJson.scripts["android:apk"]);
assert.ok(packageJson.scripts["ios:init"]);
assert.ok(packageJson.scripts["desktop:build"]);
for (const target of ["android:apk", "ios:build", "desktop:build"]) {
  assert.ok(packageJson.scripts[target].includes("npm run app:icons"), target + " must regenerate the Lova app icons before packaging");
}
console.log("LOVA native shell checks passed: " + scripts.length + " scripts, " + stylesheets.length + " stylesheets.");
