// each logger set up to write one line per call into a sink that throws it
// away, so only the logger's own work is timed
import { Writable } from "node:stream";

import { createConsola } from "consola";
import pino from "pino";
import { Logger } from "tslog";
import winston from "winston";

import { createLogger } from "../dist/index.js";

// a writer that drops every line
const sink = { write: () => true };

// winston only takes a stream
const sinkStream = new Writable({
  write: (_chunk, _encoding, done) => done(),
});

// tslog muted, its lines sent to the sink in a format, without the code
// position it looks up by default for pretty lines
const tslog = (format) => {
  const log = new Logger({ type: "hidden", stack: { capture: "off" } });

  log.attachTransport({
    format,
    write: (_record, line) => sink.write(`${line}\n`),
  });

  return log;
};

// the line every logger writes: a message and four fields
const fields = (i) => ({ method: "GET", path: "/eggs", status: 200, ms: i });

// json lines, with a timestamp and the level, as each library does them
const json = {
  logosaur: () => {
    const log = createLogger({ format: "json", output: sink });

    return (i) => log.info("request", fields(i));
  },
  pino: () => {
    const log = pino({}, sink);

    return (i) => log.info(fields(i), "request");
  },
  winston: () => {
    const log = winston.createLogger({
      format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.json(),
      ),
      transports: [new winston.transports.Stream({ stream: sinkStream })],
    });

    return (i) => log.info("request", fields(i));
  },
  tslog: () => {
    const log = tslog("json");

    return (i) => log.info("request", fields(i));
  },
};

// human-readable lines, colors off
const text = {
  logosaur: () => {
    const log = createLogger({ output: sink, color: false });

    return (i) => log.info("request", fields(i));
  },
  consola: () => {
    const log = createConsola({ stdout: sink, stderr: sink });

    return (i) => log.info("request", fields(i));
  },
  tslog: () => {
    const log = tslog("pretty");

    return (i) => log.info("request", fields(i));
  },
};

export { json, text };
