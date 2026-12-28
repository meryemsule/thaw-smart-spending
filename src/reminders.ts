import { tr } from "./preferences";
import type { Product } from "./models";
import { Platform } from "react-native";
import * as N from "expo-notifications";
export const supported = Platform.OS !== "web";
if (supported)
  N.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
export async function permission() {
  if (!supported) return false;
  if (Platform.OS === "android")
    await N.setNotificationChannelAsync("cooling", {
      name: tr("Soğuma süresi"),
      importance: N.AndroidImportance.DEFAULT,
    });
  return (await N.requestPermissionsAsync()).granted;
}
let queue = Promise.resolve();
export function schedule(list: Product[]) {
  if (!supported) return Promise.resolve();
  queue = queue
    .catch(() => {})
    .then(async () => {
      await N.cancelAllScheduledNotificationsAsync();
      for (const p of list
        .filter((x) => x.until > Date.now() + 1000)
        .sort((a, b) => a.until - b.until)
        .slice(0, 50)) {
        await N.scheduleNotificationAsync({
          content: {
            title: tr("Karar zamanı"),
            body: tr("Soğuma süresi doldu. Hâlâ almak istiyor musun?"),
          },
          trigger: {
            type: N.SchedulableTriggerInputTypes.DATE,
            date: new Date(p.until),
            channelId: "cooling",
          },
        });
      }
    });
  return queue;
}
