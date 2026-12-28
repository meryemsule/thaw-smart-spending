import { tr, percentage } from "./preferences";
import type { Product } from "./models";
import React, { useRef, useEffect, useState } from "react";
import { View, Animated, AccessibilityInfo } from "react-native";
import Svg, { Ellipse, Path } from "react-native-svg";
import Ice from "./Ice";
import { iceState } from "./features";
import { T } from "./ui";
export function useMotion() {
  const [reduce, set] = useState(false);
  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((v) => {
        if (active) set(v);
      })
      .catch(() => {});
    const sub = AccessibilityInfo.addEventListener("reduceMotionChanged", set);
    return () => {
      active = false;
      sub?.remove();
    };
  }, []);
  return !reduce;
}
function Drop({
  size,
  x,
  y,
  delay,
}: {
  size: number;
  x: number;
  y: number;
  delay: number;
}) {
  const t = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const a = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(t, {
          toValue: 1,
          duration: 1600,
          useNativeDriver: true,
        }),
      ]),
    );
    a.start();
    return () => a.stop();
  }, []);
  return (
    <Animated.View
      style={{
        position: "absolute",
        left: x * size,
        top: y * size,
        opacity: t.interpolate({
          inputRange: [0, 0.2, 0.82, 1],
          outputRange: [0, 0.95, 0.9, 0],
        }),
        transform: [{ translateY: Animated.multiply(t, size * (0.87 - y)) }],
      }}
    >
      <Svg width={10} height={16} viewBox="0 0 10 16">
        <Path
          d="M5 0Q12 10 8 13Q5 16 2 13Q-2 10 5 0"
          fill="#76bbf8"
          stroke="white"
          strokeWidth={1}
        />
      </Svg>
    </Animated.View>
  );
}
export function TimedIce({
  item,
  size,
  done = false,
  compact = false,
}: {
  item: Product;
  size: number;
  done?: boolean;
  compact?: boolean;
}) {
  const [now, tick] = useState(Date.now);
  const motion = useMotion();
  useEffect(() => {
    if (done) return;
    const interval = Math.max(
      500,
      Math.min(60000, (item.until - (item.frozenAt ?? item.updated)) / 150),
    );
    const id = setInterval(() => {
      const n = Date.now();
      tick(n);
      if (n >= item.until) clearInterval(id);
    }, interval);
    return () => clearInterval(id);
  }, [item.until, item.updated, done]);
  const { progress, cracked, stage } = iceState(item, now);
  const finish = done || progress >= 1;
  const melt = finish && !motion ? 1 : Math.min(0.99, progress);
  return (
    <View style={{ alignItems: "center", alignSelf: "center" }}>
      <View style={{ width: size, height: size }}>
        <Svg
          width={size}
          height={size}
          viewBox="0 0 280 280"
          style={{ position: "absolute" }}
        >
          <Ellipse
            cx={140}
            cy={239}
            rx={50 + 81 * progress}
            ry={8 + 18 * progress}
            fill="#a7d8ff"
            fillOpacity={progress * 0.65}
            stroke="#f9fdff"
            strokeOpacity={progress}
          />
          <Ellipse
            cx={215}
            cy={265}
            rx={17 * progress}
            ry={4 * progress}
            fill="#a7d8ff"
          />
        </Svg>
        <Ice
          name={item.name}
          photo={item.photo}
          interactive={!compact && !finish}
          kind={item.kind}
          size={size}
          mode={finish ? (compact || !motion ? "dry" : "melt") : "still"}
          thaw={melt}
          cracked={cracked}
        />
        {!compact && !finish && progress > 0.32 && motion && (
          <>
            <Drop size={size} x={0.12} y={0.57} delay={350} />
            <Drop size={size} x={0.84} y={0.6} delay={950} />
          </>
        )}
      </View>
      {!compact && !finish && (
        <T type="hint">
          {tr(stage)} · {percentage(Math.floor(progress * 100))}{" "}
          {tr("tamamlandı")}
        </T>
      )}
    </View>
  );
}
export function Snow({ size }: { size: number }) {
  const phase = useRef(new Animated.Value(0)).current;
  const motion = useMotion();
  useEffect(() => {
    const a = Animated.timing(phase, {
      toValue: 1,
      duration: 2400,
      useNativeDriver: true,
    });
    a.start();
    return () => a.stop();
  }, []);
  if (!motion) return null;
  return (
    <View
      pointerEvents="none"
      style={{ position: "absolute", width: size, height: size }}
    >
      {Array.from({ length: 17 }, (_, i) => {
        const start = (i % 5) * 0.065;
        const t = phase.interpolate({
          inputRange: [start, start + 0.65],
          outputRange: [0, 1],
          extrapolate: "clamp",
        });
        return (
          <Animated.View
            key={i}
            style={{
              position: "absolute",
              left: (((i * 37) % 100) / 100) * size,
              top: 0,
              opacity: t.interpolate({
                inputRange: [0, 0.15, 0.7, 1],
                outputRange: [0, 1, 0.95, 0],
              }),
              transform: [
                { translateY: Animated.multiply(t, size * 0.95) },
                { translateX: Animated.multiply(t, i % 2 ? 22 : -22) },
                {
                  rotate: t.interpolate({
                    inputRange: [0, 1],
                    outputRange: ["0deg", "150deg"],
                  }),
                },
              ],
            }}
          >
            <T
              style={{
                color: i % 2 ? "#5599d7" : "#ffffff",
                fontSize: 14 + (i % 4) * 3,
              }}
            >
              ❄
            </T>
          </Animated.View>
        );
      })}
    </View>
  );
}
