import React, { useState } from "react";
import { View, Pressable, Platform } from "react-native";
import type { Settings, HistoryRow, Category } from "./models";
import { usePrefs, paint, tr } from "./preferences";
import { finances, kinds, monthNames, simulate, type Limits } from "./finance";
import { categories, example } from "./insights";
import { money } from "./domain";
import { cents } from "./features";
import { T, Button as B, Row, Field, useStyles } from "./ui";
import { reportHtml } from "./reportHtml";
import { exportPdf } from "./exportPdf";

const tl = (n: number) => money(n / 100);
function LimitsEditor({
  limits,
  save,
  en,
}: {
  limits: Limits;
  save: (v: Limits) => void;
  en: boolean;
}) {
  const [draft, set] = useState<Partial<Record<Category, string>> | null>(null);
  const [error, fail] = useState(false);
  const s = useStyles();
  if (!draft)
    return (
      <B
        onPress={() =>
          set(
            Object.fromEntries(
              kinds.map((k) => [k, limits[k] ? String(limits[k]! / 100) : ""]),
            ),
          )
        }
      >
        {en ? "Set monthly limits" : "Aylık limitleri düzenle"}
      </B>
    );
  return (
    <>
      <T type="hint">
        {en
          ? "Leave blank to remove a limit. Applies to all monthly views."
          : "Limiti kaldırmak için boş bırak. Limitler tüm aylar için geçerlidir."}
      </T>
      {kinds.map((k) => (
        <Field
          key={k}
          label={tr(categories[k]) + " (₺)"}
          keyboardType="decimal-pad"
          value={draft[k]}
          onChangeText={(value) => set({ ...draft, [k]: value })}
        />
      ))}
      {error && (
        <T>{en ? "Enter a positive amount." : "Pozitif bir tutar gir."}</T>
      )}
      <Row>
        <B
          style={s.grow}
          onPress={() => {
            set(null);
            fail(false);
          }}
        >
          {en ? "Cancel" : "İptal"}
        </B>
        <B
          style={s.grow}
          primary
          onPress={() => {
            const next: Limits = {};
            for (const k of kinds) {
              const value = draft[k]?.trim();
              if (!value) continue;
              const n = cents(value);
              if (!n) return fail(true);
              next[k] = n;
            }
            save(next);
            set(null);
            fail(false);
          }}
        >
          {en ? "Save" : "Kaydet"}
        </B>
      </Row>
    </>
  );
}
export default function FinanceScreen({
  history,
  settings,
  save,
}: {
  history: HistoryRow[];
  settings: Settings;
  save: (patch: Partial<Settings>) => void;
}) {
  const en = usePrefs((p) => p.language === "en"),
    s = useStyles();
  const today = new Date(),
    [date, setDate] = useState(
      () => new Date(today.getFullYear(), today.getMonth(), 1),
    );
  const [annual, yearly] = useState(false),
    [demo, sample] = useState(false),
    [selected, pick] = useState<number | null>(null),
    [change, adjust] = useState(0);
  const [error, fail] = useState(false),
    [busy, wait] = useState(false);
  const year = date.getFullYear(),
    month = date.getMonth(),
    names = monthNames(en);
  const current =
    year === today.getFullYear() && (annual || month === today.getMonth());
  const rows = demo ? example(today) : history;
  const r = finances(rows, year, annual ? null : month);
  const { sum, buckets } = r,
    peak = Math.max(1, ...buckets.map((b) => Math.max(b.saved, b.spent)));
  const peakSpent = Math.max(1, ...buckets.map((b) => b.spent));
  const offset = (date.getDay() + 6) % 7;
  const limits = demo
    ? { head: 120000, shoe: 150000, bag: 65000, box: 70000 }
    : (settings.limits ?? {});
  const plan = simulate(settings, change, sum.spent);
  function move(n: number) {
    pick(null);
    setDate(new Date(year + (annual ? n : 0), annual ? month : month + n, 1));
  }
  const title = annual ? String(year) : names[month] + " " + year;
  const spent = en ? "Spent" : "Harcama",
    saved = en ? "Potential savings" : "Potansiyel tasarruf";
  async function pdf() {
    wait(true);
    fail(false);
    try {
      await exportPdf(reportHtml(r, en, demo, limits));
    } catch {
      fail(true);
    } finally {
      wait(false);
    }
  }
  return (
    <>
      <Row>
        {[false, true].map((v) => (
          <B
            key={String(v)}
            style={s.grow}
            primary={annual === v}
            onPress={() => {
              yearly(v);
              pick(null);
            }}
          >
            {v ? (en ? "Year" : "Yıllık") : en ? "Month" : "Aylık"}
          </B>
        ))}
      </Row>
      <Row>
        <B onPress={() => move(-1)} disabled={year <= 1970}>
          ‹
        </B>
        <T type="title">{title}</T>
        <B disabled={current} onPress={() => move(1)}>
          ›
        </B>
      </Row>
      {demo && <T type="button">{en ? "Sample data" : "Örnek veriler"}</T>}
      <View style={s.panel}>
        <T type="hint">{saved}</T>
        <T type="title">{tl(sum.saved)}</T>
        <T type="hint">
          {Math.floor(sum.minutes / 60)} {en ? "hr" : "sa"} {sum.minutes % 60}{" "}
          {en ? "min" : "dk"} · {sum.skips} {en ? "skipped" : "vazgeçilen ürün"}
        </T>
        <Row
          style={{
            paddingTop: 10,
            borderTopColor: paint("#d0dfed"),
            borderTopWidth: 1,
          }}
        >
          <T type="hint">
            {spent} · {sum.purchases} {en ? "items" : "ürün"}
          </T>
          <T type="button">{tl(sum.spent)}</T>
        </Row>
      </View>
      {!sum.skips && !sum.purchases && (
        <T type="hint">
          {en ? "No decisions in this period." : "Bu dönemde karar yok."}
        </T>
      )}
      <View style={s.panel}>
        <T type="left">
          {annual
            ? en
              ? "Year by month"
              : "Ay ay görünüm"
            : en
              ? "Spending heatmap"
              : "Harcama ısı haritası"}
        </T>
        {annual ? (
          <>
            <Row style={{ alignItems: "flex-end", gap: 2 }}>
              {buckets.map((b, i) => (
                <Pressable
                  key={i}
                  accessibilityRole="button"
                  accessibilityLabel={names[i]}
                  onPress={() => {
                    setDate(new Date(year, i, 1));
                    yearly(false);
                    pick(null);
                  }}
                  disabled={
                    year === today.getFullYear() && i > today.getMonth()
                  }
                  style={{ flex: 1 }}
                >
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "flex-end",
                      height: 105,
                      gap: 1,
                    }}
                  >
                    {[b.saved, b.spent].map((n, j) => (
                      <View
                        key={j}
                        style={{
                          flex: 1,
                          height: n ? Math.max(4, (100 * n) / peak) : 2,
                          backgroundColor: j ? "#789ac0" : "#b6dcfc",
                          borderRadius: 5,
                        }}
                      />
                    ))}
                  </View>
                  <T type="hint" style={{ fontSize: 10 }}>
                    {names[i][0]}
                  </T>
                </Pressable>
              ))}
            </Row>
            <T type="hint">
              {en
                ? "Light blue · skipped / Blue · spent. Tap a month."
                : "Açık mavi · vazgeçilen / Mavi · harcanan. Bir aya dokun."}
            </T>
          </>
        ) : (
          <>
            <Row>
              {(en
                ? ["M", "T", "W", "T", "F", "S", "S"]
                : ["Pt", "Sa", "Ça", "Pe", "Cu", "Ct", "Pa"]
              ).map((l, i) => (
                <T key={i} style={s.grow} type="hint">
                  {l}
                </T>
              ))}
            </Row>
            {Array.from(
              { length: Math.ceil((offset + buckets.length) / 7) },
              (_, week) => (
                <Row key={week}>
                  {Array.from({ length: 7 }, (_, d) => {
                    const i = week * 7 + d - offset,
                      b = buckets[i];
                    if (!b) return <View key={i} style={s.grow} />;
                    const intensity = b.spent / peakSpent;
                    return (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={
                          i + 1 + " " + names[month] + " · " + tl(b.spent)
                        }
                        key={i}
                        onPress={() => pick(i === selected ? null : i)}
                        style={{
                          flex: 1,
                          alignItems: "center",
                          justifyContent: "center",
                          aspectRatio: 1,
                          borderRadius: 7,
                          backgroundColor: !intensity
                            ? paint("#e3edf8")
                            : intensity < 0.33
                              ? "#c5e5ff"
                              : intensity < 0.66
                                ? "#94c3ec"
                                : "#6d9ccc",
                          borderWidth: 2,
                          borderColor:
                            selected === i ? "#789ac0" : "transparent",
                        }}
                      >
                        <T
                          style={{
                            fontSize: 12,
                            ...(intensity
                              ? {
                                  color: "#1b3857",
                                }
                              : {}),
                          }}
                        >
                          {i + 1}
                        </T>
                      </Pressable>
                    );
                  })}
                </Row>
              ),
            )}
            <T type="hint">
              {selected === null
                ? en
                  ? "Darker blue means higher spending. Tap a day."
                  : "Koyu mavi daha yüksek harcamayı gösterir. Bir güne dokun."
                : selected +
                  1 +
                  " " +
                  names[month] +
                  " · " +
                  spent +
                  " " +
                  tl(buckets[selected].spent) +
                  " · " +
                  saved +
                  " " +
                  tl(buckets[selected].saved)}
            </T>
          </>
        )}
      </View>
      <View style={s.panel}>
        <T type="left">
          {en ? "Spending by category" : "Kategori harcamaları"}
        </T>
        {kinds.map((k) => {
          const limit = annual ? undefined : limits[k],
            n = r.categories[k].spent;
          return (
            <View key={k} style={{ gap: 5 }}>
              <Row>
                <T>{tr(categories[k])}</T>
                <T type="button">
                  {tl(n)}
                  {limit ? " / " + tl(limit) : ""}
                </T>
              </Row>
              <View
                style={{
                  borderRadius: 6,
                  height: 6,
                  backgroundColor: paint("#e3edf8"),
                }}
              >
                <View
                  style={{
                    height: 6,
                    borderRadius: 6,
                    backgroundColor: limit && n > limit ? "#52749b" : "#6faee4",
                    width: `${Math.min(100, (100 * n) / (limit || sum.spent || 1))}%`,
                  }}
                />
              </View>
              {!!limit && n > limit && (
                <T type="hint">
                  {en ? "Over limit" : "Limit aşımı"} · {tl(n - limit)}
                </T>
              )}
            </View>
          );
        })}
        {!annual && !demo && (
          <LimitsEditor
            limits={limits}
            en={en}
            save={(limits) => save({ limits })}
          />
        )}
      </View>
      {!annual && !demo && (
        <View style={s.panel}>
          <T type="left">
            {en ? "Monthly budget scenario" : "Aylık bütçe senaryosu"}
          </T>
          <T type="hint">
            {en
              ? "Change income without editing your profile. Fixed expenses stay at the current amount."
              : "Profilini değiştirmeden geliri dene. Sabit gider tutarı aynı kalır."}
          </T>
          <Row>
            {[-20, 0, 20].map((n) => (
              <B
                key={n}
                style={s.grow}
                primary={change === n}
                onPress={() => adjust(n)}
              >
                {n === 0 ? (en ? "Now" : "Şimdi") : n < 0 ? "−20%" : "+20%"}
              </B>
            ))}
          </Row>
          {[
            [en ? "Income" : "Gelir", plan.income],
            [en ? "Fixed expenses" : "Sabit gider", plan.expenses],
            [en ? "Savings target" : "Birikim hedefi", plan.saving],
            [spent, sum.spent],
            [en ? "Remaining" : "Kalan", plan.remaining],
          ].map(([label, v]) => (
            <Row key={label}>
              <T>{label}</T>
              <T type="button">{tl(Number(v))}</T>
            </Row>
          ))}
          <T type="hint">
            {en
              ? "Recorded purchases are counted in addition to fixed expenses."
              : "Kayıtlı alışverişler sabit giderlere ek olarak düşülür."}
          </T>
        </View>
      )}
      <B primary disabled={busy} onPress={pdf}>
        {en ? "Export PDF" : "PDF raporu oluştur"}
      </B>
      {Platform.OS === "web" && (
        <T type="hint">
          {en
            ? "Choose Save as PDF in the print dialog."
            : "Yazdırma penceresinde PDF olarak kaydet seçeneğini kullan."}
        </T>
      )}
      {error && (
        <T>
          {en
            ? "Could not open PDF. Check permissions."
            : "PDF açılamadı. İzinleri kontrol et."}
        </T>
      )}
      <B
        plain
        onPress={() => {
          sample(!demo);
          pick(null);
          setDate(new Date(today.getFullYear(), today.getMonth(), 1));
        }}
      >
        {demo
          ? en
            ? "My records"
            : "Kayıtlarıma dön"
          : en
            ? "Explore sample data"
            : "Örnek verileri incele"}
      </B>
      <T type="hint">
        {en
          ? "Skipped purchases are potential savings only."
          : "Vazgeçilen tutarlar potansiyel tasarruftur. Gerçek birikim ayrı izlenir."}
      </T>
    </>
  );
}
