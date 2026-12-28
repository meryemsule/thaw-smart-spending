require("tsx/cjs");
const { test } = require("node:test"),
  assert = require("node:assert/strict");
const { finances, simulate, achievements } = require("../src/finance");
const { blank } = require("../src/domain");
const { reportHtml } = require("../src/reportHtml");
const date = (month, day) => new Date(2024, month, day, 12).getTime();
const item = {
  kind: "bag",
  price: 100.25,
  rate: 100,
  status: "saved",
  updated: date(2, 5),
  decidedAt: date(1, 29),
  note: "private",
  name: "secret",
};
test("Leap day, local decision date, future decisions and monthly boundaries", () => {
  const rows = [
    item,
    { ...item, status: "bought" },
    { ...item, decidedAt: date(2, 1) },
    { ...item, status: "open" },
  ];
  const month = finances(rows, 2024, 1);
  assert.equal(month.buckets.length, 29);
  assert.deepEqual(month.buckets[28], {
    spent: 10025,
    saved: 10025,
    minutes: 60,
    skips: 1,
    purchases: 1,
  });
  const year = finances(rows, 2024, null, date(1, 29));
  assert.deepEqual(year.sum, month.sum);
  assert.deepEqual(year.categories.bag, month.sum);
  assert.equal(finances(rows, 2024, null).sum.saved, 20050);
});
test("Income simulation keeps expenses fixed and includes purchases only once", () => {
  const settings = blank().settings;
  assert.deepEqual(simulate(settings, 20, 5050), {
    income: 6720000,
    expenses: 3920000,
    saving: 672000,
    remaining: 2122950,
  });
  assert.equal(settings.income, 56000);
});
test("Badges use live records and actual goal savings", () => {
  const data = blank();
  data.products.removed = { id: "removed", status: "deleted", updated: 0 };
  assert.equal(
    achievements(data).some((b) => b.earned),
    false,
  );
  for (let i = 0; i < 5; i++)
    data.products[i] = { ...item, id: String(i), price: 2000, rate: 100 };
  data.goals.one = { actual: 0, target: 5000 };
  assert.deepEqual(
    achievements(data).map((b) => b.earned),
    [true, true, true, true, false],
  );
  data.goals.one.actual = 5000;
  assert.ok(achievements(data).every((b) => b.earned));
});
test("PDF contains aggregate values only and clearly marks samples", () => {
  const report = finances([item], 2024, 1);
  const html = reportHtml(report, false, true, { bag: 125000 });
  assert.match(html, /ÖRNEK VERİLER/);
  assert.match(html, /₺100,25/);
  assert.match(html, /₺1.250/);
  assert.doesNotMatch(html, /secret|private/);
  assert.match(reportHtml(report, true, false, {}), /PERSONAL REPORT/);
});
