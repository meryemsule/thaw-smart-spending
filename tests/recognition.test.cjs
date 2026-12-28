require("tsx/cjs");
const test = require("node:test"),
  assert = require("node:assert/strict");
const { readListing } = require("../src/domain/recognition.ts");
const { iconFor, icons } = require("../src/productIcons.ts");
test("ignore financing, discounts, shipping and ratings", () => {
  assert.deepEqual(
    readListing(
      "Trendyol\nApple iPhone 18 Pro 256 GB\n4,7\n129.999,00 TL\n12 taksit 12.500 TL\n100 TL kupon\nSepete Ekle",
    ),
    { name: "Apple iPhone 18 Pro 256 GB", prices: [129999] },
  );
  assert.deepEqual(
    readListing("Samsung Galaxy Watch\nListe fiyatı 8.999 TL\nSepette 7.499 TL")
      .prices,
    [7499, 8999],
  );
  assert.deepEqual(readListing("Kargo 49,90 TL\nTaksit 100 TL").prices, []);
});
test("product icons adapt without changing reporting categories", () => {
  const names = [
    "Apple Watch",
    "iPhone 18 Pro",
    "iPad Air",
    "MacBook Pro",
    "Canon EOS",
    "Xbox",
    "Güneş Gözlüğü",
    "Kitap",
    "Tişört",
    "Kahve makinesi",
    "Parfüm",
  ];
  assert.deepEqual(
    new Set(names.map((n) => iconFor(n, "box"))),
    new Set(Object.keys(icons)),
  );
  assert.equal(iconFor("Laptop çantası", "bag"), "bag");
  assert.equal(iconFor("Bir ürün", "box"), "box");
});
