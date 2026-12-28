require("tsx/cjs");
const test = require("node:test"),
  assert = require("node:assert/strict");
const { queryFor, example, summarize } = require("../src/insights");
const { blank, change, report } = require("../src/domain");
const today = new Date(2024, 2, 5, 10);
const decision = {
  updated: today.valueOf(),
  price: 10.25,
  rate: 20.5,
  status: "saved",
  kind: "shoe",
};
test("only anonymized final decisions leave the device", () => {
  const row = {
    ...decision,
    name: "private",
    note: "private",
    url: "private",
    id: 42,
  };
  const body = queryFor(
    [row, { ...row, status: "open" }, { ...row, status: "deleted" }],
    7,
    today,
  );
  assert.deepEqual(body.decisions, [
    {
      day: "2024-03-05",
      status: "saved",
      minutes: 30,
      category: "shoe",
      kurus: 1025,
    },
  ]);
});
test("local midnight and leap day map to adjacent windows", () => {
  const history = [0, 6, 7, 13, 14, -1].map((age) => ({
    ...decision,
    updated: new Date(2024, 2, 5 - age, 0, 0).valueOf(),
  }));
  const r = summarize(queryFor(history, 7, today));
  assert.equal(r.buckets[0].start, "2024-02-28");
  assert.equal(r.buckets[1].start, "2024-02-29");
  assert.equal(r.current.saved, 2);
  assert.equal(r.previous.saved, 2);
});
for (const days of [7, 30, 90])
  test(days + " days preserve totals across categories and bars", () => {
    const body = queryFor(example(today), days, today),
      r = summarize(body);
    assert.equal(r.buckets.length, days === 7 ? 7 : 6);
    assert.equal(r.buckets.at(-1).end, body.end);
    for (const key of Object.keys(r.current))
      assert.equal(
        r.buckets.reduce((n, b) => n + b[key], 0),
        r.current[key],
      );
    assert.equal(
      Object.values(r.categories).reduce((a, b) => a + b, 0),
      r.current.saved_kurus,
    );
  });
test("purchases never count toward protected time", () => {
  const r = summarize(queryFor([{ ...decision, status: "bought" }], 7, today));
  assert.deepEqual(r.current, {
    bought: 1,
    saved: 0,
    saved_kurus: 0,
    spent_kurus: 1025,
    minutes: 0,
  });
});
test("money arithmetic stays in kuruş", () => {
  const data = {
    products: {
      a: { ...decision, price: 0.1 },
      b: { ...decision, price: 0.2 },
    },
  };
  assert.equal(report(data).budget, 0.3);
  assert.equal(
    summarize(queryFor(Object.values(data.products), 7, today)).current
      .saved_kurus,
    30,
  );
});
test("a stale detail screen cannot override an extension", () => {
  const item = { ...decision, id: "x" };
  const first = change(blank(), item, "open", 0, 1);
  const second = change(first, first.products.x, "open", 7, 10);
  assert.equal(change(second, first.products.x, "saved", 0, 61000), second);
  assert.equal(change(second, first.products.x, "open", -1), second);
  const initial = blank();
  assert.equal(change(initial, item, "bought"), initial);
});
