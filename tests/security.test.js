import test from "node:test";
import assert from "node:assert/strict";
import handler from "../api/catalog.js";
import { readFileSync } from "node:fs";

async function request(url, method = "GET") {
  const headers = new Map();
  const res = {
    setHeader: (name, value) => headers.set(name.toLowerCase(), value),
    end(body) {
      this.body = JSON.parse(body);
    },
  };
  await handler({ url, method }, res);
  return { status: res.statusCode, body: res.body, headers };
}

test("catalog rejects ambiguous endpoints, oversized input and status extras", async (t) => {
  t.mock.method(globalThis, "fetch", () =>
    assert.fail("invalid request must not reach TMDB"),
  );
  for (const url of [
    "/api/catalog?path=movie/1&path=movie/2",
    "/api/catalog?path=status&path=movie/1",
    "/api/catalog?path=status&query=extra",
    "/api/catalog",
    "http://[",
  ]) {
    const result = await request(url);
    assert.equal(result.status, 400);
    assert.equal(result.headers.get("cache-control"), "no-store");
  }
  assert.equal(
    (await request("/api/catalog?path=status&x=" + "a".repeat(4096))).status,
    414,
  );
  const method = await request("/api/catalog?path=status", "POST");
  assert.equal(method.status, 405);
  assert.equal(method.headers.get("allow"), "GET");
  const status = await request("/api/catalog?path=status");
  assert.equal(status.status, 200);
  assert.equal(typeof status.body.live, "boolean");
  assert.equal(status.headers.get("cache-control"), "no-store");
});

test("catalog rejects upstream redirects and never exposes credentials", async (t) => {
  const previous = process.env.TMDB_READ_TOKEN;
  process.env.TMDB_READ_TOKEN = "test-secret";
  t.after(() => {
    if (previous === undefined) delete process.env.TMDB_READ_TOKEN;
    else process.env.TMDB_READ_TOKEN = previous;
  });
  let forwarded;
  t.mock.method(globalThis, "fetch", async (url, options) => {
    forwarded = { url, redirect: options.redirect };
    throw new TypeError("redirect disallowed");
  });
  const result = await request("/api/catalog?path=movie/1");
  assert.equal(forwarded.redirect, "error");
  assert.ok(!forwarded.url.includes("test-secret"));
  assert.equal(result.status, 502);
  assert.equal(result.headers.get("cache-control"), "no-store");
  assert.ok(!JSON.stringify(result.body).includes("test-secret"));
});

test("production CSP restricts script execution, embedding and network destinations", () => {
  const config = JSON.parse(readFileSync("vercel.json", "utf8"));
  const headers = Object.fromEntries(
    config.headers[0].headers.map(({ key, value }) => [key, value]),
  );
  const csp = headers["Content-Security-Policy"];
  assert.match(csp, /(?:^|; )script-src 'self';/);
  assert.match(csp, /object-src 'none'/);
  assert.match(csp, /frame-ancestors 'none'/);
  assert.match(csp, /frame-src https:\/\/www.youtube-nocookie.com/);
  assert.match(
    csp,
    /connect-src 'self' https:\/\/\*\.supabase\.co wss:\/\/\*\.supabase\.co/,
  );
  assert.match(headers["Permissions-Policy"], /camera=\(\)/);
});
