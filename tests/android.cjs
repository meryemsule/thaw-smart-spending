const fs = require("node:fs"),
  assert = require("node:assert/strict");
const read = (file) => fs.readFileSync("android/app/src/main/" + file, "utf8");
const manifest = read("AndroidManifest.xml");
for (const part of [
  'android:scheme="thaw"',
  "android.intent.action.SEND",
  'android:name=".ThawWidget"',
  "@xml/thaw_widget",
])
  assert.ok(manifest.includes(part), part);
const widget = read("java/app/thaw/mobile/ThawWidget.kt");
const layout = read("res/layout/thaw_widget.xml");
assert.match(widget, /FLAG_IMMUTABLE/);
for (const action of ["home", "add", "goals"]) {
  assert.ok(widget.includes("R.id.thaw_" + action + ' to "' + action + '"'));
  assert.ok(layout.includes("@+id/thaw_" + action));
}
assert.ok(read("res/xml/thaw_widget.xml").includes("@layout/thaw_widget"));
assert.match(
  read("java/app/thaw/mobile/MainActivity.kt"),
  /thawShare\(intent\)/,
);
console.log("PASS generated native Android routes and widget resources");
