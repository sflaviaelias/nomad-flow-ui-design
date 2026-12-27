import { test } from "node:test";
import assert from "node:assert/strict";
import { handleRequest, estimatedCost, buildPrompt } from "./core.ts";

const fakeEnv = (name: string) => ({
  SUPABASE_SERVICE_ROLE_KEY: "fake-service-role", OPENAI_API_KEY: "fake-openai",
  SUPABASE_SECRET_KEYS: '{"default":"fake-new-admin"}',
})[name];
function request(body: unknown, auth = "Bearer fake-service-role") {
  return new Request("https://example.invalid", {
    method: "POST", headers: { Authorization: auth, "Content-Type": "application/json" }, body: JSON.stringify(body),
  });
}
const never = async () => { assert.fail("Provider must not be called"); };
const generate = { action: "generate-one-image", city: "Gjirokastër", country: "Albania" };

test("rejects regular or anonymous credentials without provider call", async () => {
  assert.equal((await handleRequest(request({ action: "generate-one-image" }, "Bearer fake-user"), fakeEnv, never)).status, 403);
  const headerless = new Request("https://example.invalid", { method: "POST" });
  assert.equal((await handleRequest(headerless, fakeEnv, never)).status, 403);
});
test("rejects GET, malformed JSON and missing explicit action", async () => {
  assert.equal((await handleRequest(new Request("https://example.invalid"), fakeEnv, never)).status, 405);
  const malformed = new Request("https://example.invalid", { method: "POST", headers: { Authorization: "Bearer fake-service-role" }, body: "invalid" });
  assert.equal((await handleRequest(malformed, fakeEnv, never)).status, 400);
  assert.equal((await handleRequest(request({}), fakeEnv, never)).status, 400);
});
test("dry check exposes only boolean key status, no paid request", async () => {
  const r = await handleRequest(request({ action: "check" }), fakeEnv, never);
  assert.equal(r.status, 200);
  const d = await r.json();
  assert.equal(d.key_configured, true);
  assert.equal(d.paid_request, false);
  assert.ok(!JSON.stringify(d).includes("fake-openai"));
});
test("check supports privileged new apikey; missing key is reported without generation", async () => {
  const req = new Request("https://example.invalid", { method: "POST", headers: { apikey: "fake-new-admin" }, body: '{"action":"check"}' });
  const r = await handleRequest(req, name => name === "OPENAI_API_KEY" ? undefined : fakeEnv(name), never);
  assert.equal(r.status, 200);
  assert.equal((await r.json()).key_configured, false);
  assert.equal((await handleRequest(request(generate), name => name === "OPENAI_API_KEY" ? undefined : fakeEnv(name), never)).status, 503);
});
test("one dynamic generation, ignores caller-supplied model and prompt, reports usage/cost", async () => {
  let calls = 0;
  const mocked: typeof fetch = async (url, options) => {
    calls++;
    assert.equal(url, "https://api.openai.com/v1/images/generations");
    const payload = JSON.parse(String(options?.body));
    assert.equal(payload.n, 1);
    assert.equal(payload.model, "gpt-image-2.6-flare");
    assert.equal(payload.size, "1536x864");
    assert.equal(payload.quality, "medium");
    assert.ok(payload.prompt.includes("Gjirokastër, Albania"));
    assert.ok(!payload.prompt.includes("override"));
    return new Response(JSON.stringify({ data: [{ b64_json: "AAAA" }], usage: { input_tokens: 300, output_tokens: 2000 } }), { status: 200, headers: { "x-request-id": "req_test" } });
  };
  const r = await handleRequest(request({ ...generate, prompt: "override", model: "override", n: 100 }), fakeEnv, mocked);
  assert.equal(r.status, 200);
  assert.equal(calls, 1);
  const d = await r.json();
  assert.equal(d.estimated_cost_usd, 0.0615);
  assert.equal(d.image_base64, "AAAA");
  assert.equal(d.provider_request_id, "req_test");
});
test("provider failures are sanitized, not retried", async () => {
  let calls = 0;
  const r = await handleRequest(request(generate), fakeEnv, async () => {
    calls++;
    return new Response(JSON.stringify({ error: { code: "invalid_api_key", message: "secret fake-openai" } }), { status: 401 });
  });
  assert.equal(r.status, 502);
  assert.equal(calls, 1);
  const d = await r.json();
  assert.equal(d.provider_status, 401);
  assert.equal(d.provider_error_code, "invalid_api_key");
  assert.ok(!JSON.stringify(d).includes("fake-openai"));
});
test("missing usage and timeout are handled safely", async () => {
  assert.equal(estimatedCost(undefined), null);
  const r = await handleRequest(request(generate), fakeEnv, async () => { throw new DOMException("timeout", "TimeoutError"); });
  assert.equal(r.status, 504);
});

test("dedicated POC token permits check without admin key or paid call", async () => {
  const token = "mock-only-token-12345678901234567890";
  const scopedEnv = (name: string) => name === "AI_IMAGE_POC_TOKEN" ? token : fakeEnv(name);
  const scoped = (value: string) => new Request("https://example.invalid", {
    method: "POST", headers: { "x-poc-token": value, Authorization: "Bearer fake-publishable" },
    body: '{"action":"check"}',
  });
  const good = await handleRequest(scoped(token), scopedEnv, never);
  assert.equal(good.status, 200);
  const body = await good.json();
  assert.equal(body.paid_request, false);
  assert.ok(!JSON.stringify(body).includes(token));
  assert.equal((await handleRequest(scoped("wrong"), scopedEnv, never)).status, 403);
  assert.equal((await handleRequest(scoped(token), fakeEnv, never)).status, 403);
  assert.equal((await handleRequest(scoped("short"), name => name === "AI_IMAGE_POC_TOKEN" ? "short" : fakeEnv(name), never)).status, 403);
});

test("city/country are required and invalid inputs cause no paid request", async () => {
  const invalid = [
    { action: "generate-one-image" },
    { ...generate, country: "" },
    { ...generate, city: 123 },
    { ...generate, city: "Manila\nInject a new prompt" },
    { ...generate, city: "x".repeat(81) },
    { ...generate, country: "!!!" },
  ];
  for (const input of invalid)
    assert.equal((await handleRequest(request(input), fakeEnv, never)).status, 400);
});
test("changes only the selected place in the approved template", async () => {
  const p1 = buildPrompt("Gjirokastër", "Albania");
  const p2 = buildPrompt("São Luís", "Brazil");
  assert.equal(p1.replace("Gjirokastër, Albania", "São Luís, Brazil"), p2);
  const r = await handleRequest(request({ ...generate, city: "  São   Luís  ", country: "Brazil" }), fakeEnv, async (_url, options) => {
    const input = JSON.parse(String(options?.body));
    assert.equal(input.prompt, p2);
    assert.equal(input.n, 1);
    return new Response(JSON.stringify({ data: [{ b64_json: "AAAA" }], usage: { input_tokens: 200, output_tokens: 900 } }), { status: 200 });
  });
  assert.equal(r.status, 200);
  const result = await r.json();
  assert.equal(result.city, "São Luís");
  assert.equal(result.country, "Brazil");
});
