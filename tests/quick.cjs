const { chromium } = require("playwright");
const assert = require("node:assert/strict");
async function run() {
  const browser = await chromium.launch(
    process.env.EDGE_TEST ? { channel: "msedge" } : {},
  );
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  page.on("pageerror", (e) => console.log(e.stack));
  page.setDefaultTimeout(12500);
  const click = (t) => page.getByText(t, { exact: true }).click();
  const field = (t) => page.getByLabel(t, { exact: true });
  const link = field("Ürün bağlantısı · isteğe bağlı"),
    price = field("Fiyat (₺)"),
    name = field("Ürün adı");
  const capture = async (key) => {
    if (process.env.CAPTURE) {
      await page.waitForTimeout(400);
      await page.screenshot({ path: process.env.CAPTURE + "/" + key + ".png" });
    }
  };
  let calls = [];
  await page.route("**/product", async (route) => {
    const url = route.request().postDataJSON().url;
    calls.push(url);
    if (url.endsWith("/missing"))
      return route.fulfill({ status: 422, json: {} });
    if (url.endsWith("/second")) await new Promise((r) => setTimeout(r, 600));
    await route.fulfill({ json: { name: "Mavi kulaklık", price: 1299.9 } });
  });
  try {
    await page.goto("http://127.0.0.1:8081", { timeout: 90000 });
    await click("Atla");
    await click("Link Yapıştır");
    await capture("empty29");
    await link.fill("Şuna bak! https://ty.gl/abc?tracking=x");
    await page.waitForFunction(() =>
      Array.from(document.querySelectorAll("input")).some(
        (n) => n.value === "1.299,90",
      ),
    );
    assert.deepEqual(calls, ["https://ty.gl/abc"]);
    assert.equal(await name.inputValue(), "Mavi kulaklık");
    await capture("auto29");
    await click("Ürünü Dondur");
    await page.getByText("Mavi kulaklık", { exact: true }).waitFor();
    await click("Link Yapıştır");
    await link.fill("https://ty.gl/second");
    await page.waitForRequest(
      (r) => r.url().endsWith("/product") && r.method() === "POST",
    );
    await price.fill("1.200,50");
    await name.fill("Kalem");
    await page.waitForTimeout(850);
    assert.equal(await price.inputValue(), "1.200,50");
    assert.equal(await name.inputValue(), "Kalem");
    await link.fill("https://ty.gl/missing");
    await page.getByText(/Fiyat bulunamadı/).waitFor();
    assert.equal(await price.inputValue(), "");
    await price.fill("250");
    await click("Ürünü Dondur");
    await page.getByText("Ürün", { exact: true }).waitFor();
    await click("Elle ekle");
    assert.equal(await link.count(), 0);
    await price.fill("790");
    await name.fill("Kitap");
    await click("Ürünü Dondur");
    await page.getByText("Kitap", { exact: true }).waitFor();
    await field("Profil").click();
    await capture("profile29");
    await page.unroute("**/product");
    await page.route("**/product", (route) =>
      route.fulfill({ status: 422, json: {} }),
    );
    await page.reload();
    await click("Link Yapıştır");
    await link.fill("https://ty.gl/second");
    await page.getByText(/Son görülen/).waitFor();
    await page.waitForTimeout(700);
    assert.equal(await price.inputValue(), "1.299,90");
    await price.fill("980");
    assert.equal(await page.getByText(/Son görülen/).count(), 0);
    console.log(
      "PASS auto lookup, manual override, missing price and one-tap freeze",
    );
  } catch (e) {
    console.log((await page.locator("body").innerText()).slice(-380));
    throw e;
  } finally {
    await browser.close();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
