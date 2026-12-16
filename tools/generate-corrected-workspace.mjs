import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repositoryRoot = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const options = new Map();
for (let index = 2; index < process.argv.length; index += 2) {
  const key = process.argv[index];
  const value = process.argv[index + 1];
  if (!["--workspace-root", "--output"].includes(key) || !value || value.startsWith("--")) {
    throw new Error("Usage: --workspace-root <collection> [--output <workspace-file>]");
  }
  options.set(key, value);
}
const collection = options.get("--workspace-root") ?? process.env.SMARTCORE_WORKSPACE_ROOT;
if (!collection) throw new Error("Provide --workspace-root or SMARTCORE_WORKSPACE_ROOT");
const collectionRoot = fs.realpathSync(path.resolve(collection));
const output = path.resolve(options.get("--output") ?? path.join(collectionRoot, "SmartCorePlatform.generated.code-workspace"));
const workspace = JSON.parse(fs.readFileSync(path.join(repositoryRoot, "tools/corrected-workspace.template.json"), "utf8"));
const targets = new Set();
for (const folder of workspace.folders) {
  const target = fs.realpathSync(path.resolve(collectionRoot, folder.path));
  const relative = path.relative(collectionRoot, target);
  if (relative === ".." || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative)) {
    throw new Error(`Workspace folder must stay inside the collection: ${folder.name}`);
  }
  if (!fs.statSync(target).isDirectory() || targets.has(target.toLowerCase())) {
    throw new Error(`Invalid or duplicate workspace folder: ${folder.name}`);
  }
  targets.add(target.toLowerCase());
  folder.path = (path.relative(path.dirname(output), target) || ".").replaceAll("\\", "/");
}
fs.mkdirSync(path.dirname(output), { recursive: true });
fs.writeFileSync(output, `${JSON.stringify(workspace, null, 2)}\n`, "utf8");
console.log(`Generated workspace: ${output} (${workspace.folders.length} folders)`);
