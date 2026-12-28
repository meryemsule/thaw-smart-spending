import { AppState } from "react-native";
import { useEffect } from "react";
import { useSession } from "../store";
import { lookup } from "../infrastructure/http";
import { host, recordPrices, tracking } from "../domain/prices";
import { supported } from "../reminders";
import { usePrefs } from "../preferences";
import { scheduleNotificationAsync } from "expo-notifications";
import type { Commit, Product, Records } from "../models";

const inFlight = new Set<string>();
export async function refreshPrices(
  p: Product,
  api: string,
  commit: Commit,
  alerts: boolean,
) {
  if (inFlight.has(p.id)) return;
  inFlight.add(p.id);
  try {
    const track = tracking(p);
    const results = await Promise.allSettled(
      track.links.map(async (link) => {
        const result = await lookup(api, link, true);
        if (!result.price) throw Error("Missing price");
        return { source: host(link), price: result.price, at: Date.now() };
      }),
    );
    const quotes = results.flatMap((v) =>
      v.status === "fulfilled" ? [v.value] : [],
    );
    const { data, setNotice } = useSession.getState();
    if (!data || data.products[p.id] !== p) return;
    const { next, drops } = recordPrices(track, quotes);
    const updated = Math.max(Date.now(), p.updated + 1);
    commit(
      {
        ...data,
        products: {
          ...data.products,
          [p.id]: { ...p, updated, tracking: { ...next, checked: updated } },
        },
      },
      p.id,
    );
    const en = usePrefs.getState().language === "en";
    if (drops.length) {
      const title = en ? "Price drop" : "Fiyat düştü";
      setNotice(title + " · " + p.name + " · " + drops[0].price + " ₺");
      if (alerts && supported)
        await scheduleNotificationAsync({
          content: {
            title,
            body: en
              ? "Open THAW to see the new price."
              : "Yeni fiyatı görmek için THAW’ı aç.",
          },
          trigger: null,
        });
    }
    return results.length - quotes.length;
  } finally {
    inFlight.delete(p.id);
  }
}
export function useMonitor(
  data: Records | null,
  api: string | undefined,
  commit: Commit,
  alerts: boolean,
) {
  useEffect(() => {
    if (!data || !api) return;
    let disposed = false;
    async function check() {
      if (!data || !api || AppState.currentState !== "active") return;
      for (const p of Object.values(data.products)) {
        if (disposed) return;
        if (
          p.status === "open" &&
          p.tracking?.enabled &&
          p.tracking.links.length &&
          Date.now() - p.tracking.checked >= 3600000
        ) {
          await refreshPrices(p, api, commit, alerts).catch(() => {});
        }
      }
    }
    void check();
    const timer = setInterval(check, 60000);
    const sub = AppState.addEventListener("change", (v) => {
      if (v === "active") void check();
    });
    return () => {
      disposed = true;
      clearInterval(timer);
      sub.remove();
    };
  }, [data, api, alerts, commit]);
}
