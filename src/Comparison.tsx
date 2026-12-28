import React, { useState } from "react";
import { View } from "react-native";
import { usePrefs, paint } from "./preferences";
import { Button, Row, T, useStyles } from "./ui";
import type { PredictionResult } from "./prediction";

export function Comparison({ result: r }: { result: PredictionResult }) {
  const en = usePrefs((p) => p.language === "en"),
    s = useStyles();
  const [details, show] = useState(false);
  const labels = {
    reason: en ? "Reason" : "Alma nedeni",
    category: en ? "Category" : "Kategori",
    price: en ? "Price band" : "Fiyat aralığı",
    work: en ? "Work hours" : "Çalışma süresi",
    income: en ? "Share of income" : "Gelire oran",
    hour: en ? "Time of day" : "Saat",
  };
  const score = (n: number) => n.toFixed(3).replace(".", en ? "." : ",");
  if (!r.comparison?.length || r.baseline == null) return null;
  return (
    <>
      {r.status === "ready" && !!r.influences?.length && (
        <>
          <T type="left">
            {en ? "What shaped this estimate?" : "Tahmini ne etkiledi?"}
          </T>
          {r.influences.map(({ feature, points }) => (
            <View key={feature}>
              <Row>
                <T>{labels[feature]}</T>
                <T type="button">
                  {points > 0 ? "+" : ""}
                  {String(points).replace(".", en ? "." : ",")}{" "}
                  {en ? "pp" : "puan"}
                </T>
              </Row>
              <View
                style={{
                  height: 6,
                  backgroundColor: paint("#e3edf8"),
                  borderRadius: 6,
                }}
              >
                <View
                  style={{
                    position: "absolute",
                    left: points > 0 ? "50%" : undefined,
                    right: points < 0 ? "50%" : undefined,
                    width: `${Math.abs(points) / 2}%`,
                    height: 6,
                    backgroundColor: points > 0 ? "#86bdf4" : "#789ac0",
                    borderRadius: 5,
                  }}
                />
              </View>
            </View>
          ))}
          <T type="hint">
            {en
              ? "Change in the chance of skipping compared with replacing one feature at a time with past values. Effects are not causal or additive."
              : "Her özellik sırayla geçmiş değerleriyle değiştirildi. Artı puan vazgeçme olasılığını yükselten farkı gösterir. Farklar toplanmaz ve neden sonuç ilişkisi göstermez."}
          </T>
        </>
      )}
      <Button onPress={() => show(!details)}>
        {en ? "Compare models" : "Modelleri karşılaştır"}
      </Button>
      {details && (
        <>
          <T type="hint">
            {en
              ? `Last ${r.validation_size} decisions · lower Brier is better. Historical rate score ${score(r.baseline)}.`
              : `Son ${r.validation_size} karar · düşük Brier skoru daha iyi. Geçmiş oranının skoru ${score(r.baseline)}.`}
          </T>
          {r.version && (
            <T type="hint">
              {en ? "Model version" : "Model sürümü"} · {r.version}
            </T>
          )}
          {r.comparison.map((m) => (
            <View
              key={m.name}
              style={[
                s.panel,
                m.name === r.selected && { borderColor: "#9fcbf5" },
              ]}
            >
              <T type="left">
                {m.name === "forest"
                  ? "Random Forest"
                  : en
                    ? "Logistic regression"
                    : "Lojistik regresyon"}
                {r.selected === m.name ? " ✓" : ""}
              </T>
              <T>
                Brier {score(m.brier)} · {m.correct}/{r.validation_size}{" "}
                {en ? "correct" : "doğru"}
              </T>
              {m.importance && (
                <>
                  <T type="hint">
                    {en ? "Accuracy" : "Doğruluk"} {score(m.accuracy)} · F1{" "}
                    {score(m.f1)}
                  </T>
                  <T type="hint">
                    {en ? "Precision" : "Kesinlik"} {score(m.precision)} ·{" "}
                    {en ? "Recall" : "Duyarlılık"} {score(m.recall)}
                  </T>
                  <T type="left">
                    {en ? "Feature importance" : "Özellik önemi"}
                  </T>
                  {Object.entries(m.importance)
                    .sort((a, b) => b[1] - a[1])
                    .map(([key, value]) => (
                      <Row key={key}>
                        <T type="hint">{labels[key as keyof typeof labels]}</T>
                        <T type="hint">{score(value)}</T>
                      </Row>
                    ))}
                  <T type="hint">
                    {en
                      ? "Increase in Brier error when shuffled. Positive class is skipping."
                      : "Değerler karıştırıldığında Brier hatasındaki artış. Pozitif sınıf vazgeçilen ürünlerdir."}
                  </T>
                </>
              )}
              <Row>
                <T style={s.grow}>{en ? "Actual" : "Gerçek"}</T>
                <T style={s.grow}>{en ? "Skip" : "Vazgeç"}</T>
                <T style={s.grow}>{en ? "Buy" : "Al"}</T>
              </Row>
              {m.matrix.map(([a, b], i) => (
                <Row key={i}>
                  <T style={s.grow}>
                    {i
                      ? en
                        ? "Bought"
                        : "Aldım"
                      : en
                        ? "Skipped"
                        : "Vazgeçtim"}
                  </T>
                  <T style={s.grow}>{a}</T>
                  <T style={s.grow}>{b}</T>
                </Row>
              ))}
            </View>
          ))}
          <T type="hint">
            {en
              ? "Columns show predictions. Both models use the same recent sample for selection. Future results may differ."
              : "Sütunlar tahmini gösterir. Model seçimi için aynı son kararlar kullanıldı. Gelecekteki sonuçlar değişebilir."}
          </T>
        </>
      )}
    </>
  );
}
