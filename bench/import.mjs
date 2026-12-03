// how long each logger takes to import: the median of 21 fresh processes
import { execFileSync } from "node:child_process";

const runs = 21;

const packages = {
  "(empty file)": "./empty.mjs",
  logosaur: "../dist/index.js",
  pino: "pino",
  winston: "winston",
  tslog: "tslog",
  consola: "consola",
};

// one fresh process: the import's time in milliseconds
const once = (specifier) =>
  Number(
    execFileSync(
      process.execPath,
      [
        "--input-type=module",
        "-e",
        `const t = performance.now(); await import(${JSON.stringify(specifier)}); console.log(performance.now() - t);`,
      ],
      { cwd: import.meta.dirname },
    ),
  );

const median = (values) => values.sort((a, b) => a - b)[values.length >> 1];

const runtime =
  typeof Bun === "undefined" ? `node ${process.version}` : `bun ${Bun.version}`;

console.log(`\nimport, ${runtime}`);

for (const [name, specifier] of Object.entries(packages)) {
  const times = Array.from({ length: runs }, () => once(specifier));

  console.log(`  ${name.padEnd(10)} ${median(times).toFixed(1).padStart(7)} ms`);
}
