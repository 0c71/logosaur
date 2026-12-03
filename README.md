# logosaur 🦖

[![npm](https://img.shields.io/npm/v/logosaur?color=af5fd7)](https://www.npmjs.com/package/logosaur)
[![JSR](https://jsr.io/badges/@0c71/logosaur)](https://jsr.io/@0c71/logosaur)
[![JSR score](https://jsr.io/badges/@0c71/logosaur/score)](https://jsr.io/@0c71/logosaur/score)
[![CI](https://github.com/0c71/logosaur/actions/workflows/ci.yml/badge.svg)](https://github.com/0c71/logosaur/actions/workflows/ci.yml)
![License: MIT](https://img.shields.io/badge/license-MIT-5fffd7)
![Dependencies: zero](https://img.shields.io/badge/dependencies-zero-d7ff87)

A tiny, colorful, structured logger for Bun, Node and Deno, with
**zero dependencies**. Short Go-style levels, `key=value` fields, and nothing
else dragged into your `node_modules`. Rawr.

![logosaur output in a terminal](https://raw.githubusercontent.com/0c71/logosaur/main/assets/demo.svg)

- **Zero dependencies**: one package of about 9 kB, nothing to audit but itself
- **Fast**: the quickest import of the popular loggers, text three times as
  fast as tslog, JSON as fast as pino on Bun ([how it compares](#how-it-compares))
- **Readable**: colored `INF`/`WRN`/`ERR` lines with `key=value` fields, or
  JSON and logfmt for machines
- **Request logging** for Hono and Elysia, one line per request

## Contents

- [Quick start](#quick-start)
- [Guide](#guide)
  - [Levels](#levels)
  - [Fields](#fields)
  - [Hatchlings: sub-loggers](#hatchlings-sub-loggers)
  - [Your own logger](#your-own-logger)
  - [Formats](#formats)
  - [Colors](#colors)
  - [Log files](#log-files)
  - [Reshaping fields](#reshaping-fields)
- [Request logging](#request-logging)
- [How it compares](#how-it-compares)
- [License](#license)

## Quick start

```bash
bun add logosaur                 # Bun
npm install logosaur             # Node
deno add jsr:@0c71/logosaur      # Deno
```

```ts
import { log } from "logosaur"; // in Deno: from "@0c71/logosaur"

log.info("🦖 hatched", { name: "rex", mood: "very hungry" });
log.warn("meteor spotted", { distance: "very close" });
log.error("lunch escaped", { species: "raptor", speed: "fast" });
```

```
14:02:03 INF 🦖 hatched name=rex mood="very hungry"
14:02:05 WRN meteor spotted distance="very close"
14:02:06 ERR lunch escaped species=raptor speed=fast
```

`log` is ready to use: info and up, to stderr, in your local time. For anything
else, make [your own logger](#your-own-logger). In Deno, run with `--allow-env`
so logosaur can read `NO_COLOR` and `FORCE_COLOR`.

## Guide

### Levels

Three letters each, like Go's loggers.

| Method      | Label | Notes                                          |
| ----------- | ----- | ---------------------------------------------- |
| `log.debug` | `DBG` | hidden unless the level is `debug`             |
| `log.info`  | `INF` | the default level                              |
| `log.warn`  | `WRN` |                                                |
| `log.error` | `ERR` |                                                |
| `log.fatal` | `FTL` | logs, then goes extinct (exits with code 1) 🦴 |

```ts
log.setLevel("debug");
```

### Fields

Every method takes a message and an object of fields. Nested objects are
flattened, empty values are skipped, and strings with spaces get quotes. Errors
log as their message, and dates as ISO strings.

```ts
log.info("dinner served", {
  pen: { id: 7, fence: "electric" },
  guests: ["rex", "blue"],
  note: null,
  err: new Error("fence down"),
});
```

```
14:02:03 INF dinner served pen.id=7 pen.fence=electric guests=[rex blue] err="fence down"
```

### Hatchlings: sub-loggers

Sub-loggers carry fields or a prefix onto every line:

```ts
const pen = log.with({ pen: 7 });
pen.warn("fence flickering");
// 14:02:03 WRN fence flickering pen=7

const cave = log.withPrefix("cave");
cave.info("echo");
// 14:02:03 INF cave: echo
```

### Your own logger

`createLogger` makes a logger with its own settings:

```ts
import { createLogger } from "logosaur";

const log = createLogger({
  level: "debug",
  prefix: "park",
  fields: { island: "nublar" },
  timeZone: "America/New_York",
});

log.info("gates open");
// 14:02:03 INF park: gates open island=nublar
```

| Option     | Default          | What it does                                                     |
| ---------- | ---------------- | ---------------------------------------------------------------- |
| `level`    | `"info"`         | The quietest level that gets through                             |
| `prefix`   |                  | Shown before every message, as `prefix:`                         |
| `fields`   | `{}`             | Fields added to every line                                       |
| `time`     | `true`           | Show the time on text lines                                      |
| `timeZone` | local            | Any IANA time zone, like `"Europe/London"`                       |
| `format`   | `"text"`         | `"text"`, `"json"` or `"logfmt"` ([formats](#formats))           |
| `color`    | auto             | Force colors on or off ([colors](#colors))                       |
| `output`   | `process.stderr` | Anything with a `write(text)` method                             |
| `file`     |                  | Also append plain lines to a file ([log files](#log-files))      |
| `replacer` |                  | `(key, value) => value` ([reshaping fields](#reshaping-fields))  |

### Formats

Text is for people; JSON and logfmt are for log collectors. Both always carry
the full time, in UTC.

```ts
createLogger({ format: "json" }).info("hatched", { egg: { size: "large" } });
// {"time":"2026-11-17T19:02:03.000Z","level":"info","msg":"hatched","egg":{"size":"large"}}

createLogger({ format: "logfmt" }).info("hatched", { name: "rex" });
// time=2026-11-17T19:02:03.000Z level=info msg=hatched name=rex
```

### Colors

Colors turn on by themselves in a terminal. `NO_COLOR` turns them off,
`FORCE_COLOR` turns them on, or pass `color: true` or `false`. Files never get
colors.

### Log files

`file` appends every line, without colors, to a file as well as the output. Give
it a function to start a new file each day; the day is a `YYYY-MM-DD` string in
the logger's time zone. Missing folders are made for you.

```ts
createLogger({ file: "logs/park.log" });
createLogger({ file: (day) => `logs/${day}.log` }); // logs/2026-11-17.log
```

### Reshaping fields

A `replacer` sees every field, at any depth, before it is logged. Return
something else to change it, like hiding a secret:

```ts
const log = createLogger({
  replacer: (key, value) => (key === "password" ? "***" : value),
});

log.info("keeper signed in", { user: "muldoon", password: "clever-girl" });
// 14:02:03 INF keeper signed in user=muldoon password=***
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
`logosaur(log.with({ service: "park" }))`. Hono and Elysia are optional:
installing logosaur never pulls them in.

## How it compares

|                          | logosaur        | pino            | winston     | tslog       | consola     |
| ------------------------ | --------------- | --------------- | ----------- | ----------- | ----------- |
| Packages installed       | **1**           | 13              | 28          | 1           | 1           |
| Install size             | **22 kB**       | 1.2 MB          | 1.9 MB      | 980 kB      | 310 kB      |
| Import, Node / Bun       | **4 / 6 ms**    | 18 / 18 ms      | 31 / 29 ms  | 20 / 12 ms  | 14 / 10 ms  |
| JSON lines/s, Node / Bun | 1.1M / **2.6M** | **2.7M / 2.6M** | 290k / 530k | 550k / 700k |             |
| Text lines/s, Node / Bun | **830k / 1.2M** |                 |             | 280k / 320k | 100k / 120k |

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

## License

[MIT](https://github.com/0c71/logosaur/blob/main/LICENSE)

---

Made with 🦴 and a very small brain. Rawr.
