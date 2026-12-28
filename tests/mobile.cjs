const { chromium } = require("playwright");
const assert = require("node:assert/strict");
async function main() {
  const browser = await chromium.launch(
    process.env.EDGE_TEST ? { channel: "msedge" } : {},
  );
  const email = "mobile-" + Date.now() + "@example.org";
  const base = "http://127.0.0.1:8081/";
  const pages = [];
  async function session(create) {
    const p = await browser.newPage({ viewport: { width: 390, height: 844 } });
    pages.push(p);
    p.setDefaultTimeout(15000);
    p.on("pageerror", (error) => console.log(error.stack));
    const click = (t) => p.getByText(t, { exact: true }).click();
    await p.goto(base, { timeout: 90000 });
    await click("Atla");
    await p.getByLabel("Profil", { exact: true }).click();
    await click("Hesaba bağlan");
    await p
      .getByText("Yerel test ortamı. Gerçek parolanı kullanma.", {
        exact: true,
      })
      .waitFor();
    if (create) await click("Yeni hesap oluştur");
    await p.getByLabel("E-posta", { exact: true }).fill(email);
    await p.getByLabel("Parola", { exact: true }).fill("local-test-only");
    if (create) await click("Kaydol");
    else await p.getByText("Giriş yap", { exact: true }).last().click();
    await p.getByText("Link Yapıştır", { exact: true }).waitFor();
    return p;
  }
  try {
    const a = await session(true),
      b = await session(false);
    const click = (t) => a.getByText(t, { exact: true }).click();
    const url = "https://www.apple.com/test?ref=private";
    await a.evaluate((link) => {
      location.hash = "thaw://add?url=" + encodeURIComponent(link);
    }, url);
    assert.equal(
      await a.getByLabel("Ürün bağlantısı · isteğe bağlı").inputValue(),
      url,
    );
    await a.context().setOffline(true);
    await a.getByText(/Çevrimdışı ·/).waitFor();

    await a.getByLabel("Ürün adı", { exact: true }).fill("TestMobile");
    await a.getByLabel("Fiyat (₺)", { exact: true }).fill("3700");
    await click("Ürünü Dondur");

    await a.getByText("TestMobile", { exact: true }).waitFor();
    assert.equal(await b.getByText("TestMobile", { exact: true }).count(), 0);
    await a.context().setOffline(false);
    await b
      .getByText("TestMobile", { exact: true })
      .waitFor({ timeout: 45000 });
    await b.getByText("TestMobile", { exact: true }).click();
    await b.getByText("Ürünü paylaş", { exact: true }).waitFor();
    await b.evaluate(() => {
      location.hash = "thaw://home";
    });
    await b.getByText("TestMobile", { exact: true }).waitFor();
    await a.evaluate(() => {
      location.hash = "thaw://profile";
    });
    await a.getByLabel("Ayarlar", { exact: true }).click();
    await click("Hesabı ve verileri sil");
    await a
      .getByLabel("Mevcut parola", { exact: true })
      .fill("local-test-only");
    await click("Kalıcı olarak sil");
    await a.getByText("Link Yapıştır", { exact: true }).waitFor();
    await b
      .getByText("TestMobile", { exact: true })
      .waitFor({ state: "detached" });
    console.log(
      "PASS deep links, offline creation, second client sync and share control",
    );
  } catch (e) {
    for (const p of pages)
      if (!p.isClosed())
        console.log((await p.locator("body").innerText()).slice(-340));
    throw e;
  } finally {
    await browser.close();
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
