// One-file preview. All OCR code and language data stay on the device.
import fs from "node:fs";
import path from "node:path";
const root = process.argv[2] || "dist";
const target = process.argv[3] || "THAW-preview.html";
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");
const page = read("index.html");
const matches = [...page.matchAll(/<script src="([^"]+)"[^>]*><\/script>/g)];
if (matches.length !== 1) throw Error("Export with EXPO_NO_BUNDLE_SPLITTING=1");
const qr = fs.readFileSync("node_modules/jsqr/dist/jsQR.js", "base64");
const js = read(matches[0][1]).replace(
  "https://cdn.jsdelivr.net/npm/jsqr@1.2.0/dist/jsQR.min.js",
  "data:application/javascript;base64," + qr,
);
const files = {
  "jsqr-LICENSE": fs.readFileSync("node_modules/jsqr/LICENSE", "base64"),
};
for (const item of [
  "reader.js",
  "worker.js",
  "core.js",
  "tur.traineddata.gz",
  "LICENSE.md",
]) {
  files[item] = fs.readFileSync("public/ocr/" + item).toString("base64");
}
function localAssets(files) {
  const blob = (key, prefix = "") =>
    URL.createObjectURL(
      new Blob(
        [prefix, Uint8Array.from(atob(files[key]), (c) => c.charCodeAt(0))],
        { type: "application/javascript" },
      ),
    );
  // The standalone worker can serve the bundled Turkish language model offline.
  const workerSetup =
    atob(files["core.js"]) +
    "\n" +
    `const browserFetch=self.fetch.bind(self);self.fetch=async input=>{\n if(/^(data|blob):/.test(String(input)))return browserFetch(input);
 if(String(input)!=="https://offline.invalid/ocr/tur.traineddata.gz")throw Error("Offline preview")
 return new Response(Uint8Array.from(atob("${files["tur.traineddata.gz"]}"),c=>c.charCodeAt(0)))
 };\n`;
  window.thawOCR = {
    "reader.js": blob("reader.js"),
    "worker.js": blob("worker.js", workerSetup),
    "core.js": "https://offline.invalid/ocr/core.js",
  };
}
const code =
  "(" + localAssets.toString() + ")(" + JSON.stringify(files) + ");\n" + js;
fs.writeFileSync(
  target,
  page
    .replace('lang="en"', 'lang="tr"')
    .replace(
      matches[0][0],
      () =>
        "<script>" + code.replace(/<\/script/gi, "<\\/script") + "</script>",
    ),
);
