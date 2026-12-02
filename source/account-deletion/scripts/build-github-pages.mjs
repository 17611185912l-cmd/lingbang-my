import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const base = process.argv[2] ?? "/lingbang-my/account-deletion/";
if (!/^\/(?:[a-zA-Z0-9][a-zA-Z0-9._-]*\/)+$/.test(base) || base.includes("..")) {
  throw new Error("Expected a project path beginning and ending with /.");
}
const output = path.join(root, "dist", "github-pages");
execFileSync(process.execPath, [path.join(root, "node_modules/vite/bin/vite.js"), "build", "--base", base, "--outDir", output], { cwd: root, stdio: "inherit" });
const files = directory => fs.readdirSync(directory, { withFileTypes: true }).flatMap(entry => entry.isDirectory() ? files(path.join(directory, entry.name)) : [path.join(directory, entry.name)]);
for (const file of files(output)) {
  if (!/\.(js|css|html|svg)$/.test(file)) continue;
  const original = fs.readFileSync(file, "utf8");
  // JSX and protected mobile-runtime asset strings need the Pages subdirectory.
  const rebased = original.replace(/(?<![\w./-])\/assets\//g, `${base}assets/`)
    .replace(/^[\t ]+$/gm, "");
  if (/(?<![\w./-])\/assets\//.test(rebased)) throw new Error(`Unrebased root path in ${file}`);
  fs.writeFileSync(file, rebased);
}
fs.writeFileSync(path.join(output, ".nojekyll"), "");
console.log(`GitHub Pages output: ${output}; base: ${base}`);
