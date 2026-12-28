require("tsx/cjs");
const test = require("node:test"),
  assert = require("node:assert/strict");
const {
  day,
  weekly,
  suggest,
  matching,
  monthCard,
} = require("../src/domain/coach");
const { recordsSchema, quoteSchema } = require("../src/domain/validation");
const { blank } = require("../src/domain");
const now = new Date(2026, 11, 15, 12).getTime();
const rows = Array.from({ length: 6 }, (_, i) => ({
  id: "p" + i,
  status: i < 4 ? "saved" : "bought",
  kind: "shoe",
  name: "Mavi spor",
  url: "https://www.trendyol.com/test/item-p-12534",
  price: 100,
  rate: 25,
  note: "",
  updated: now,
  frozenAt: now - (i < 3 ? 7 : 14) * day,
  until: now,
  mood: "calm",
  intent: "want",
}));
test("coaching only uses comparable completed decisions", () => {
  assert.equal(suggest(rows.slice(0, 4), "shoe", 100), undefined);
  assert.equal(suggest(rows, "shoe", 100).key, 7);
  assert.equal(suggest(rows, "shoe", 1000000), undefined);
  assert.equal(weekly(rows, now).mood.total, 200);
  assert.equal(weekly(rows, now + 8 * day).n, 0);
});
test("card counts by event date and omits identities", () => {
  const card = monthCard(
    [
      ...rows,
      { ...rows[0], decidedAt: now - 40 * day, frozenAt: now - 60 * day },
    ],
    new Date(now),
  );
  assert.deepEqual(card, { frozen: 6, count: 4, amount: 400, hours: 16 });
});
test("duplicate URL and names, deletion and preferences", () => {
  const data = blank();
  data.settings.avatar = 11;
  data.settings.nickname = "Ay";
  data.products.p0 = rows[0];
  assert.equal(
    matching(data, "", "https://trendyol.com/other-p-12534?x=2", "").id,
    "p0",
  );
  assert.equal(matching(data, "", "", "MAVİ spor").id, "p0");
  assert.equal(recordsSchema.parse(data).products.p0.mood, "calm");
  data.products.p0.status = "deleted";
  assert.equal(matching(data, "", "", "Mavi spor"), undefined);
  assert.equal(
    quoteSchema.parse({
      name: "x",
      price: 5,
      image: "https://untrusted.invalid/p",
    }).image,
    undefined,
  );
});
test("store metadata can return a photo independently of price", async () => {
  const { parse } = await import("../scripts/shop.mjs");
  const image = "https://cdn.dsmcdn.com/1.jpg";
  const html =
    '<script type="application/ld+json">' +
    JSON.stringify({
      "@type": "Product",
      name: "Kalem",
      image: [image],
      offers: { price: 12.5, priceCurrency: "TRY" },
    }) +
    "</script>";
  assert.deepEqual(parse(html), { name: "Kalem", price: 12.5, image });
  assert.equal(parse(html.replace("TRY", "USD")).price, null);
});
