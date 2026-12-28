const { chromium } = require("playwright");
const assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch(
    process.env.EDGE_TEST ? { channel: "msedge" } : {},
  );
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  const by = (n) => p.getByLabel(n, { exact: true });
  p.on("pageerror", (e) => console.error(e.message));
  try {
    await p.goto(process.env.PREVIEW || "http://127.0.0.1:8081/", {
      timeout: 90000,
    });
    await p.getByText("Atla", { exact: true }).click();
    await by("Profil").click();
    await by("Avatarı değiştir · Klasik").click();
    await by("Kutup ayısı").waitFor();
    if (process.env.CAPTURE) {
      await p.waitForTimeout(600);
      await p.screenshot({ path: process.env.CAPTURE + "/avatar30.png" });
    }
    await by("Penguen").click();
    await by("Avatarı değiştir · Penguen").waitFor();
    await p.waitForTimeout(600);
    await p.reload();
    await by("Profil").click();
    await by("Avatarı değiştir · Penguen").click();
    assert.equal(await by("Penguen").getAttribute("aria-checked"), "true");
    console.log("PASS avatar options and persistence");
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
