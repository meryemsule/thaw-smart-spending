const {
  withAndroidManifest,
  withDangerousMod,
} = require("expo/config-plugins");
const fs = require("node:fs"),
  path = require("node:path");
module.exports = function widget(config) {
  config = withAndroidManifest(config, (mod) => {
    const app = mod.modResults.manifest.application[0];
    const receivers = (app.receiver ??= []);
    if (!receivers.some((r) => r.$["android:name"] === ".ThawWidget"))
      receivers.push({
        $: {
          "android:name": ".ThawWidget",
          "android:exported": "false",
          "android:label": "THAW",
        },
        "intent-filter": [
          {
            action: [
              {
                $: {
                  "android:name": "android.appwidget.action.APPWIDGET_UPDATE",
                },
              },
            ],
          },
        ],
        "meta-data": [
          {
            $: {
              "android:name": "android.appwidget.provider",
              "android:resource": "@xml/thaw_widget",
            },
          },
        ],
      });
    return mod;
  });
  return withDangerousMod(config, [
    "android",
    async (mod) => {
      const root = path.join(
        mod.modRequest.platformProjectRoot,
        "app/src/main",
      );
      const write = (name, contents) => {
        const file = path.join(root, name);
        fs.mkdirSync(path.dirname(file), { recursive: true });
        fs.writeFileSync(file, contents);
      };
      write(
        "java/app/thaw/mobile/ThawWidget.kt",
        `package app.thaw.mobile
import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.widget.RemoteViews

class ThawWidget : AppWidgetProvider() {
 override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) {
  for (id in ids) {
   val views = RemoteViews(context.packageName, R.layout.thaw_widget)
   for ((button, route) in listOf(R.id.thaw_home to "home", R.id.thaw_add to "add", R.id.thaw_goals to "goals")) {
    val intent = Intent(context, MainActivity::class.java).apply {
      action = Intent.ACTION_VIEW
      data = Uri.parse("thaw://" + route)
      flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP
    }
    views.setOnClickPendingIntent(button, PendingIntent.getActivity(context, button, intent, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT))
   }
   manager.updateAppWidget(id, views)
  }
 }
}`,
      );
      const ns = 'xmlns:android="http://schemas.android.com/apk/res/android"';
      write(
        "res/xml/thaw_widget.xml",
        `<appwidget-provider ${ns} android:minWidth="220dp" android:minHeight="100dp" android:initialLayout="@layout/thaw_widget" android:resizeMode="horizontal" android:widgetCategory="home_screen" android:updatePeriodMillis="0"/>`,
      );
      for (const [id, color] of [
        ["panel", "#E2EEF8"],
        ["btn", "#FAFCFF"],
      ])
        write(
          "res/drawable/thaw_" + id + ".xml",
          `<shape ${ns}><solid android:color="${color}"/><corners android:radius="22dp"/></shape>`,
        );
      for (const [suffix, add, goals] of [
        ["", "Add product", "Goals"],
        ["-tr", "Ürün ekle", "Hedefler"],
      ])
        write(
          "res/values" + suffix + "/thaw_widget.xml",
          `<resources><string name="thaw_add">＋ ${add}</string><string name="thaw_goals">${goals}</string></resources>`,
        );
      const btn = (id) =>
        `<TextView android:id="@+id/thaw_${id}" android:layout_width="0dp" android:layout_weight="1" android:layout_marginHorizontal="3dp" android:layout_height="48dp" android:gravity="center" android:text="@string/thaw_${id}" android:background="@drawable/thaw_btn" android:textColor="#365779" android:textSize="14sp"/>`;
      write(
        "res/layout/thaw_widget.xml",
        `<LinearLayout ${ns} android:layout_width="match_parent" android:layout_height="match_parent" android:orientation="vertical" android:gravity="center" android:padding="6dp" android:background="@drawable/thaw_panel">
 <TextView android:id="@+id/thaw_home" android:layout_width="match_parent" android:layout_height="48dp" android:gravity="center" android:textColor="#45668A" android:textStyle="bold" android:letterSpacing="0.16" android:textSize="16sp" android:text="THAW"/>
 <LinearLayout android:layout_width="match_parent" android:layout_height="wrap_content" android:orientation="horizontal">${btn("add")}${btn("goals")}</LinearLayout></LinearLayout>`,
      );
      return mod;
    },
  ]);
};
