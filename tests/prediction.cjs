require("tsx/cjs");
const { chromium } = require("playwright");
const { blank } = require("../src/domain");
const assert = require("node:assert/strict");
async function main() {
  const browser = await chromium.launch(
    process.env.EDGE_TEST ? { channel: "msedge" } : {},
  );
  try {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
    });
    const click = (name) => page.getByText(name, { exact: true }).click();
    const state = blank(),
      now = Date.now();
    for (let i = 0; i < 80; i++) {
      const id = "demo-" + i;
      state.products[id] = {
        id,
        kind: "head",
        price: 550,
        rate: 350,
        name: "Test",
        note: "secret",
        url: "",
        status: i % 2 ? "bought" : "saved",
        reason: i % 2 ? "need" : "sale",
        updated: now - 100 + i,
        frozenAt: now - 100000,
        until: now - 1000,
        incomeBand: 0,
      };
    }
    await page.addInitScript(
      (data) => localStorage.setItem("thaw:v2:local", JSON.stringify(data)),
      state,
    );
    await page.goto("http://127.0.0.1:8081");
    await click("Link Yapıştır");

    await page.getByLabel("Ürün adı", { exact: true }).fill("Deneme");
    await page.getByLabel("Fiyat (₺)", { exact: true }).fill("550");
    await click("Süre ve not");
    await click("Alma nedeni ve tahmin ⌄");
    await click("İndirimi kaçırmamak");
    await click("Bu üründen vazgeçer miyim?");
    const response = page.waitForResponse(
      (r) =>
        r.url().endsWith("/v1/prediction") && r.request().method() === "POST",
    );
    await click("Gönder ve hesapla");
    const res = await response;
    assert.equal(res.status(), 200);
    assert.doesNotMatch(res.request().postData(), /Deneme|secret|demo-/);
    const result = await res.json();
    assert.equal(result.status, "ready");
    await page
      .getByText(
        "Tahmini vazgeçme olasılığın · %" +
          Math.round(result.probability * 100),
        { exact: true },
      )
      .waitFor();
    assert.equal(result.comparison.length, 2);
    assert.equal(result.influences[0].feature, "reason");
    await click("Modelleri karşılaştır");
    await page.getByText(/Random Forest/).waitFor();
    await page.getByText(/Lojistik regresyon/).waitFor();
    if (process.env.CAPTURE) {
      await page.getByText(/Lojistik regresyon/).scrollIntoViewIfNeeded();
      await page.screenshot({
        path: process.env.CAPTURE + "/comparison25.png",
      });
    }
    console.log("PASS opt-in prediction with synthetic history");
  } finally {
    await browser.close();
  }
}
main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
