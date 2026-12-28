import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import session from "../api/auth/admin-session.mjs";
import legacy from "../api/auth/admin-mfa.mjs";

const originalFetch = globalThis.fetch;
const url = "https://example.supabase.co";
const email = "admin@example.org";
const token = "test-session";
const requests = [];

beforeEach(() => {
  process.env.ADMIN_EMAIL = email;
  process.env.SUPABASE_URL = url;
  process.env.SUPABASE_PUBLISHABLE_KEY = "public-test-key";
  delete process.env.SUPABASE_SECRET_KEY;
  requests.length = 0;
  mockSupabase();
});

afterEach(() => { globalThis.fetch = originalFetch; });

function mockSupabase({ user = { id: "admin", email }, authStatus = 200, admin = true, rpcStatus = 200 } = {}) {
  globalThis.fetch = async (path, options) => {
    requests.push({ path, options });
    if (path === url + "/auth/v1/user") return Response.json(user, { status: authStatus });
    if (path === url + "/rest/v1/rpc/is_budget_admin") return Response.json(admin, { status: rpcStatus });
    throw new Error("Unexpected request");
  };
}

async function request(handler = session, { method = "GET", authorization = "Bearer " + token, body } = {}) {
  const res = {
    headers: {},
    setHeader(name, value) { this.headers[name] = value; },
    end(value) { this.body = value && JSON.parse(value); },
  };
  await handler({ method, headers: { authorization, origin: "tauri://localhost" }, body }, res);
  assert.equal(res.headers["Cache-Control"], "no-store");
  return res;
}

test("authorizes the admin with the user's own session, without a code or secret key", async () => {
  const result = await request();
  assert.equal(result.statusCode, 200);
  assert.deepEqual(result.body, { authorized: true });
  assert.deepEqual(requests.map(({ path }) => path), [url + "/auth/v1/user", url + "/rest/v1/rpc/is_budget_admin"]);
  for (const { options } of requests) {
    assert.equal(options.headers.Authorization, "Bearer " + token);
    assert.equal(options.headers.apikey, "public-test-key");
  }
  assert.equal(requests[1].options.body, "{}");
});

test("rejects missing or expired sessions and accounts outside the allowlist", async () => {
  assert.equal((await request(session, { authorization: "" })).statusCode, 401);
  assert.equal(requests.length, 0);
  mockSupabase({ authStatus: 401 });
  assert.equal((await request()).statusCode, 401);
  mockSupabase({ user: { id: "other", email: "other@example.org" } });
  assert.equal((await request()).statusCode, 403);
  assert.equal(requests.length, 2);
  delete process.env.ADMIN_EMAIL;
  mockSupabase();
  assert.equal((await request()).statusCode, 500);
});

test("fails closed for rejected sessions, malformed results and unavailable services", async () => {
  for (const admin of [false, null, "true", { authorized: true }]) {
    mockSupabase({ admin });
    assert.equal((await request()).statusCode, 403);
  }
  mockSupabase({ rpcStatus: 503 });
  assert.equal((await request()).statusCode, 503);
  mockSupabase({ authStatus: 503 });
  assert.equal((await request()).statusCode, 503);
});

test("installed desktop builds can check access but cannot request or verify codes", async () => {
  const post = (action) => request(legacy, { method: "POST", body: JSON.stringify({ action }) });
  const result = await post("status");
  assert.equal(result.statusCode, 200);
  assert.equal(result.body.verified, true);
  assert.ok(Date.parse(result.body.expiresAt) > Date.now());
  mockSupabase({ admin: false });
  assert.equal((await post("status")).statusCode, 403);
  const count = requests.length;
  for (const action of ["request", "verify"]) assert.equal((await post(action)).statusCode, 410);
  assert.equal(requests.length, count);
});

test("allows the desktop preflight and rejects unexpected methods", async () => {
  const preflight = await request(session, { method: "OPTIONS" });
  assert.equal(preflight.statusCode, 204);
  assert.equal(preflight.headers["Access-Control-Allow-Origin"], "tauri://localhost");
  assert.equal((await request(session, { method: "POST" })).statusCode, 405);
  assert.equal(requests.length, 0);
});
