require("tsx/cjs");
const test = require("node:test"),
  assert = require("node:assert/strict");
const {
  priceCandidates,
  scanValue,
  storeUrl,
  recordPrices,
  latest,
  tracking,
} = require("../src/domain/prices.ts");
test("OCR labels and code boundaries", () => {
  assert.deepEqual(
    priceCandidates("8691234567890\n1.299,90 TL\n₺ 249\n249 TL"),
    [1299.9, 249],
  );
  assert.equal(scanValue("8691234567890").barcode, "8691234567890");
  assert.equal(scanValue("javascript:foo"), null);
  assert.equal(storeUrl("https://www.apple.com.example.org/a"), "");
  assert.equal(
    storeUrl("https://www.apple.com/a?ref=ad"),
    "https://www.apple.com/a",
  );
});
test("track by store without changing the frozen amount", () => {
  const p = { price: 300, updated: 1, url: "" };
  let t = tracking(p);
  for (let at = 2; at <= 80; at++) {
    const { next, drops } = recordPrices(t, [
      { at, price: 300 - at, source: "ABC" },
    ]);
    assert.equal(drops.length, at === 2 ? 0 : 1);
    t = next;
  }
  assert.equal(t.history.length, 60);
  assert.equal(latest(t.history)[0].price, 220);
  assert.equal(p.price, 300);
});
