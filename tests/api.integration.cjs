require("tsx/cjs");
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { queryFor, example, summarize } = require("../src/insights");
const base = "http://127.0.0.1:" + (process.env.THAW_PORT || 8001);
const endpoint = base + "/v1/insights";
const origin = "http://127.0.0.1:8081";
function report(body) {
  return fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: origin },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(5000),
  });
}
test("Expo web can request reports from the local API", async () => {
  const response = await fetch(endpoint, {
    method: "OPTIONS",
    headers: {
      Origin: origin,
      "Access-Control-Request-Method": "POST",
      "Access-Control-Request-Headers": "content-type",
    },
  });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("access-control-allow-origin"), origin);
});
for (const days of [7, 30, 90]) {
  test(
    days + " days: FastAPI and the offline TypeScript report agree",
    async () => {
      const now = new Date(2024, 2, 1, 12);
      const input = queryFor(example(now), days, now);
      const res = await report(input);
      assert.equal(res.status, 200);
      assert.deepEqual(await res.json(), summarize(input));
    },
  );
}
test("Prediction API evaluates synthetic history without names or raw prices", async () => {
  const { predictionInput } = require("../src/prediction");
  const item = {
    id: "new",
    kind: "head",
    reason: "sale",
    price: 550,
    rate: 220,
  };
  const rows = Array.from({ length: 80 }, (_, i) => ({
    ...item,
    id: String(i),
    reason: i % 2 ? "need" : "sale",
    status: i % 2 ? "bought" : "saved",
    updated: i + 2,
    frozenAt: 1,
  }));
  const request = predictionInput(item, rows, 100);
  const response = await fetch(base + "/v1/prediction", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(request),
    signal: AbortSignal.timeout(30000),
  });
  assert.equal(response.status, 200);
  const value = await response.json();
  assert.equal(value.status, "ready");
  assert.equal(value.validation_size, 20);
  assert.ok(value.probability > 0.7);
});
test("Unexpected personal fields are rejected", async () => {
  const input = queryFor(example(), 7);
  input.decisions[0].note = "private test value";
  const response = await report(input);
  assert.equal(response.status, 422);
});
