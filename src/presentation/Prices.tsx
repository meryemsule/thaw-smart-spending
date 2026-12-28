import React, { useState } from "react";
import { View } from "react-native";
import type { Product, Commit, Records } from "../models";
import {
  latest,
  tracking,
  recordPrices,
  storeUrl,
  host,
  type Tracking,
} from "../domain/prices";
import { refreshPrices } from "../application/monitor";
import { money } from "../domain";
import { cents } from "../features";
import { usePrefs, locale } from "../preferences";
import { T, Field, Button, Row, useStyles } from "../ui";
export default function Prices({
  product: p,
  data,
  commit,
  api,
  alerts,
}: {
  product: Product;
  data: Records;
  commit: Commit;
  api?: string;
  alerts: boolean;
}) {
  const [open, show] = useState(false),
    [link, edit] = useState(""),
    [source, name] = useState(""),
    [value, set] = useState(""),
    [message, say] = useState(""),
    [busy, wait] = useState(false);
  const en = usePrefs((v) => v.language === "en"),
    s = useStyles();
  if (!open)
    return (
      <Button plain onPress={() => show(true)}>
        {en ? "Price tracking" : "Fiyat takibi"}
      </Button>
    );
  const track = tracking(p);
  function save(t: Tracking) {
    commit(
      {
        ...data,
        products: {
          ...data.products,
          [p.id]: {
            ...p,
            updated: Math.max(Date.now(), p.updated + 1),
            tracking: t,
          },
        },
      },
      p.id,
    );
  }
  return (
    <View style={s.panel}>
      <Row>
        <T type="left">{en ? "Compare stores" : "Mağaza karşılaştırması"}</T>
        <Button plain onPress={() => show(false)}>
          {en ? "Close" : "Kapat"}
        </Button>
      </Row>
      {p.barcode && <T type="hint">{p.barcode}</T>}
      {latest(track.history).map((q) => (
        <Row key={q.source}>
          <View style={s.grow}>
            <T style={{ textAlign: "left" }}>{q.source}</T>
            <T type="hint" style={{ textAlign: "left" }}>
              {new Date(q.at).toLocaleDateString(locale())}
            </T>
          </View>
          <T type="button">{money(q.price)}</T>
        </Row>
      ))}
      <T type="hint">
        {en
          ? "Use listings for the same model and variant. Prices are last observations. Original purchase decisions stay unchanged."
          : "Aynı model ve varyantın bağlantılarını ekle. Son görülen fiyatlar karşılaştırılır. Dondurulan fiyat korunur."}
      </T>
      <Field
        label={en ? "Store" : "Mağaza"}
        maxLength={45}
        value={source}
        onChangeText={name}
      />
      <Field
        label={en ? "Observed price (₺)" : "Gözlenen fiyat (₺)"}
        value={value}
        onChangeText={set}
        keyboardType="decimal-pad"
      />
      <Button
        onPress={() => {
          const n = cents(value);
          if (!n || !source.trim())
            return say(en ? "Enter store and price." : "Mağaza ve fiyat gir.");
          const { next, drops } = recordPrices(track, [
            { source: source.trim(), price: n / 100, at: Date.now() },
          ]);
          save(next);
          set("");
          say(drops.length ? (en ? "Price drop" : "Fiyat düştü") : "");
        }}
      >
        {en ? "Record price" : "Fiyat kaydet"}
      </Button>
      {api && (
        <>
          <Field
            label={en ? "Same product link" : "Aynı ürünün bağlantısı"}
            value={link}
            onChangeText={edit}
            autoCapitalize="none"
          />
          <T type="hint">Apple · Amazon TR · Hepsiburada · Trendyol</T>
          <Button
            onPress={() => {
              const url = storeUrl(link);
              if (
                !url ||
                track.links.some((l) => host(l) === host(url)) ||
                track.links.length >= 4
              )
                return say(
                  en
                    ? "Use one supported link per store."
                    : "Desteklenen her mağaza için tek bağlantı gir.",
                );
              save({ ...track, links: [...track.links, url], checked: 0 });
              edit("");
              say("");
            }}
          >
            {en ? "Add link" : "Bağlantı ekle"}
          </Button>
          {track.links.map((l) => (
            <Button
              key={l}
              plain
              onPress={() =>
                save({
                  ...track,
                  links: track.links.filter((x) => x !== l),
                  enabled: track.enabled && track.links.length > 1,
                })
              }
            >
              {host(l)} · {en ? "Remove link" : "Bağlantıyı kaldır"}
            </Button>
          ))}
          {track.links.length > 0 && (
            <>
              <Button
                disabled={busy}
                primary
                onPress={async () => {
                  wait(true);
                  say("");
                  try {
                    const missed = await refreshPrices(p, api, commit, alerts);
                    say(
                      missed
                        ? en
                          ? "Some prices unavailable."
                          : "Bazı fiyatlar okunamadı."
                        : en
                          ? "Checked"
                          : "Kontrol edildi",
                    );
                  } catch {
                    say(en ? "Check failed" : "Kontrol başarısız");
                  } finally {
                    wait(false);
                  }
                }}
              >
                {en ? "Refresh prices" : "Fiyatları yenile"}
              </Button>
              <T type="hint">
                {en
                  ? "When enabled, links are checked hourly while the app is open. Allow mobile notifications for alerts."
                  : "Açıldığında bağlantılar uygulama açıkken saatte bir kontrol edilir. Telefonda bildirim için profil iznini aç."}
              </T>
              <Button
                onPress={() => save({ ...track, enabled: !track.enabled })}
              >
                {track.enabled
                  ? en
                    ? "Stop watching"
                    : "Takibi durdur"
                  : en
                    ? "Watch for drops"
                    : "Fiyat düşüşünü izle"}
              </Button>
            </>
          )}
        </>
      )}
      {!!message && <T>{message}</T>}
      <T type="left">{en ? "Price history" : "Fiyat geçmişi"}</T>
      {track.history
        .slice()
        .reverse()
        .map((q, i) => (
          <T key={i} type="hint">
            {new Date(q.at).toLocaleDateString(locale())} · {q.source} ·{" "}
            {money(q.price)}
          </T>
        ))}
    </View>
  );
}
