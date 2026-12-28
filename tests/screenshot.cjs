const { chromium } = require("playwright");
const assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch(
    process.env.EDGE_TEST ? { channel: "msedge" } : {},
  );
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const field = (n) => page.getByLabel(n, { exact: true });
  const click = (n) => page.getByText(n, { exact: true }).click();
  page.on("pageerror", (e) => console.error(e.stack));
  page.on("console", (msg) => {
    if (msg.type() === "error") console.error(msg.text().slice(0, 150));
  });
  page.on("response", (r) => {
    if (r.status() >= 400) console.log(r.status(), r.url().slice(0, 95));
  });
  try {
    await page.setContent(
      '<body style="text-align:center;font:16px Arial;color:#20212b;padding:14px"><div>Ürün Detayı</div><div style="height:245px;margin:22px;background:#edf1f5;border-radius:30px"></div><h2>Apple iPhone 18 Pro 256 GB</h2><p>Ücretsiz kargo</p><h1>129.999,00 TL</h1><p>12 taksit 12.500 TL</p><h3>Sepete Ekle</h3></body>',
    );
    const png = await page.screenshot();
    await page.goto(process.env.PREVIEW || "http://127.0.0.1:8081/", {
      timeout: 90000,
    });
    if (process.env.PREVIEW) await page.context().setOffline(true);
    await click("Atla");
    const chooser = page.waitForEvent("filechooser");
    await click("Ekran görüntüsünden ekle");
    await (
      await chooser
    ).setFiles({ name: "ornek.png", mimeType: "image/png", buffer: png });
    await field("Ürün adı").waitFor({ timeout: 35000 });
    await page.waitForTimeout(900);
    console.log(
      await field("Ürün adı").inputValue(),
      await field("Fiyat (₺)").inputValue(),
    );
    if (process.env.CAPTURE)
      await page.screenshot({ path: process.env.CAPTURE + "/photo30.png" });
    assert.match(await field("Ürün adı").inputValue(), /iphone/i);
    assert.equal(await field("Fiyat (₺)").inputValue(), "129.999,00");
    await click("Ürünü Dondur");
    await page
      .getByText(/iPhone/i)
      .first()
      .waitFor();
    console.log("PASS screenshot recognition");
  } catch (e) {
    console.log((await page.locator("body").innerText()).slice(-370));
    throw e;
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
