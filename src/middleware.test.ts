import { describe, expect, test } from "bun:test";
import { Elysia } from "elysia";
import { Hono } from "hono";

import { logosaur as elysia } from "./elysia.ts";
import { logosaur as hono } from "./hono.ts";
import { createLogger } from "./index.ts";

// a json logger writing into an array; each line's ms checked, then dropped
const make = () => {
  const lines: Record<string, unknown>[] = [];
  const log = createLogger({
    format: "json",
    output: { write: (chunk: string) => lines.push(JSON.parse(chunk)) },
  });

  const seen = () =>
    lines.map(({ time: _time, ms, ...rest }) => {
      expect(typeof ms).toBe("number");

      return rest;
    });

  return { log, seen };
};

// what every framework should log for the same three requests
const expected = [
  { level: "info", msg: "request", method: "GET", path: "/eggs", status: 200 },
  { level: "warn", msg: "request", method: "POST", path: "/nope", status: 404 },
  { level: "error", msg: "request", method: "GET", path: "/boom", status: 500 },
];

const url = (path: string) => `http://localhost${path}`;

describe("hono", () => {
  test("one line per request, by status", async () => {
    const { log, seen } = make();
    const app = new Hono()
      .use(hono(log))
      .get("/eggs", (c) => c.text("🥚"))
      .get("/boom", () => {
        throw new Error("meteor");
      })
      .onError((_error, c) => c.text("💥", 500));

    await app.request("/eggs?count=2");
    await app.request("/nope", { method: "POST" });
    await app.request("/boom");

    expect(seen()).toEqual(expected);
  });
});

describe("elysia", () => {
  test("one line per request, by status", async () => {
    const { log, seen } = make();
    const app = new Elysia()
      .use(elysia(log))
      .get("/eggs", () => "🥚")
      .get("/boom", () => {
        throw new Error("meteor");
      });

    await app.handle(new Request(url("/eggs?count=2")));
    await app.handle(new Request(url("/nope"), { method: "POST" }));
    await app.handle(new Request(url("/boom")));

    // wait for the after-response hooks
    await Bun.sleep(10);

    expect(seen()).toEqual(expected);
  });

  test("status set by name", async () => {
    const { log, seen } = make();
    const app = new Elysia()
      .use(elysia(log))
      .get("/teapot", ({ set }) => {
        set.status = "I'm a teapot";

        return "🫖";
      });

    await app.handle(new Request(url("/teapot")));
    await Bun.sleep(10);

    expect(seen()).toEqual([
      { level: "warn", msg: "request", method: "GET", path: "/teapot", status: 418 },
    ]);
  });
});
