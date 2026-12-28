import React, { useRef, useState, useEffect } from "react";
import { PanResponder, View, Animated, Easing } from "react-native";
import Svg, {
  Polygon,
  Path,
  Defs,
  LinearGradient,
  Stop,
} from "react-native-svg";

const colors: Record<string, string> = {
  phone: "#90b6ff",
  tablet: "#8ee0ed",
  laptop: "#a4b7fb",
  watch: "#92ddd4",
  game: "#b6aff1",
  camera: "#94b8db",
  bag: "#d0b1e9",
  perfume: "#f1baca",
  shoe: "#7adbcf",
  shirt: "#9ed9fe",
  cup: "#f3cca8",
  book: "#b9c5ff",
  head: "#94d4ff",
};
export const frost = (id: string) => colors[id] || "#a9dafa";
export function useTurn(size: number) {
  const [yaw, turn] = useState(0);
  const initial = useRef(0),
    latest = useRef(yaw);
  latest.current = yaw;
  const gesture = React.useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) =>
          Math.abs(g.dx) > 5 && Math.abs(g.dx) > Math.abs(g.dy) * 1.4,
        onPanResponderGrant: () => {
          initial.current = latest.current;
        },
        onPanResponderMove: (_, g) =>
          turn(initial.current + (g.dx * 3.6) / size),
      }),
    [size],
  );
  return { yaw, turn, gesture };
}
export function Facets({
  yaw,
  color,
  front,
  size,
  cracked,
}: {
  yaw: number;
  color: string;
  front: boolean;
  size: number;
  cracked: boolean;
}) {
  // Orthographic projection of the four corners, with a fixed elevated camera.
  const corners = [0, 1, 2, 3].map((i) => {
    const a = yaw + (i * Math.PI) / 2;
    return { x: 140 + 115 * Math.sin(a), y: 72 + 61 * Math.cos(a) };
  });
  const pt = (i: number, d = 0) => {
    const p = corners[i % 4];
    return p.x + "," + (p.y + d);
  };
  const id = "frost" + React.useId().replace(/[^a-z0-9]/gi, "");
  return (
    <Svg width={size} height={size} viewBox="0 0 280 280">
      <Defs>
        <LinearGradient id={id} x1="0%" y1="0%" x2="100%" y2="95%">
          <Stop offset="0" stopColor="#ffffff" />
          <Stop offset=".6" stopColor={color} />
          <Stop offset="1" stopColor="#79b7ef" />
        </LinearGradient>
      </Defs>
      {!front && (
        <Polygon
          points={corners.map((_, i) => pt(i)).join(" ")}
          fill="#e6f8ff"
          stroke="#fff"
          strokeWidth={2}
        />
      )}
      {corners.map((p, i) => {
        const next = corners[(i + 1) % 4];
        if (next.x > p.x !== front) return null;
        const light = Math.cos(yaw + ((i + 0.5) * Math.PI) / 2);
        return (
          <Polygon
            key={i}
            points={[pt(i), pt(i + 1), pt(i + 1, 134), pt(i, 134)].join(" ")}
            fill={"url(#" + id + ")"}
            fillOpacity={front ? 0.23 + 0.23 * light : 0.86}
            stroke="#f4fcff"
            strokeWidth={2.6}
            strokeLinejoin="round"
          />
        );
      })}
      {front && (
        <>
          <Polygon
            points={corners.map((_, i) => pt(i)).join(" ")}
            fill="#edfbff"
            fillOpacity={0.22}
            stroke="#fff"
            strokeWidth={2}
          />
          {corners.map((p, i) =>
            p.y > 71 ? (
              <Path
                key={i}
                d={`M${p.x} ${p.y + 5}v74`}
                stroke="white"
                strokeOpacity={0.65}
                strokeWidth={4}
                strokeLinecap="round"
              />
            ) : null,
          )}
          {cracked && (
            <Path
              d="M124 132l34 26-15 24 32 24-11 27M158 158l35-15 10 6 28-23M142 182l-34 8-16-21-27-8"
              stroke="#f9fdff"
              strokeWidth={3}
              fill="none"
            />
          )}
        </>
      )}
    </Svg>
  );
}

export function Shatter({ size, color }: { size: number; color: string }) {
  const t = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const a = Animated.timing(t, {
      toValue: 1,
      duration: 1050,
      easing: Easing.linear,
      useNativeDriver: true,
    });
    a.start();
    return () => a.stop();
  }, [t]);
  return (
    <View
      pointerEvents="none"
      style={{ position: "absolute", width: size, height: size }}
    >
      {Array.from({ length: 18 }, (_, i) => {
        const a = (i * Math.PI) / 9,
          r = size * (0.5 + 0.035 * (i % 6)),
          w = size * (0.105 + 0.02 * (i % 4)),
          h = size * 0.22;
        const tween = (out: number[]) =>
          t.interpolate({
            inputRange: [0, 0.25, 0.5, 0.75, 1],
            outputRange: out,
          });
        const steps = [0, 0.25, 0.5, 0.75, 1];
        return (
          <Animated.View
            key={i}
            style={{
              position: "absolute",
              left: size / 2 - w / 2,
              top: size / 2 - h / 2,
              opacity: tween([1, 1, 0.9, 0.45, 0]),
              transform: [
                {
                  translateX: tween(
                    steps.map((u) => r * Math.cos(a) * (0.32 + u)),
                  ),
                },
                {
                  translateY: tween(
                    steps.map(
                      (u) =>
                        r * Math.sin(a) * (0.32 + u) +
                        size * (0.94 * u * u - 0.38 * u),
                    ),
                  ),
                },
                {
                  rotate: t.interpolate({
                    inputRange: [0, 1],
                    outputRange: [a + "rad", a + (i % 2 ? 4 : -4) + "rad"],
                  }),
                },
              ],
            }}
          >
            <Svg width={w} height={h} viewBox="0 0 34 50">
              <Polygon
                points="1,4 30,1 20,48 7,33"
                fill={color}
                stroke="white"
                strokeWidth="2"
              />
              <Polygon points="1,4 30,1 7,33" fill="white" fillOpacity=".55" />
            </Svg>
          </Animated.View>
        );
      })}
    </View>
  );
}
