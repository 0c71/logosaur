// lines a second for each logger: the best of five rounds of 100,000 lines,
// each logger in a process of its own so none warms up or slows down another
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

import * as formats from "./loggers.mjs";

const lines = 100_000;
const rounds = 5;

// the best round's lines a second, after a warm-up
const measure = (make) => {
  const log = make();

  for (let i = 0; i < 10_000; i++) log(i);

  let best = 0;

  for (let round = 0; round < rounds; round++) {
    const start = performance.now();

    for (let i = 0; i < lines; i++) log(i);

    best = Math.max(best, lines / ((performance.now() - start) / 1000));
  }

  return Math.round(best);
};

const [format, name] = process.argv.slice(2);

// a child: one logger, its number on stdout
if (name) {
  console.log(measure(formats[format][name]));
} else {
  const runtime =
    typeof Bun === "undefined" ? `node ${process.version}` : `bun ${Bun.version}`;

  for (const [format, loggers] of Object.entries(formats)) {
    console.log(`\n${format}, ${runtime}`);

    for (const name of Object.keys(loggers)) {
      const rate = Number(
        execFileSync(process.execPath, [fileURLToPath(import.meta.url), format, name]),
      );

      console.log(`  ${name.padEnd(10)} ${rate.toLocaleString("en-US").padStart(12)} lines/s`);
    }
  }
}
