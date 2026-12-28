import { tr, paint, percentage } from "./preferences";
import type { Reason, Report, Outcomes } from "./models";
import React from "react";
import { View, Pressable } from "react-native";
import { T, useStyles, Row } from "./ui";
import { reasons } from "./features";
export function ReasonPicker({
  value,
  onChange,
}: {
  value?: Reason | null;
  onChange: (value: Reason | null) => void;
}) {
  return (
    <View style={{ gap: 9 }}>
      <Row>
        <T type="left">{tr("Neden almak istiyorsun?")}</T>
        <T type="hint">{tr("İsteğe bağlı")}</T>
      </Row>
      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          justifyContent: "space-between",
          rowGap: 7,
        }}
      >
        {(Object.entries(reasons) as [Reason, string][]).map(([id, title]) => (
          <Pressable
            key={id}
            accessibilityRole="button"
            accessibilityState={{ selected: value === id }}
            onPress={() => onChange(value === id ? null : id)}
            style={{
              width: "49%",
              minHeight: 45,
              justifyContent: "center",
              padding: 6,
              borderRadius: 14,
              borderWidth: 1,
              borderColor: value === id ? paint("#82b8ed") : paint("#cfdfef"),
              backgroundColor:
                value === id ? paint("#c5e5ff") : paint("#ffffffab"),
            }}
          >
            <T
              style={{
                fontSize: 13,
                lineHeight: 17,
                fontWeight: value === id ? "600" : "400",
              }}
            >
              {tr(title)}
            </T>
          </Pressable>
        ))}
      </View>
    </View>
  );
}
export function ReasonReport({
  data,
  count,
}: {
  data: Report["reasons"];
  count: number;
}) {
  const s = useStyles();
  const list = (Object.entries(data) as [Reason, Outcomes][])
    .map(([key, { saved, bought }]) => ({ key, saved, n: saved + bought }))
    .sort((a, b) => b.n - a.n || b.saved - a.saved);
  const total = list.reduce((s, p) => s + p.n, 0);
  return (
    <View style={s.panel}>
      <T type="left">{tr("Alışveriş dürtülerim")}</T>
      {!total ? (
        <T type="hint">
          {tr(
            "Ürünü dondururken bir neden seç. Karar verdiğinde vazgeçme oranını burada görebilirsin.",
          )}
        </T>
      ) : (
        <>
          <T type="hint" style={{ textAlign: "left" }}>
            {count} {tr("kararın")} {total}{" "}
            {tr(
              "tanesinde neden seçtin. Her satır vazgeçtiğin ürünlerin oranını gösterir.",
            )}
          </T>
          {list.map(({ key, saved, n }) => (
            <View key={key} style={{ gap: 5, paddingVertical: 3 }}>
              <Row>
                <T style={{ flex: 1, textAlign: "left", fontSize: 14 }}>
                  {tr(reasons[key])}
                </T>
                <T type="button">
                  {saved}/{n} · {percentage(Math.round((100 * saved) / n))}
                </T>
              </Row>
              <View
                style={{
                  height: 7,
                  backgroundColor: paint("#e3edf8"),
                  borderRadius: 9,
                }}
              >
                <View
                  style={{
                    height: 7,
                    width: `${(100 * saved) / n}%`,
                    backgroundColor: paint("#8dbef0"),
                    borderRadius: 9,
                  }}
                />
              </View>
            </View>
          ))}
          {list[0].n >= 3 && (
            <T type="hint">
              “{tr(reasons[list[0].key])}
              {tr("” dediğin")} {list[0].n} {tr("üründen")} {list[0].saved}{" "}
              {tr("tanesini bekledikten sonra almamaya karar verdin.")}
            </T>
          )}
        </>
      )}
    </View>
  );
}
