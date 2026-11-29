import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const pkgDir = "packages";
const pkgs = { "@leanloop/core": "packages/core", "@leanloop/db": "packages/db", "@leanloop/detectors": "packages/detectors", "@leanloop/analysis": "packages/analysis", "@leanloop/replay": "packages/replay", "@leanloop/sdk": "packages/sdk-ts" };

// build export keys per package root
const rootKeys = {};
for (const [name, dir] of Object.entries(pkgs)) {
  try {
    const mod = await import(new URL("./" + dir + "/dist/index.js", import.meta.url));
    rootKeys[name] = new Set(Object.keys(mod));
  } catch (e) {
    rootKeys[name] = { error: e.message };
  }
}

const files = [];
function walk(d) {
  for (const e of readdirSync(d)) {
    if (["node_modules", "dist", ".next"].includes(e)) continue;
    const p = join(d, e);
    if (statSync(p).isDirectory()) walk(p);
    else if (/\.(ts|tsx)$/.test(p) && !/\.d\.ts$/.test(p)) files.push(p);
  }
}
for (const d of ["apps", "packages"]) walk(d);

const re = /import\s+(?:type\s+)?\{([^}]+)\}\s+from\s+"(@leanloop\/[^"]+)"|import\s+(?:type\s+)?\{([^}]+)\}\s+from\s+"(@leanloop\/[^"]+)"/g;
const problems = [];
for (const f of files) {
  const src = readFileSync(f, "utf8");
  let m;
  while ((m = re.exec(src))) {
    const names = (m[1] || m[3]).split(",").map(s => s.replace(/\btype\s+/g, "").trim().split(/\s+as\s+/)[0]).filter(Boolean);
    const spec = m[2] || m[4];
    const [pkgName, ...rest] = spec.split("/").length > 2 ? [m[2].startsWith("@") ? m[2].split("/").slice(0,2).join("/") : "", ""] : [spec, ""];
    const sub = spec.startsWith("@") ? spec.split("/").slice(2).join("/") : "";
    const base = spec.startsWith("@") ? spec.split("/").slice(0,2).join("/") : spec;
    if (!rootKeys[base]) { problems.push(`${f}: unknown pkg ${base}`); continue; }
    if (rootKeys[base].error) { problems.push(`${f}: cannot import ${base}: ${rootKeys[base].error}`); continue; }
    if (sub) continue; // subpath checked separately
    for (const n of names) if (!rootKeys[base].has(n)) problems.push(`${f}: "${n}" not exported by ${base}`);
  }
}
console.log(problems.length ? problems.join("\n") : "all root imports OK");
