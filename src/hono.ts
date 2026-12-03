/**
 * Request logging for Hono: one line per request, with its method, path,
 * status and time taken; info, warn for a 4xx, error for a 5xx.
 *
 * @example
 * ```ts
 * import { Hono } from "hono";
 * import { logosaur } from "@0c71/logosaur/hono";
 *
 * const app = new Hono().use(logosaur());
 * // 14:02:03 INF request method=GET path=/eggs status=200 ms=1.2
 * ```
 *
 * @module
 */
import type { MiddlewareHandler } from "hono";

import { log as hatchling, type Logger } from "./index.ts";
import { logRequest } from "./request.ts";

/**
 * Hono middleware: one line per request, with its method, path, status and
 * time taken (`app.use(logosaur())`); pass a logger to set its level, format
 * or fields, else it uses the ready-made `log`
 */
const logosaur =
  (log: Logger = hatchling): MiddlewareHandler =>
  async (c, next) => {
    const start = performance.now();

    await next();

    logRequest(log, c.req.method, c.req.path, c.res.status, start);
  };

export { logosaur };
