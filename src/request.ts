import type { Logger } from "./index.ts";

// one line for a finished request: info, warn for a 4xx, error for a 5xx; the
// time taken in milliseconds, to a tenth
const logRequest = (
  log: Logger,
  method: string,
  path: string,
  status: number,
  start: number,
) => {
  const ms = Math.round((performance.now() - start) * 10) / 10;
  const level = status >= 500 ? "error" : status >= 400 ? "warn" : "info";

  log[level]("request", { method, path, status, ms });
};

export { logRequest };
