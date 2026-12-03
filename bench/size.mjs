// what each logger brings into node_modules: every package and every byte,
// installed alone with npm into an empty folder
import { execSync } from "node:child_process";
import { mkdtempSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const packages = ["logosaur", "pino", "winston", "tslog", "consola"];

// the bytes of every file under a folder
const bytes = (dir) =>
  readdirSync(dir, { withFileTypes: true }).reduce((sum, entry) => {
    const path = join(dir, entry.name);

    return sum + (entry.isDirectory() ? bytes(path) : statSync(path).size);
  }, 0);

console.log("\ninstall, npm");

for (const name of packages) {
  const dir = mkdtempSync(join(tmpdir(), `size-${name}-`));

  writeFileSync(join(dir, "package.json"), "{}");
  execSync(`npm install ${name} --no-audit --no-fund --silent`, { cwd: dir });

  const installed = readdirSync(join(dir, "node_modules")).flatMap((entry) =>
    entry.startsWith("@")
      ? readdirSync(join(dir, "node_modules", entry))
      : entry.startsWith(".")
        ? []
        : [entry],
  ).length;
  const kb = Math.round(bytes(join(dir, "node_modules")) / 1024);

  console.log(`  ${name.padEnd(10)} ${String(installed).padStart(3)} packages ${kb.toLocaleString("en-US").padStart(7)} kB`);

  rmSync(dir, { recursive: true, force: true });
}
