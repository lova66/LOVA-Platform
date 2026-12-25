import { cp, mkdir, readdir, rm, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const out = path.join(root, "www");
const fixedFiles = ["index.html", "styles.css", "manifest.webmanifest", "sw.js"];
const rootEntries = await readdir(root, { withFileTypes: true });
const scripts = rootEntries
  .filter((entry) => entry.isFile() && entry.name.endsWith(".js"))
  .map((entry) => entry.name);
const files = [...new Set([...fixedFiles, ...scripts])];

await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });

for (const name of files) {
  const source = path.join(root, name);
  const info = await stat(source);
  if (!info.isFile()) throw new Error(`Expected a file: ${name}`);
  await cp(source, path.join(out, name));
}

await cp(path.join(root, "icons"), path.join(out, "icons"), { recursive: true });

const missing = files.filter(async (name) => !(await stat(path.join(out, name)).catch(() => null)));
if (missing.length) throw new Error(`Missing copied web assets: ${missing.join(", ")}`);

console.log(`LOVA web bundle ready: ${files.length} files + icons -> www/`);
