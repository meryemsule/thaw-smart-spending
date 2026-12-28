// Local Expo web with optional Firebase demo emulator. No live email.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
async function main() {
  const browser = await chromium.launch(
    process.env.EDGE_TEST ? { channel: "msedge" } : {},
  );
  try {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
    });
    page.setDefaultTimeout(12000);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const click = (name) => page.getByText(name, { exact: true }).click();
    const wait = (name) => page.getByText(name, { exact: true }).waitFor();
    await page.goto("http://127.0.0.1:8081/");
    await click("Atla");
    await page.getByLabel("Profil", { exact: true }).click();
    await page.getByLabel("Ayarlar", { exact: true }).click();
    await click("Koyu");
    await click("English");
    await wait("Appearance and language");
    await page.reload();
    await page.getByLabel("Profile", { exact: true }).click();
    await wait("Impulse analysis & statistics");
    assert.deepEqual(
      await page.evaluate(() =>
        JSON.parse(localStorage.getItem("thaw:appearance")),
      ),
      { dark: true, language: "en" },
    );
    await page.waitForTimeout(500);
    if (process.env.CAPTURE)
      await page.screenshot({ path: process.env.CAPTURE + "/profile24.png" });
    await click("Impulse analysis & statistics");
    await click("Explore sample report");
    await wait("Daily");
    await wait("My shopping impulses");
    await page.getByLabel("Back", { exact: true }).click();
    if (process.env.THAW_TEST_EMULATOR === "1") {
      await click("Connect account");
      await wait("Local test environment. Don’t use your real password.");
      const email = "thaw-" + Date.now() + "@example.org";
      await click("Forgot password?");
      await wait("Enter a valid email above.");
      await click("Create new account");
      await page.getByLabel("Email", { exact: true }).fill(email);
      await page
        .getByLabel("Password", { exact: true })
        .fill("local-test-only");
      await click("Register");
      await page.getByLabel("Profile", { exact: true }).click();
      await click("Verify email");
      const message = "Test mode. Check the emulator terminal for a link.";
      await wait(message);
      await click("Check verification");
      await wait("Email still unverified.");
      await page.getByLabel("Settings", { exact: true }).click();
      await click("Delete account and records");
      const password = page.getByLabel("Current password", { exact: true });
      await password.fill("wrong-test-password");
      await click("Delete permanently");
      await page.getByText(/Action incomplete/).waitFor();
      await password.fill("local-test-only");
      await click("Delete permanently");
      await page.getByLabel("Profile", { exact: true }).click();
      await click("Connect account");
      await page.getByLabel("Email", { exact: true }).fill(email);
      await wait("Local test environment. Don’t use your real password.");
      const response = await fetch(
        "http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo-thaw-local",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email,
            password: "local-test-only",
            returnSecureToken: true,
          }),
        },
      );
      assert.equal(response.status, 400);
      assert.match(
        (await response.json()).error.message,
        /EMAIL_NOT_FOUND|INVALID_LOGIN_CREDENTIALS/,
      );
    }
    assert.deepEqual(errors, []);
    console.log(
      "PASS appearance, language, persistence, report",
      process.env.THAW_TEST_EMULATOR === "1"
        ? "and emulator account flows"
        : "",
    );
  } finally {
    await browser.close();
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
