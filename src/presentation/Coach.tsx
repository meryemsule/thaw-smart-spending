import React, { useState } from "react";
import { View } from "react-native";
import { suggest, weekly } from "../domain/coach";
import { Button, T, Row, useStyles } from "../ui";
import type { Product } from "../models";
import { money } from "../domain";
import { percentage, usePrefs } from "../preferences";
const moods = (en: boolean) => ({
  happy: en ? "Happy" : "Mutlu",
  calm: en ? "Calm" : "Sakin",
  tense: en ? "Stressed" : "Stresli",
  sad: en ? "Sad" : "Üzgün",
});
export function Choices({
  item,
  update,
  history,
  choose,
}: {
  item: Product;
  update: (v: Partial<Product>) => void;
  history: Product[];
  choose: (v: number) => void;
}) {
  const en = usePrefs((p) => p.language === "en"),
    s = useStyles(),
    tip = suggest(history, item.kind, item.price, item.reason);
  return (
    <>
      <Row>
        {(["want", "need"] as const).map((v, i) => (
          <Button
            key={v}
            style={s.grow}
            primary={item.intent === v}
            onPress={() =>
              update({ intent: item.intent === v ? undefined : v })
            }
          >
            {(en ? ["Want", "Need"] : ["İstek", "İhtiyaç"])[i]}
          </Button>
        ))}
      </Row>
      <T type="hint">
        {en
          ? "How do you feel? · Optional"
          : "Nasıl hissediyorsun? · İsteğe bağlı"}
      </T>
      <Row style={{ flexWrap: "wrap", justifyContent: "center" }}>
        {(Object.keys(moods(en)) as Array<NonNullable<Product["mood"]>>).map(
          (v) => (
            <Button
              key={v}
              primary={v === item.mood}
              style={{ paddingHorizontal: 8 }}
              onPress={() => update({ mood: v === item.mood ? undefined : v })}
            >
              {moods(en)[v]}
            </Button>
          ),
        )}
      </Row>
      {tip && (
        <>
          <T>
            {en
              ? `You skipped ${tip.total} of ${tip.n} similar purchases after ${tip.key} days.`
              : `Benzer ${tip.n} üründen ${tip.total} tanesini ${tip.key} gün bekledikten sonra almadın.`}
          </T>
          <Button onPress={() => choose(tip.key)}>
            {tip.key + (en ? " days · Apply" : " gün bekle")}
          </Button>
        </>
      )}
    </>
  );
}
export function Coach({
  rows,
  history,
}: {
  rows: Product[];
  history: Product[];
}) {
  const [open, set] = useState(false),
    s = useStyles(),
    en = usePrefs((p) => p.language === "en");
  const { n, skips, hour, kind, mood, wait } = weekly(rows);
  const cats = en
    ? { box: "Other", bag: "Bags", head: "Headphones", shoe: "Shoes" }
    : { box: "Diğer", bag: "Çanta", head: "Kulaklık", shoe: "Ayakkabı" };
  const reference = history.find((p) => p.intent === "want") ?? history[0];
  const plan = reference
    ? suggest(history, reference.kind, reference.price, reference.reason)
    : undefined;
  const intent = history.filter((p) => p.intent === "want");
  const format = (h: number) => String(h % 24).padStart(2, "0") + ":00";
  return (
    <>
      <Button onPress={() => set(!open)}>
        {(en ? "My weekly coach" : "Haftalık koçum") + (open ? " ⌃" : " ⌄")}
      </Button>
      {open && (
        <View style={s.panel}>
          <T type="left">{en ? "Last 7 days" : "Son 7 gün"}</T>
          {n < 5 ? (
            <T>
              {en
                ? `${n}/5 decisions. Complete five this week for your review.`
                : `${n}/5 karar. Haftalık yorum için son 7 günde 5 karar gerekiyor.`}
            </T>
          ) : (
            <>
              <T>
                {en
                  ? `You skipped ${skips} of ${n} purchases.`
                  : `${n} kararın ${skips} tanesinde almaktan vazgeçtin.`}
              </T>
              {plan && reference && (
                <T type="button">
                  {en
                    ? `Next time you consider something like ${reference.name}, try waiting ${plan.key} days. You skipped ${plan.total}/${plan.n} similar purchases after that wait.`
                    : `${reference.name} gibi bir üründe ${plan.key} gün beklemeyi dene. Bu sürenin sonunda benzer ${plan.n} üründen ${plan.total} tanesini almadın.`}
                </T>
              )}
              {hour && (
                <T>
                  {en ? "Most freezes" : "En sık ürün eklediğin saatler"} ·{" "}
                  {format(hour.key)}–{format(hour.key + 3)} ({hour.n})
                </T>
              )}
              {kind && (
                <T>
                  {cats[kind.key]} · {kind.total}/{kind.n}{" "}
                  {en ? "skipped" : "üründen vazgeçtin"}
                </T>
              )}
              {mood ? (
                <T>
                  {en
                    ? "Highest spending by mood"
                    : "En yüksek harcama yaptığın ruh hâli"}{" "}
                  · {moods(en)[mood.key]} · {money(mood.total)}
                </T>
              ) : (
                <T type="hint">
                  {en
                    ? "No purchases with a mood recorded."
                    : "Duygu bilgisi olan satın alma kaydı yok."}
                </T>
              )}
              {wait && (
                <T>
                  {wait.key} {en ? "days" : "gün"} ·{" "}
                  {percentage(Math.round(wait.score * 100))}{" "}
                  {en ? "skipped" : "vazgeçme"} ({wait.n}{" "}
                  {en ? "decisions" : "karar"})
                </T>
              )}
              <T type="hint">
                {en
                  ? "Rates include groups with at least two decisions."
                  : "Oranlar en az iki karar içeren gruplardan hesaplanır."}
              </T>
            </>
          )}
          {!!intent.length && (
            <T>
              {en
                ? "All time · Wants skipped"
                : "Tüm zamanlar · Vazgeçtiğin istekler"}{" "}
              · {intent.filter((p) => p.status === "saved").length}/
              {intent.length}
            </T>
          )}
        </View>
      )}
    </>
  );
}
