const { chromium } = require("playwright");
const assert = require("node:assert/strict");
async function run() {
  const browser = await chromium.launch(
    process.env.EDGE_TEST ? { channel: "msedge" } : {},
  );
  const p = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const click = (name) => p.getByText(name, { exact: true }).click(),
    field = (name) => p.getByLabel(name, { exact: true });
  p.on("pageerror", (e) => console.error(e.message));
  try {
    await p.goto(process.env.PREVIEW || "http://127.0.0.1:8081/", {
      timeout: 90000,
    });
    await click("Atla");
    await click("Link Yapıştır");

    await click("Kod veya fiyat tara");
    await field("Barkod veya QR bağlantısı").fill("8691234567890");
    await click("Kodu kullan");
    await field("Ürün adı").fill("Test-Kulaklık");
    await field("Fiyat (₺)").fill("2400");
    await click("Ürünü Dondur");

    await click("Test-Kulaklık");
    await click("Fiyat takibi");
    await p.getByText("8691234567890", { exact: true }).first().waitFor();
    for (const price of ["2000", "1700"]) {
      await field("Mağaza").fill("Deneme");
      await field("Gözlenen fiyat (₺)").fill(price);
      await click("Fiyat kaydet");
    }
    await p.getByText("Fiyat düştü", { exact: true }).waitFor();
    await p.waitForFunction(() =>
      localStorage.getItem("thaw:v2:local")?.startsWith("enc1:"),
    );
    assert.ok(
      !(await p.evaluate(() =>
        JSON.stringify(localStorage).includes("Test-Kulaklık"),
      )),
    );
    await p.reload();
    await field("Profil").click();
    await field("Ayarlar").click();
    const [download] = await Promise.all([
      p.waitForEvent("download"),
      click("Verilerimi dışa aktar"),
    ]);
    const json = require("node:fs").readFileSync(await download.path(), "utf8");
    assert.ok(json.includes("Test-Kulaklık") && json.includes("1700"));
    await click("Yerel kayıtları sil");
    await click("Kalıcı olarak sil");
    await p.getByText("Atla", { exact: true }).waitFor();
    assert.equal(
      await p.evaluate(() => localStorage.getItem("thaw:v2:local")),
      null,
    );
    console.log(
      "PASS code, price drop, encryption, persistence, export and erase",
    );
  } catch (e) {
    console.log((await p.locator("body").innerText()).slice(-450));
    throw e;
  } finally {
    await browser.close();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
