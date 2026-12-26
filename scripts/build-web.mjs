import { cp, mkdir, readdir, rm, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const out = path.join(root, "www");
const fixedFiles = ["index.html", "entry.html", "styles.css", "redesign.css", "manifest.webmanifest", "sw.js"];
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
await cp(path.join(root, "engines"), path.join(out, "engines"), { recursive: true });

for (const name of files) {
  await stat(path.join(out, name));
}
await stat(path.join(out, "icons/lova.svg"));
await stat(path.join(out, "icons/lova-symbol.svg"));
await stat(path.join(out, "engines/cad-core.js"));
await stat(path.join(out, "engines/cad-project-adapter.js"));
for (const name of ["geometry-kernel.js", "mesh-core.js", "materials-core.js", "project-core.js", "vector-core.js", "file-format-core.js", "scene-core.js", "workflow-core.js", "collaboration-core.js", "identity-permissions-core.js", "storage-core.js", "compute-scheduler-core.js"]) {
  await stat(path.join(out, "engines", name));
}

for (const name of ["bim-core.js", "parametric-core.js", "gis-core.js", "structural-model-core.js", "modeling-core.js", "rendering-core.js", "structural-analysis-core.js", "mechanical-sim-core.js", "circuit-core.js", "units-core.js", "numerical-core.js", "fem-triangle-core.js", "pipe-flow-core.js", "geodesy-core.js", "survey-adjustment-core.js", "terrain-core.js", "road-alignment-core.js", "psychrometrics-core.js", "heat-transfer-core.js", "hvac-loads-core.js", "pv-system-core.js", "chemistry-core.js", "control-systems-core.js", "geotechnical-core.js", "statistics-core.js", "acoustics-core.js", "lighting-core.js", "power-systems-core.js", "cost-estimation-core.js", "hydrology-core.js", "open-channel-core.js", "water-network-core.js", "wastewater-core.js", "beam-analysis-core.js", "concrete-design-core.js", "steel-design-core.js", "foundation-design-core.js", "dataset-core.js", "ml-metrics-core.js", "regression-core.js", "optimization-core.js", "battery-core.js", "wind-energy-core.js", "transformer-core.js", "energy-balance-core.js", "carbon-accounting-core.js", "air-quality-core.js", "water-quality-core.js", "waste-management-core.js", "shaft-design-core.js", "spur-gear-core.js", "bearing-life-core.js", "tolerance-stack-core.js"]) {
  await stat(path.join(out, "engines", name));
}

await stat(path.join(out, "program-engine-registry.js"));
await stat(path.join(out, "program-engine-panel.js"));
console.log(`LOVA web bundle ready: ${files.length} files + icons -> www/`);
