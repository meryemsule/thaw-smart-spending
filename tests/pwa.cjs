const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
async function main() {
  const browser = await chromium.launch(
    process.env.EDGE_TEST ? { channel: "msedge" } : {},
  );
  try {
    const p = await browser.newPage({
      viewport: { width: 375, height: 812 },
      isMobile: true,
      hasTouch: true,
    });
    p.setDefaultTimeout(16000);
    p.on("pageerror", (err) => console.log(err.message));
    p.on("console", (msg) => {
      if (msg.type() === "error") console.log(msg.text().slice(0, 160));
    });
    p.context().on("requestfailed", (r) =>
      console.log(new URL(r.url()).pathname.slice(0, 70), r.failure()),
    );
    p.context().on("response", (r) => {
      if (!r.ok())
        console.log(r.status(), new URL(r.url()).pathname.slice(0, 90));
    });
    await p.goto(process.env.PREVIEW || "http://127.0.0.1:8090/");
    const text = (t) => p.getByText(t, { exact: true });
    await text("Atla").click();
    const status = await p.evaluate(async () => {
      try {
        const r = await navigator.serviceWorker.getRegistration();
        if (!r) throw Error("Missing service worker");
        return [
          r.scope,
          (await (await fetch("/manifest.webmanifest")).json()).display,
        ];
      } catch (e) {
        return String(e);
      }
    });
    console.log(status);
    await p.getByLabel("Profil", { exact: true }).click();
    await p.getByLabel("Ayarlar", { exact: true }).click();
    await text("Geri bildirim").click();
    await p.getByLabel("Neyi kolaylaştırabiliriz?").fill("Deneme");
    await p.getByText(/Mesajı (kopyala|paylaş)/).waitFor();
    console.log(
      await p.evaluate(async () => {
        const r = await navigator.serviceWorker.getRegistration();
        return [r?.installing?.state, r?.active?.state, await caches.keys()];
      }),
    );
    await text("Çevrimdışı kullanıma hazır").waitFor({ timeout: 90000 });
    await p.context().setOffline(true);
    await p.reload();
    await text("Link Yapıştır").click();
    await p.getByLabel("Ürün adı", { exact: true }).fill("Kitap");
    assert.equal(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      true,
    );
    console.log("PASS feedback, offline reload and manual entry");
  } finally {
    await browser.close();
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
