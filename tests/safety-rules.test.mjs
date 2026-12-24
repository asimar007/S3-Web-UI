import { afterAll, beforeEach, expect, mock, test } from "bun:test";

// Each rule here prevents data loss. The routes are real; only the login, the
// database and S3 itself are stand-ins.
mock.module("@clerk/nextjs/server", () => ({
  auth: async () => ({ userId: "user" }),
}));
const saved = [{ awsRegion: "us-east-1", bucketName: "my-bucket" }];
const query = { from: () => query, innerJoin: () => query, where: () => query };
query.limit = async () => saved;
mock.module("../lib/db/connection", () => ({ db: { select: () => query } }));

let calls = [];
let reply;
const s3 = Bun.serve({
  port: 0,
  hostname: "127.0.0.1",
  async fetch(req) {
    calls.push({ method: req.method, body: await req.text() });
    return reply(req.method);
  },
});
process.env.AWS_ENDPOINT_URL_S3 = `http://127.0.0.1:${s3.port}`;
const realFetch = globalThis.fetch;
afterAll(() => {
  s3.stop(true);
  delete process.env.AWS_ENDPOINT_URL_S3;
  globalThis.fetch = realFetch;
});
beforeEach(() => {
  calls = [];
});

const { NextRequest } = await import("next/server");
const cors = await import("../app/api/cors-setup/route");
const remove = await import("../app/api/delete/route");
const download = await import("../app/api/download/route");
const { fetchVault } = await import("../lib/vault-api");

const request = (path, method, headers = {}) =>
  new NextRequest(`http://localhost/api/${path}`, {
    method,
    headers: {
      "x-aws-access-key-id": "key",
      "x-aws-secret-access-key": "secret",
      ...headers,
    },
  });
const failure = (code, status) =>
  new Response(`<Error><Code>${code}</Code><Message>m</Message></Error>`, {
    status,
  });

test("CORS rules we cannot read are never overwritten", async () => {
  reply = () => failure("AccessDenied", 403);
  const response = await cors.POST(request("cors-setup", "POST"));
  expect(response.status).toBe(400);
  expect(calls.map((c) => c.method)).toEqual(["GET"]);
});

test("CORS setup saves other sites' rules along with ours", async () => {
  reply = (method) =>
    new Response(
      method === "GET"
        ? "<CORSConfiguration><CORSRule><AllowedOrigin>https://shop.example</AllowedOrigin><AllowedMethod>GET</AllowedMethod></CORSRule></CORSConfiguration>"
        : "",
    );
  await cors.POST(request("cors-setup", "POST"));
  expect(calls[1].method).toBe("PUT");
  expect(calls[1].body).toContain("https://shop.example");
  expect(calls[1].body).toContain("s3-buddy");
});

test("a page showing another bucket cannot delete from this one", async () => {
  reply = () => new Response(null, { status: 204 });
  const erase = (bucket) =>
    remove.DELETE(request("delete?key=a", "DELETE", { "x-s3-bucket": bucket }));
  expect((await erase("old-bucket")).status).toBe(409);
  expect(calls).toHaveLength(0);
  expect((await erase("my-bucket")).status).toBe(200);
  expect(calls).toHaveLength(1);
});

test("a missing or forbidden download says so", async () => {
  const get = async () =>
    (await download.GET(request("download?key=a.txt", "GET"))).json();
  reply = () => new Response(null, { status: 404 });
  expect((await get()).error).toMatch("no longer exists");
  reply = () => new Response(null, { status: 403 });
  expect((await get()).error).toMatch("denied");
  reply = () => new Response(null);
  expect((await get()).url).toMatch("a.txt");
});

test("only a 404 means there is no vault yet", async () => {
  const respond = (status) => {
    globalThis.fetch = async () => new Response("{}", { status });
  };
  respond(404);
  expect(await fetchVault()).toBeNull();
  for (const status of [401, 500, 503]) {
    respond(status);
    await expect(fetchVault()).rejects.toThrow();
  }
});
