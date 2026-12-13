import { chmod, readFile, readdir, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { build } from "esbuild";

const output = await build({
  entryPoints: ["src/cli.ts", "src/index.ts"],
  outdir: "dist",
  bundle: true,
  platform: "node",
  target: "node22",
  format: "esm",
  metafile: true,
  banner: {
    js: 'import { createRequire } from "node:module"; const require = createRequire(import.meta.url);',
  },
});

const packagePaths = new Set();
const dependencyDirectory = "/node_modules/";
for (const input of Object.keys(output.metafile.inputs)) {
  const path = resolve(input).replaceAll("\\", "/");
  const index = path.lastIndexOf(dependencyDirectory);
  if (index === -1) continue;
  const offset = index + dependencyDirectory.length;
  const segments = path.slice(offset).split("/");
  const count = segments[0].startsWith("@") ? 2 : 1;
  packagePaths.add(path.slice(0, offset) + segments.slice(0, count).join("/"));
}

const notices = [];
for (const path of [...packagePaths].sort()) {
  const { name, version } = JSON.parse(await readFile(join(path, "package.json"), "utf8"));
  const files = (await readdir(path, { withFileTypes: true }))
    .filter((entry) => entry.isFile() && /^(licen[cs]e|copying|notice)([.-]|$)/i.test(entry.name))
    .map((entry) => entry.name)
    .sort();
  if (!files.length) throw new Error(`No license notice found for ${name}@${version}`);
  for (const file of files) {
    const contents = await readFile(join(path, file), "utf8");
    notices.push(`--- ${name}@${version} (${file}) ---\n\n${contents.trim()}`);
  }
}

await writeFile("dist/THIRD_PARTY_NOTICES.txt", `${notices.join("\n\n")}\n`);
await chmod("dist/cli.js", 0o755);
