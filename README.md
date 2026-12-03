# logosaur 🦖

[![npm](https://img.shields.io/npm/v/logosaur?color=af5fd7)](https://www.npmjs.com/package/logosaur)
[![CI](https://github.com/0c71/logosaur/actions/workflows/ci.yml/badge.svg)](https://github.com/0c71/logosaur/actions/workflows/ci.yml)
![License: MIT](https://img.shields.io/badge/license-MIT-5fffd7)
![Dependencies: zero](https://img.shields.io/badge/dependencies-zero-d7ff87)
![Built for Bun](https://img.shields.io/badge/built%20for-bun-ff5f87)

A tiny, colorful, structured logger for Bun and TypeScript, with
**zero dependencies**. Short Go-style levels, `key=value` fields, and nothing
else dragged into your `node_modules`. Rawr.

![logosaur output in a terminal](assets/demo.svg)

## Install

```bash
bun add logosaur
```

It works in Node and Deno too:

```bash
npm install logosaur
deno add jsr:@0c71/logosaur
```

That's the whole install. logosaur has **zero dependencies**, so it's one small
package (about 8 kB) and nothing else: no tree of transitive installs, nothing
to audit but the one file. 🦴

## How it compares

|                       | logosaur  | pino     | winston  | tslog    | consola  |
| --------------------- | --------- | -------- | -------- | -------- | -------- |
| Packages installed    | **1**     | 13       | 28       | 1        | 1        |
| Install size          | **19 kB** | 1.2 MB   | 1.9 MB   | 980 kB   | 310 kB   |
| Import, Node / Bun    | **4 / 6 ms** | 18 / 18 ms | 31 / 29 ms | 20 / 12 ms | 14 / 10 ms |
| JSON lines/s, Node / Bun | 1.1M / **2.6M** | **2.7M / 2.6M** | 290k / 530k | 550k / 700k | |
| Text lines/s, Node / Bun | **830k / 1.2M** |  |  | 280k / 320k | 100k / 120k |

logosaur is the smallest install by far and the quickest to import. It writes
text lines three times as fast as tslog and eight to ten times as fast as
consola. On Bun it writes JSON as fast as pino; on Node pino is about two and a
half times faster, so if raw JSON throughput on Node is what you need, pick pino.

Each line has a message and four fields, written to a sink that throws it away.
Every logger runs in its own process, on Node 24 and Bun 1.4, on one Windows
desktop. tslog's code-position lookup is off, so it's formatting against
formatting. Run it yourself:

```bash
cd bench && bun install && bun run size && bun run import && bun run speed
```

## Usage

```ts
import { log } from "logosaur";

log.info("🦖 hatched", { name: "rex", mood: "very hungry" });
log.warn("meteor spotted", { distance: "very close" });
log.error("lunch escaped", { species: "raptor", speed: "fast" });
```

```
14:02:03 INF 🦖 hatched name=rex mood="very hungry"
14:02:05 WRN meteor spotted distance="very close"
14:02:06 ERR lunch escaped species=raptor speed=fast
```

## Levels

Three letters each, like Go's loggers.

| Method      | Label | Notes                                       |
| ----------- | ----- | ------------------------------------------- |
| `log.debug` | `DBG` | hidden unless the level is `debug`          |
| `log.info`  | `INF` | the default level                           |
| `log.warn`  | `WRN` |                                             |
| `log.error` | `ERR` |                                             |
| `log.fatal` | `FTL` | logs, then goes extinct (exits with code 1) 🦴 |

```ts
log.setLevel("debug");
```

## Fields

Nested objects are flattened, empty values are skipped, and strings with
spaces get quotes.

```ts
log.info("dinner served", {
  pen: { id: 7, fence: "electric" },
  guests: ["rex", "blue"],
  note: null,
});
```

```
14:02:03 INF dinner served pen.id=7 pen.fence=electric guests=[rex blue]
```

Errors log as their message, and dates as ISO strings.

## Hatchlings

Sub-loggers that carry fields or a prefix on every line:

```ts
const pen = log.with({ pen: 7 });
pen.warn("fence flickering");
// 14:02:03 WRN fence flickering pen=7

const cave = log.withPrefix("cave");
cave.info("echo");
// 14:02:03 INF cave: echo
```

## Request logging

One line per request, for [Hono](https://hono.dev) and
[Elysia](https://elysiajs.com): info, warn for a 4xx, error for a 5xx.

```ts
import { Hono } from "hono";
import { logosaur } from "logosaur/hono";

const app = new Hono().use(logosaur());
```

```ts
import { Elysia } from "elysia";
import { logosaur } from "logosaur/elysia";

const app = new Elysia().use(logosaur());
```

```
14:02:03 INF request method=GET path=/eggs status=200 ms=1.2
14:02:04 WRN request method=POST path=/nope status=404 ms=0.3
```

Pass your own logger to set its level, format or fields:
`logosaur(log.with({ service: "park" }))`.

## Options

```ts
import { createLogger } from "logosaur";

const log = createLogger({
  level: "debug",
  prefix: "park",
  timeZone: "America/New_York",
  file: (day) => `logs/${day}.log`,
});
```

| Option     | Default          | What it does                                            |
| ---------- | ---------------- | ------------------------------------------------------- |
| `level`    | `"info"`         | The quietest level that gets through                    |
| `prefix`   |                  | Shown before every message, as `prefix:`                |
| `fields`   | `{}`             | Fields added to every line                              |
| `time`     | `true`           | Show the time on text lines                             |
| `timeZone` | local            | Any IANA time zone, like `"Europe/London"`              |
| `format`   | `"text"`         | `"text"`, `"json"` or `"logfmt"`                        |
| `color`    | auto             | Force colors on or off                                  |
| `output`   | `process.stderr` | Anything with a `write(text)` method                    |
| `file`     |                  | Also append plain lines to a file, or one file per day  |
| `replacer` |                  | `(key, value) => value`, to reshape fields at any depth |

## Formats

```ts
createLogger({ format: "json" }).info("hatched", { egg: { size: "large" } });
// {"time":"2026-11-17T19:02:03.000Z","level":"info","msg":"hatched","egg":{"size":"large"}}

createLogger({ format: "logfmt" }).info("hatched", { name: "rex" });
// time=2026-11-17T19:02:03.000Z level=info msg=hatched name=rex
```

## Colors

Colors turn on by themselves in a terminal. `NO_COLOR` turns them off,
`FORCE_COLOR` turns them on, or pass `color: true` or `false`. Files never get
colors.

## License

[MIT](LICENSE)

---

Made with 🦴 and a very small brain. Rawr.
