const {
  withMainActivity,
  withAndroidManifest,
  AndroidConfig,
} = require("expo/config-plugins");
module.exports = function withShare(config) {
  config = withAndroidManifest(config, (mod) => {
    const activity = AndroidConfig.Manifest.getMainActivityOrThrow(
      mod.modResults,
    );
    const filters = (activity["intent-filter"] ||= []);
    if (
      !filters.some((f) =>
        f.action?.some(
          (a) => a.$["android:name"] === "android.intent.action.SEND",
        ),
      )
    ) {
      filters.push({
        action: [{ $: { "android:name": "android.intent.action.SEND" } }],
        category: [
          { $: { "android:name": "android.intent.category.DEFAULT" } },
        ],
        data: [{ $: { "android:mimeType": "text/plain" } }],
      });
    }
    return mod;
  });
  return withMainActivity(config, (mod) => {
    const src = mod.modResults.contents;
    if (src.includes("fun thawShare")) return mod;
    if (!src.includes("super.onCreate(null)"))
      throw new Error("Unexpected Android template");
    mod.modResults.contents = src
      .replace(
        "super.onCreate(null)",
        "thawShare(intent)\n    super.onCreate(null)",
      )
      .replace(
        "class MainActivity : ReactActivity() {",
        `class MainActivity : ReactActivity() {
  private fun thawShare(item: android.content.Intent) {
    if(item.action != android.content.Intent.ACTION_SEND || item.type != "text/plain") return
    val text = item.getStringExtra(android.content.Intent.EXTRA_TEXT) ?: return
    val url = text.split(' ', '\\n', '\\t').firstOrNull { it.startsWith("https://") || it.startsWith("http://") } ?: return
    if(url.length > 2048) return
    item.action = android.content.Intent.ACTION_VIEW
    item.data = android.net.Uri.parse("thaw-share://add?text=" + android.net.Uri.encode(if (text.length <= 2048) text else url))
  }

  override fun onNewIntent(intent: android.content.Intent) {
    thawShare(intent)
    super.onNewIntent(intent)
    setIntent(intent)
  }
`,
      );
    return mod;
  });
};
