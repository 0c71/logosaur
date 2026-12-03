import type { MiddlewareHandler } from "hono";

import { log as hatchling, type Logger } from "./index.ts";
import { logRequest } from "./request.ts";

// hono middleware: one line per request, with its method, path, status and
// time taken (app.use(logosaur()))
const logosaur =
  (log: Logger = hatchling): MiddlewareHandler =>
  async (c, next) => {
    const start = performance.now();

    await next();

    logRequest(log, c.req.method, c.req.path, c.res.status, start);
  };

export { logosaur };
