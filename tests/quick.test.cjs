require("tsx/cjs");
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { amount, splitPaste } = require("../src/domain/quick.ts");
const {
  priceLabel,
  rememberQuote,
  lastSeen,
} = require("../src/domain/observations.ts");
const { blank, merge } = require("../src/domain.ts");
const { recordsSchema } = require("../src/domain/validation.ts");
const { destination } = require("../src/domain/mobile.ts");
test("Turkish lira input and display agree", () => {
  for (const n of [0.25, 99, 1299.9, 129999, 9999999.99])
    assert.equal(amount(priceLabel(n)), n);
  assert.equal(amount("1.299,90 TL"), 1299.9);
  assert.equal(amount("invalid"), 0);
});
test("shared links preserve TRY amount without using promotions", () => {
  const text = "Spor Ayakkabı\n₺1.299,90\nhttps://ty.gl/abc?tracking=x";
  const item = splitPaste(
    destination("thaw-share://add?text=" + encodeURIComponent(text)).url,
  );
  assert.equal(item.target, "https://ty.gl/abc");
  assert.equal(item.price, "1299.9");
  assert.equal(item.name, "Spor Ayakkabı");
  assert.equal(splitPaste("500 TL indirim https://ty.gl/a").price, "");
  assert.equal(splitPaste("https://www.trendyol.com.fake.org/abc").target, "");
});
test("local observations take precedence only for the same product, keeping the date", () => {
  const row = {
    name: "Mavi",
    price: 1999.5,
    url: "https://www.trendyol.com/mavi-p-23",
    at: Date.now(),
  };
  const local = rememberQuote(blank(), row);
  const parsed = recordsSchema.parse(merge(blank(), local));
  assert.deepEqual(lastSeen(parsed, row.url), row);
  assert.equal(lastSeen(parsed, row.url + "1"), undefined);
  assert.equal(lastSeen(blank(), row.url), undefined);
});
