import fs from "node:fs";
fs.mkdirSync("public/ocr", { recursive: true });
for (const [asset, name] of [
  ["tesseract.js/dist/tesseract.min.js", "reader.js"],
  ["tesseract.js/dist/worker.min.js", "worker.js"],
  ["tesseract.js-core/tesseract-core-lstm.wasm.js", "core.js"],
  [
    "@tesseract.js-data/tur/4.0.0_best_int/tur.traineddata.gz",
    "tur.traineddata.gz",
  ],
  ["tesseract.js/LICENSE.md", "LICENSE.md"],
]) {
  if (name === "LICENSE.md" && !fs.existsSync("node_modules/" + asset))
    continue;
  fs.copyFileSync("node_modules/" + asset, "public/ocr/" + name);
}
// ML Kit 2.0 still uses the manifest package instead of the AGP 8 namespace.
const base = "node_modules/@react-native-ml-kit/text-recognition/android/";
if (fs.existsSync(base + "build.gradle")) {
  const gradle = fs.readFileSync(base + "build.gradle", "utf8");
  if (!/\bnamespace\b/.test(gradle)) {
    fs.writeFileSync(
      base + "build.gradle",
      gradle.replace(
        /^android \{/m,
        'android {\n    namespace "com.rnmlkit.textrecognition"',
      ),
    );
  }
  const file = base + "src/main/AndroidManifest.xml";
  fs.writeFileSync(
    file,
    fs
      .readFileSync(file, "utf8")
      .replace(/\s+package="com.rnmlkit.textrecognition"/, ""),
  );
}
if (
  fs.existsSync(".git") &&
  !process.env.CI &&
  fs.existsSync("node_modules/husky")
) {
  const husky = (await import("husky")).default;
  const result = husky();
  if (result) console.warn(result);
}
