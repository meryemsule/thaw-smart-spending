import React, { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Animated, View, Pressable } from "react-native";
import Svg, {
  Path,
  Defs,
  LinearGradient,
  Stop,
  Circle,
} from "react-native-svg";
import { achievements } from "./finance";
import { money } from "./domain";
import { T, Row, useStyles } from "./ui";
import { usePrefs, paint } from "./preferences";
import type { Records } from "./models";
const icons = [
  "M22 27 36 19 50 27 50 44 36 52 22 44Z M22 27 36 35 50 27 M36 35V52",
  "M36 18V54M20 27 52 45M20 45 52 27M30 22 36 28 42 22M30 50 36 44 42 50M21 34 29 32 27 24M45 48 43 40 51 38M21 38 29 40 27 48M45 24 43 32 51 34",
  "M16 48 32 20 41 35 46 28 57 48Z M26 31 32 36 37 29 M35 45 41 35",
  "M24 19H48M24 53H48M27 19V26L45 46V53M45 19V26L27 46V53M28 47H44",
  "M16 30 25 20H47L56 30 36 52Z M16 30H56 M25 20 36 52 47 20 M29 30 36 20 43 30",
];
function Medal({ index, earned }: { index: number; earned: boolean }) {
  const scale = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    let mounted = true;
    if (earned)
      AccessibilityInfo.isReduceMotionEnabled()
        .then((reduced) => {
          if (mounted && !reduced) {
            scale.setValue(0.8);
            Animated.spring(scale, {
              toValue: 1,
              delay: index * 65,
              useNativeDriver: true,
              friction: 4,
            }).start();
          }
        })
        .catch(() => {});
    return () => {
      mounted = false;
      scale.stopAnimation();
    };
  }, [earned, index, scale]);
  const color = earned ? "#6199ce" : "#92a9bf";
  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <Svg width={68} height={72} viewBox="0 0 72 76">
        <Defs>
          <LinearGradient id={"ice" + index} x1="0%" x2="80%" y1="0%" y2="95%">
            <Stop offset="0" stopColor="#fff" />
            <Stop offset="1" stopColor={earned ? "#b5deff" : "#e8eff5"} />
          </LinearGradient>
        </Defs>
        <Path d="M36 3 64 19V52L36 69 8 52V19Z" fill={color} />
        <Path
          d="M36 3 64 19V49L36 65 8 49V19Z"
          fill={"url(#ice" + index + ")"}
          stroke={color}
          strokeWidth={1.4}
        />
        <Path
          d="M36 8 59 22V46L36 60 13 46V22Z"
          fill="none"
          stroke="#ffffff"
          strokeWidth={1.6}
        />
        <Path
          d={icons[index]}
          fill="none"
          stroke={color}
          strokeWidth={2.6}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        {earned && (
          <>
            <Circle cx={56} cy={56} r={10} fill={color} />
            <Path
              d="M51 56l3 3 6-7"
              stroke="white"
              strokeWidth={2.2}
              fill="none"
            />
          </>
        )}
      </Svg>
    </Animated.View>
  );
}
export default function Awards({ data }: { data: Records }) {
  const en = usePrefs((p) => p.language === "en"),
    s = useStyles(),
    badges = achievements(data);
  const [selected, choose] = useState<number | null>(null);
  const count = badges.filter((b) => b.earned).length;
  const names = en
    ? ["First freeze", "Cool head", "Iceberg", "Time keeper", "Goal hunter"]
    : ["İlk Buz", "Soğukkanlı", "Buz Dağı", "Zaman Ustası", "Hedef Avcısı"];
  const tasks = en
    ? [
        "Freeze one item",
        "Skip five purchases",
        "Skip ₺10,000 in purchases",
        "Protect 100 hours of work",
        "Reach a savings goal",
      ]
    : [
        "Bir ürünü dondur",
        "5 üründen vazgeç",
        "10.000 TL potansiyel tasarrufa ulaş",
        "100 saatlik emeğini koru",
        "Bir birikim hedefini tamamla",
      ];
  return (
    <>
      <T type="title">{count} / 5</T>
      <T type="hint">
        {count === 5
          ? en
            ? "Collection complete!"
            : "Koleksiyon tamamlandı!"
          : en
            ? "Tap a badge for details."
            : "İlerlemeni görmek için bir rozete dokun."}
      </T>
      {badges.map((b, i) => (
        <Pressable
          key={i}
          accessibilityRole="button"
          accessibilityState={{ expanded: selected === i }}
          onPress={() => choose(selected === i ? null : i)}
          style={[s.panel, selected === i && { borderColor: "#9fcbf5" }]}
        >
          <Row>
            <Medal index={i} earned={b.earned} />
            <View style={{ flex: 1, gap: 4 }}>
              <T type="left">{names[i]}</T>
              <T type="hint" style={{ textAlign: "left" }}>
                {tasks[i]}
              </T>
              <View
                style={{
                  backgroundColor: paint("#e3edf8"),
                  borderRadius: 8,
                  height: 6,
                }}
              >
                <View
                  style={{
                    height: 6,
                    borderRadius: 8,
                    width: `${b.progress * 100}%`,
                    backgroundColor: b.earned ? "#87bdf5" : "#a4cffb",
                  }}
                />
              </View>
            </View>
          </Row>
          {selected === i && (
            <T type="button">
              {b.earned
                ? en
                  ? "Earned"
                  : "Kazanıldı"
                : en
                  ? "Progress"
                  : "İlerleme"}{" "}
              · {i === 2 ? money(b.value) : Math.floor(b.value * 10) / 10} /{" "}
              {i === 2 ? money(b.target) : b.target}
            </T>
          )}
        </Pressable>
      ))}
      <T type="hint">
        {en
          ? "Badges reflect your current records and goals."
          : "Rozetler güncel kayıtlarına ve hedeflerine göre hesaplanır."}
      </T>
    </>
  );
}
