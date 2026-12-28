const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
async function run() {
  const browser = await chromium.launch(
    process.env.EDGE_TEST ? { channel: "msedge" } : {},
  );
  const p = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  p.setDefaultTimeout(14000);
  const errors = [];
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.log(e.message);
  });
  const click = (name) => p.getByText(name, { exact: true }).click(),
    label = (name) => p.getByLabel(name, { exact: true });
  try {
    await p.goto(process.env.PREVIEW || "http://127.0.0.1:8091/", {
      timeout: 60000,
    });
    await click("Atla");
    await label("Profil").click();
    await p.getByLabel(/Avatarı değiştir/).click();
    await label("Tilki").click();
    await p.getByLabel(/Avatarı değiştir/).click();
    await label("Kullanıcı adı").fill("Deniz");
    await click("Kaydet");
    await label("Ayarlar").click();
    await click("Lavanta");
    await click("Kumbara");
    await p.reload();
    await click("Hayal kumbarası");
    await p.reload();
    await label("Profil").click();
    await p.getByText("Deniz", { exact: true }).waitFor();
    await click("Dürtü Analizi & İstatistikler");
    await p.getByText(/Haftalık koçum/).click();
    await p.getByText(/0\/5 karar/).waitFor();
    await click("Aylık tasarruf kartım");
    await p.locator("#monthly-thaw").scrollIntoViewIfNeeded();
    if (process.env.CAPTURE)
      await p.screenshot({ path: process.env.CAPTURE + "/card34.png" });
    await p.evaluate(() => {
      Object.defineProperty(navigator, "canShare", { value: () => false });
    });
    const download = p.waitForEvent("download");
    await click("Kartı paylaş");

    const file = await download;
    const bytes = require("fs").readFileSync(await file.path());
    assert.equal(bytes.readUInt32BE(16), 1080);
    assert.equal(bytes.readUInt32BE(20), 1350);
    await p.reload();
    await click("Link Yapıştır");
    await p.route("**/api/product", (route) =>
      route.fulfill({
        json: {
          name: "Spor ayakkabı",
          price: 1200,
          image: "https://cdn.dsmcdn.com/test.jpg",
        },
      }),
    );
    await p.route("https://cdn.dsmcdn.com/**", (route) =>
      route.fulfill({ body: bytes, contentType: "image/png" }),
    );
    await label("Ürün bağlantısı · isteğe bağlı").fill(
      "https://www.trendyol.com/marka/ayakkabi-p-1234",
    );

    await p
      .locator("img[src*='dsmcdn']")
      .first()
      .waitFor({ state: "attached" });
    assert.equal(await label("Ürün adı").inputValue(), "Spor ayakkabı");
    await click("Süre ve not");
    await click("Alma nedeni ve tahmin ⌄");
    await click("İstek");
    await click("Mutlu");
    await click("Kasaya Kilitle");
    await click("Link Yapıştır");
    await label("Ürün adı").fill("Spor ayakkabı");
    await p.getByText(/Benzer ürünü/).waitFor();
    assert.deepEqual(errors, []);
    console.log(
      "PASS avatar, nickname, theme, jar home, coach, PNG, mock listing photo, intent, mood and duplicate",
    );
  } finally {
    await browser.close();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
