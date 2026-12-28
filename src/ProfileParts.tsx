import React from "react";
import { Pressable } from "react-native";
import Svg, { Circle, Path, Ellipse } from "react-native-svg";
import { T, useStyles, Row } from "./ui";
import { paint } from "./preferences";
export function Avatar({ size = 96 }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 96 96">
      <Circle cx={48} cy={48} r={48} fill="#8fa9c7" />
      <Path fill="#424a61" d="M16 68V37Q16 2 48 1Q80 2 80 37V68Z" />
      <Path fill="#d3e5f4" d="M16 83Q24 73 41 72H55Q72 73 80 83Q48 109 16 83" />
      <Path fill="#fff" d="M41 61H55V74Q48 79 41 74Z" />
      <Ellipse cx={19} cy={42} rx={5} ry={7} fill="#eff5fa" />
      <Ellipse cx={77} cy={42} rx={5} ry={7} fill="#eff5fa" />
      <Path fill="#fff" d="M19 31H77V39Q75 65 48 68Q21 65 19 39Z" />
      <Path fill="#373e51" d="M15 32Q22 0 48 0Q74 0 81 32Z" />
      <Circle cx={36} cy={40} r={3} fill="#303849" />
      <Circle cx={60} cy={40} r={3} fill="#303849" />
      <Path
        d="M44 54Q48 57 52 54"
        stroke="#b1c9de"
        strokeWidth={1.6}
        fill="none"
      />
      <Path d="M26 86Q48 95 70 86" stroke="white" strokeWidth={4} fill="none" />
    </Svg>
  );
}
export function ProfileRow({
  label,
  value,
  onPress,
  first = false,
  children,
}: {
  label: string;
  value?: string;
  onPress: () => void;
  first?: boolean;
  children?: React.ReactNode;
}) {
  const s = useStyles();
  return (
    <Pressable accessibilityRole="button" onPress={onPress}>
      <Row
        style={{
          minHeight: 43,
          paddingHorizontal: 17,
          borderTopWidth: first ? 0 : 1,
          borderColor: paint("#d0dfed"),
        }}
      >
        <T style={[s.grow, { textAlign: "left", fontSize: 13 }]}>{label}</T>
        {children ?? (
          <>
            <T type="hint">{value}</T>
            <T style={{ fontSize: 20, color: paint("#789ac0") }}>›</T>
          </>
        )}
      </Row>
    </Pressable>
  );
}
