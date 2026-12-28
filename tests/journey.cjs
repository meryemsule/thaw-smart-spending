// Exercise the real one-minute freeze cycle in a clean browser profile.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
async function journey() {
  const browser = await chromium.launch(
    process.env.EDGE_TEST ? { channel: "msedge" } : {},
  );
  try {
    const p = await browser.newPage({ viewport: { width: 390, height: 844 } });
    p.setDefaultTimeout(18000);
    const errors = [];
    p.on("pageerror", (e) => {
      errors.push(e.message);
      console.error(e.message);
    });
    const text = (name) => p.getByText(name, { exact: true });
    const click = (name) => text(name).click();
    const fill = (label, value) =>
      p.getByLabel(label, { exact: true }).fill(value);
    const capture = async (name) => {
      if (process.env.CAPTURE) {
        await p.waitForTimeout(420);
        await p.screenshot({ path: process.env.CAPTURE + "/" + name + ".png" });
      }
    };
    await p.goto(process.env.PREVIEW || "http://127.0.0.1:8081/", {
      timeout: 90000,
    });
    await click("Atla");
    await click("Link Yapıştır");

    await fill("Ürün adı", "Mavi kulaklık");
    await fill("Fiyat (₺)", "2400");
    if (process.env.PWA_TEST) {
      const pick = p.waitForEvent("filechooser");
      await p.getByLabel("Ürün fotoğrafı ekle").click();
      await (
        await pick
      ).setFiles({
        name: "photo.png",
        mimeType: "image/png",
        buffer: await p.screenshot(),
      });
      await p.getByLabel("Fotoğrafı kaldır").waitFor();
    }
    await click("Süre ve not");
    await click("Alma nedeni ve tahmin ⌄");
    await click("İndirimi kaçırmamak");
    await click("1 dakika · kısa deneme");
    await capture("reasons");
    await click("Kasaya Kilitle");
    await click("Mavi kulaklık");
    await p.getByText(/Donmuş/).waitFor();
    await capture("frozen");
    if (process.env.PWA_TEST) {
      const cube = p.getByLabel("Buzu döndür");
      const { x, y, width, height } = await cube.boundingBox();
      const polygon = cube.locator("polygon").first();
      const before = await polygon.getAttribute("points");
      await p.mouse.move(x + 30, y + height / 2);
      await p.mouse.down();
      await p.mouse.move(x + width - 15, y + height / 2, { steps: 12 });
      await p.mouse.up();
      await p.waitForTimeout(250);
      assert.notEqual(before, await polygon.getAttribute("points"));
      assert.ok(await cube.locator("img").count());
    }
    await p.getByText(/Eriyor/).waitFor({ timeout: 34000 });
    await capture("melting");
    await p.getByText(/Çatlıyor/).waitFor({ timeout: 23000 });
    await capture("cracks");
    await click("Vazgeçtim");
    await capture("snow");
    await click("Hedefe bağla");
    await click("Hedef oluştur");
    await fill("Hedef adı", "Yaz tatili");
    await fill("Hedef tutarı (₺)", "20000");
    await fill("Toplam birikimim (₺)", "7500");
    await click("Kaydet");
    await click("Yaz tatili");
    await text("Potansiyel tasarruf · ₺2.400").waitFor();
    await text("%37").waitFor();
    if (process.env.PWA_TEST) {
      await click("Bu tutarı ayırdım");
      await text("%49").waitFor();
      await p.reload();
      await p.getByLabel("Profil", { exact: true }).click();
      await click("Hedeflerim");
      await text("%49").waitFor();
      await click("Mavi kulaklık");
      await click("Kumbara kaydını geri al");
      await text("%37").waitFor();
    }
    await click("Birikimi düzenle");
    await fill("Toplam birikimim (₺)", "10000");
    await click("Kaydet");
    await p.reload();
    await p.getByLabel("Profil", { exact: true }).click();
    await click("Hedeflerim");
    await text("%50").waitFor();
    await capture("goals");
    await p.getByLabel("Geri", { exact: true }).click();
    const response = process.env.PREVIEW
      ? null
      : p.waitForResponse(
          (r) =>
            r.url().endsWith("/v1/insights") && r.request().method() === "POST",
        );
    await click("Dürtü Analizi & İstatistikler");
    if (response)
      assert.deepEqual((await (await response).json()).reasons.sale, {
        saved: 1,
        bought: 0,
      });
    await text("1/1 · %100").waitFor();
    await capture("reasonReport");
    assert.deepEqual(errors, []);
    console.log("PASS ice, reasons, goals, storage and report");
  } finally {
    await browser.close();
  }
}
journey().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
