require("tsx/cjs");
const test = require("node:test"),
  assert = require("node:assert/strict");
const { blank, change, merge, report, rate, time } = require("../src/domain");
const p = { id: "p", price: 30000, rate: 350 };
test("hourly rate and wait", () => {
  assert.equal(rate(blank().settings), 350);
  let s = change(blank(), p, "open", 7, 10);
  assert.equal(s.products.p.until, 604800010);
  assert.equal(change(s, s.products.p, "saved", 0, 15), s);
});
test("one-minute wait, saved exactly once", () => {
  let a = change(blank(), p, "open", 0, 1);
  assert.equal(a.products.p.until, 60001);
  let b = change(a, a.products.p, "saved", 0, 60001);
  assert.equal(report(b).budget, 30000);
  assert.equal(time(report(b).hours), "86 saat");
  assert.equal(change(b, b.products.p, "bought"), b);
});
test("purchase and deletion", () => {
  let a = change(blank(), p, "open", 0, 1);
  assert.equal(report(change(a, a.products.p, "bought", 0, 70000)).budget, 0);
  let d = change(a, p, "deleted", 0, 2);
  assert.equal(report(merge(d, a)).active.length, 0);
  assert.equal(report(merge(a, d)).active.length, 0);
});
test("separate records merge", () => {
  let a = change(blank(), p, "open", 7);
  let b = change(blank(), { ...p, id: "b" }, "open", 14);
  assert.equal(report(merge(a, b)).active.length, 2);
});
