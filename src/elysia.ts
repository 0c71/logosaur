/**
 * Request logging for Elysia: one line per request, with its method, path,
 * status and time taken; info, warn for a 4xx, error for a 5xx.
 *
 * @example
 * ```ts
 * import { Elysia } from "elysia";
 * import { logosaur } from "@0c71/logosaur/elysia";
 *
 * const app = new Elysia().use(logosaur());
 * // 14:02:03 INF request method=GET path=/eggs status=200 ms=1.2
 * ```
 *
 * @module
 */
import { Elysia, StatusMap } from "elysia";

import { log as hatchling, type Logger } from "./index.ts";
import { logRequest } from "./request.ts";

// a status as a number: elysia also takes names, like "Not Found"
const toCode = (status: number | string | undefined): number => {
  if (typeof status === "number") return status;

  return StatusMap[status as keyof typeof StatusMap] ?? 200;
};

/**
 * Elysia plugin: one line per request, with its method, path, status and
 * time taken (`app.use(logosaur())`); pass a logger to set its level, format
 * or fields, else it uses the ready-made `log`
 */
const logosaur = (log: Logger = hatchling): Elysia => {
  const starts = new WeakMap<Request, number>();

  return new Elysia({ name: "logosaur", seed: log })
    .onRequest(({ request }) => {
      starts.set(request, performance.now());
    })
    .onAfterResponse({ as: "global" }, ({ request, path, set }) => {
      const start = starts.get(request) ?? performance.now();

      logRequest(log, request.method, path, toCode(set.status), start);
    });
};

export { logosaur };
