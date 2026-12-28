const { chromium } = require("playwright");
const assert = require("node:assert/strict");
async function main() {
  const browser = await chromium.launch(
    process.env.EDGE_TEST ? { channel: "msedge" } : {},
  );
  try {
    const p = await browser.newPage({ viewport: { width: 390, height: 844 } });
    const errors = [];
    p.on("pageerror", (e) => {
      errors.push(e.message);
      console.error(e.message);
    });
    p.setDefaultTimeout(12000);
    const click = (name) => p.getByText(name, { exact: true }).click();
    const shot = async (name) => {
      if (process.env.CAPTURE) {
        await p.waitForTimeout(750);
        await p.screenshot({
          fullPage: true,
          path: process.env.CAPTURE + "/" + name + ".png",
        });
      }
    };
    await p.goto("http://127.0.0.1:8081/");
    await click("Atla");
    await p.getByLabel("Profil", { exact: true }).click();
    await p.getByText(/Rozetlerim/).click();
    await click("İlk Buz");
    await shot("awards25");
    await p.getByLabel("Geri", { exact: true }).click();
    await click("Finansal analiz ve PDF");
    await click("Aylık limitleri düzenle");
    await p.getByLabel("Çanta (₺)").fill("300,50");
    await click("Kaydet");
    await p.getByText(/300,5/).waitFor();
    await click("+20%");
    await p.getByText("₺67.200", { exact: true }).waitFor();
    await click("Örnek verileri incele");
    await shot("finance25");
    await p.evaluate(() => {
      const create = document.createElement.bind(document);
      document.createElement = function (tag, ...args) {
        const el = create(tag, ...args);
        if (tag === "iframe")
          el.addEventListener("load", () => {
            el.contentWindow.print = () => {
              window.testHtml = el.srcdoc;
            };
          });
        return el;
      };
    });
    for (const period of ["month", "year"]) {
      if (period === "year") await click("Yıllık");
      await p.evaluate(() => {
        window.testHtml = null;
      });
      await click("PDF raporu oluştur");
      await p.waitForFunction(() => window.testHtml);
      const html = await p.evaluate(() => window.testHtml);
      assert.match(html, /ÖRNEK VERİLER/);
      assert.ok(!html.includes("300,50"));
      if (process.env.CAPTURE) {
        const pdf = await browser.newPage();
        await pdf.setContent(html);
        await pdf.pdf({
          path: process.env.CAPTURE + "/" + period + "25.pdf",
          format: "A4",
          printBackground: true,
          preferCSSPageSize: true,
        });
        await pdf.close();
      }
    }
    await p.getByText("Yıllık", { exact: true }).scrollIntoViewIfNeeded();
    await shot("annual25");
    await p.getByLabel("Oca", { exact: true }).click();
    await p.getByText("Harcama ısı haritası", { exact: true }).waitFor();
    assert.deepEqual(errors, []);
    console.log(
      "PASS badges, budget controls, monthly and yearly PDF, chart navigation",
    );
  } finally {
    await browser.close();
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
