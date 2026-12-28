require("tsx/cjs");
// Run against a local THAW development server in a new browser context.
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const { blank } = require("../src/domain");
async function main() {
  const browser = await chromium.launch(
    process.env.EDGE_TEST ? { channel: "msedge" } : {},
  );
  try {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
    });
    page.setDefaultTimeout(30000);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const click = (name) => page.getByText(name, { exact: true }).click();
    await page.goto("http://127.0.0.1:8081/", { timeout: 90000 });
    await click("Atla");
    await page.getByLabel("Profil", { exact: true }).click();
    await click("Dürtü Analizi & İstatistikler");
    await click("Örnek raporu incele");
    for (const days of [30, 90, 7]) {
      await click(days + " gün");
      const bars = page.locator('[role=button][aria-label*="₺"]');
      assert.equal(await bars.count(), days === 7 ? 7 : 6);
      await bars.first().click();
      await page.getByText(/ · .*₺.* · .* karar/).waitFor();
    }
    await click("Geri dön");
    await page.getByText("Bu dönemde karar yok").waitFor();
    const state = blank();
    state.products.sample = {
      id: "sample",
      updated: Date.now(),
      name: "Private",
      note: "Not for API",
      status: "saved",
      kind: "shoe",
      price: 1050,
      rate: 350,
    };
    await page.evaluate(
      (s) => localStorage.setItem("thaw:v2:local", JSON.stringify(s)),
      state,
    );
    await page.reload();
    await page.getByLabel("Profil", { exact: true }).click();
    const response = page.waitForResponse(
      (r) =>
        r.url().endsWith("/v1/insights") && r.request().method() === "POST",
    );
    await click("Dürtü Analizi & İstatistikler");
    const res = await response;
    assert.equal(res.status(), 200);
    assert.equal((await res.json()).current.minutes, 180);
    assert(!res.request().postData().includes("Private"));
    await page.getByText("3 saat emek", { exact: true }).waitFor();
    await page.route("**/v1/insights", (r) => r.abort());
    await click("30 gün");
    await page.getByText(/Rapor cihazda hesaplandı/).waitFor();
    await page.getByText("3 saat emek", { exact: true }).waitFor();
    assert.deepEqual(errors, []);
    console.log(
      "PASS demo, period controls, chart selection, FastAPI and offline fallback",
    );
  } finally {
    await browser.close();
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
