import { apiFetch } from "./infrastructure/http";
import { tr, paint, percentage } from "./preferences";
import type {
  HistoryRow,
  Query,
  RangeDays,
  Report,
  Bucket,
  Category,
} from "./models";
import { ReasonReport } from "./Reasons";
import React, { useEffect, useState, useMemo } from "react";
import { View, Pressable } from "react-native";
import Svg, { Circle } from "react-native-svg";
import { T, Button, Row, useStyles } from "./ui";
import { money, time } from "./domain";
import { queryFor, summarize, example, categories } from "./insights";
import Ice from "./Ice";

const label = (iso: string) =>
  Number(iso.slice(-2)) +
  " " +
  [
    tr("Oca"),
    tr("Şub"),
    tr("Mar"),
    tr("Nis"),
    tr("May"),
    tr("Haz"),
    tr("Tem"),
    tr("Ağu"),
    tr("Eyl"),
    tr("Eki"),
    tr("Kas"),
    tr("Ara"),
  ][Number(iso.slice(5, 7)) - 1];
const range = (b: Bucket) =>
  b.start === b.end ? label(b.start) : label(b.start) + " – " + label(b.end);
const amount = (n: number) => money(n / 100);

function Chart({ buckets }: { buckets: Bucket[] }) {
  const s = useStyles();
  const [selected, select] = useState<number | null>(null);
  const blue = paint("#457fb8");
  const peak = Math.max(1, ...buckets.map((b) => b.saved_kurus));
  const choice = selected === null ? undefined : buckets[selected];
  return (
    <View style={s.panel}>
      <Row>
        <T type="left">{tr("Korunan tutar")}</T>
        <T type="hint">
          {buckets.length === 7
            ? tr("Günlük")
            : buckets.length === 6 &&
                buckets[0].end ===
                  new Date(Date.parse(buckets[0].start) + 4 * 86400000)
                    .toISOString()
                    .slice(0, 10)
              ? tr("5 günlük")
              : tr("15 günlük")}
        </T>
      </Row>
      <Row style={{ alignItems: "flex-end", gap: 3 }}>
        {buckets.map((b, i) => (
          <Pressable
            key={b.start}
            accessibilityRole="button"
            accessibilityState={{ selected: i === selected }}
            accessibilityLabel={range(b) + ", " + amount(b.saved_kurus)}
            style={{ flex: 1, alignItems: "center", gap: 5 }}
            onPress={() => select(i === selected ? null : i)}
          >
            <View
              style={{
                height: 92,
                width: "69%",
                maxWidth: 32,
                borderRadius: 16,
                justifyContent: "flex-end",
                backgroundColor: paint("#e8f1fb"),
              }}
            >
              <View
                style={{
                  borderRadius: 16,
                  height: b.saved_kurus
                    ? Math.max(6, (92 * b.saved_kurus) / peak)
                    : 3,
                  backgroundColor:
                    i === selected
                      ? blue
                      : b.saved_kurus
                        ? paint("#96c8fa")
                        : paint("#ccdeee"),
                }}
              />
            </View>
            <T
              style={{
                fontSize: 11,
                color: i === selected ? blue : paint("#506d8b"),
              }}
            >
              {label(b.start)}
            </T>
          </Pressable>
        ))}
      </Row>
      <T type="hint" accessibilityLiveRegion="polite">
        {choice
          ? range(choice) +
            " · " +
            amount(choice.saved_kurus) +
            " · " +
            (choice.saved + choice.bought) +
            tr(" karar")
          : tr("Ayrıntılar için bir sütuna dokun.")}
      </T>
    </View>
  );
}
export default function InsightsScreen({
  history,
  api,
}: {
  history: HistoryRow[];
  api?: string;
}) {
  const s = useStyles();
  const [days, setDays] = useState<RangeDays>(7),
    [demo, setDemo] = useState(false),
    [remote, setRemote] = useState<{
      input: Query;
      value: Report | null;
    } | null>(null);
  const [today, setToday] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => {
      const d = new Date();
      setToday((old) => (old.toDateString() === d.toDateString() ? old : d));
    }, 60000);
    return () => clearInterval(t);
  }, []);
  const input = useMemo(
    () => queryFor(demo ? example(today) : history, days, today),
    [demo, days, history, today],
  );
  const local = useMemo(() => summarize(input), [input]);
  const online =
    api &&
    !demo &&
    input.decisions.length > 0 &&
    input.decisions.length <= 5000;
  useEffect(() => {
    if (!online) return;
    const controller = new AbortController();
    let active = true;
    const timer = setTimeout(() => controller.abort(), 5000);
    apiFetch(api + "/v1/insights", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
      signal: controller.signal,
    })
      .then((res) => {
        if (!res.ok) throw Error();
        return res.json();
      })
      .then((value) => {
        if (
          !value?.current ||
          !value?.previous ||
          !value.categories ||
          value.buckets?.length !== local.buckets.length
        )
          throw Error();
        if (active) setRemote({ input, value });
      })
      .catch(() => {
        if (active) setRemote({ input, value: null });
      })
      .finally(() => clearTimeout(timer));
    return () => {
      active = false;
      clearTimeout(timer);
      controller.abort();
    };
  }, [online, input, local]);
  const result = online && remote?.input === input ? remote.value : null;
  const {
    current: c,
    previous: p,
    buckets,
    categories: groups,
  } = result || local;
  const count = c.saved + c.bought,
    ratio = count ? Math.round((c.saved * 100) / count) : 0;
  const delta = c.saved_kurus - p.saved_kurus;
  const changed =
    !p.saved && !p.bought
      ? tr("Önceki dönemde karar yok.")
      : !delta
        ? tr("Önceki dönemle aynı tutar.")
        : tr("Önceki ") +
          days +
          tr(" güne göre ") +
          amount(Math.abs(delta)) +
          (delta > 0 ? tr(" fazla") : tr(" az"));
  return (
    <>
      <Row>
        {([7, 30, 90] as const).map((n) => (
          <Button
            key={n}
            primary={n === days}
            onPress={() => setDays(n)}
            style={{ flex: 1, paddingHorizontal: 4 }}
          >
            {n} {tr("gün")}
          </Button>
        ))}
      </Row>
      {demo && (
        <Row
          style={{
            backgroundColor: paint("#d9edff"),
            borderRadius: 16,
            paddingHorizontal: 14,
          }}
        >
          <T type="button">{tr("Örnek veriler")}</T>
          <Button plain onPress={() => setDemo(false)}>
            {tr("Geri dön")}
          </Button>
        </Row>
      )}
      <T type="hint">
        {label(buckets[0].start)} – {label(input.end)} {input.end.slice(0, 4)}
      </T>
      {!count ? (
        <View style={s.center}>
          <Ice kind="lock" size={170} />
          <T type="title">{tr("Bu dönemde karar yok")}</T>
          <T>
            {tr(
              "Bir ürünün süresi dolduğunda kararını kaydet. Sonuçlarını burada görebilirsin.",
            )}
          </T>
          <Button primary onPress={() => setDemo(true)}>
            {tr("Örnek raporu incele")}
          </Button>
        </View>
      ) : (
        <>
          <View style={[s.panel, { gap: 14 }]}>
            <Row>
              <View
                style={{
                  width: 92,
                  height: 92,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Svg width={92} height={92}>
                  <Circle
                    cx={46}
                    cy={46}
                    r={39}
                    fill="none"
                    stroke={paint("#e0edf9")}
                    strokeWidth={11}
                  />
                  {c.saved > 0 && (
                    <Circle
                      cx={46}
                      cy={46}
                      r={39}
                      fill="none"
                      stroke={paint("#88bff6")}
                      strokeWidth={11}
                      strokeLinecap="round"
                      strokeDasharray={[(245 * c.saved) / count, 246]}
                      rotation="-90"
                      origin="46,46"
                    />
                  )}
                </Svg>
                <T type="title" style={{ position: "absolute" }}>
                  {percentage(ratio)}
                </T>
              </View>
              <View style={s.grow}>
                <T type="hint">{tr("Vazgeçilen ürünler")}</T>
                <T type="title">{amount(c.saved_kurus)}</T>
                <T>
                  {time(c.minutes / 60)} {tr("emek")}
                </T>
              </View>
            </Row>
            <T type="hint">{changed}</T>
            <Row
              style={{
                borderTopWidth: 1,
                borderTopColor: paint("#d4e4f3"),
                paddingTop: 9,
              }}
            >
              <T type="hint">
                {c.saved} {tr("vazgeçtim ·")} {c.bought} {tr("aldım")}
              </T>
              <T type="hint">
                {tr("Harcama")} {amount(c.spent_kurus)}
              </T>
            </Row>
          </View>
          <ReasonReport data={result?.reasons ?? local.reasons} count={count} />
          <Chart key={days + "-" + demo} buckets={buckets} />
          {!!c.saved && (
            <View style={s.panel}>
              <T type="left">{tr("Kategoriye göre tasarruf")}</T>
              {Object.entries(groups)
                .sort((a, b) => b[1] - a[1])
                .map(([key, value]) => (
                  <Row key={key}>
                    <T style={{ width: 79, textAlign: "left", fontSize: 14 }}>
                      {tr(categories[key as Category])}
                    </T>
                    <View
                      style={{
                        flex: 1,
                        backgroundColor: paint("#e7f0fc"),
                        borderRadius: 8,
                        height: 9,
                      }}
                    >
                      <View
                        style={{
                          backgroundColor: paint("#9ccafa"),
                          height: 9,
                          borderRadius: 8,
                          width: `${(value * 100) / c.saved_kurus}%`,
                        }}
                      />
                    </View>
                    <T>{amount(value)}</T>
                  </Row>
                ))}
            </View>
          )}
          <T type="hint">
            {tr(
              "Halka, kararların içindeki vazgeçme oranını gösterir. Tutarlar, kaydettiğin ürün fiyatlarına dayanır.",
            )}
          </T>
          {online && remote?.input === input && !result && (
            <T type="hint">
              {tr("Servise ulaşılamadı. Rapor cihazda hesaplandı.")}
            </T>
          )}
        </>
      )}
    </>
  );
}
