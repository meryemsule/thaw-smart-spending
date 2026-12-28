import { tr, usePrefs, tint, type Preferences, paint } from "./preferences";
import type {
  TextProps,
  StyleProp,
  ViewStyle,
  TextInputProps,
} from "react-native";
type Layout = { children: React.ReactNode; style?: StyleProp<ViewStyle> };
import React from "react";
import {
  Text,
  View,
  Pressable,
  TextInput,
  StyleSheet,
  PanResponder,
} from "react-native";
import Svg, { Circle, Path } from "react-native-svg";

export function T({
  children,
  type,
  style,
  ...props
}: TextProps & { type?: "title" | "hint" | "button" | "brand" | "left" }) {
  const s = useStyles();
  return (
    <Text
      accessibilityRole={
        type === "title" || type === "brand" ? "header" : undefined
      }
      {...props}
      style={[s.text, type && s[type], style]}
    >
      {children}
    </Text>
  );
}
export function Button({
  children,
  onPress,
  primary = false,
  plain = false,
  style,
  disabled = false,
}: Layout & {
  onPress: () => void;
  primary?: boolean;
  plain?: boolean;
  disabled?: boolean;
}) {
  const s = useStyles();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        s.btn,
        primary && s.primary,
        plain && s.plain,
        style,
        { opacity: disabled ? 0.5 : pressed ? 0.67 : 1 },
      ]}
    >
      <T type="button">{children}</T>
    </Pressable>
  );
}
export function Row({ children, style }: Layout) {
  const s = useStyles();
  return <View style={[s.row, style]}>{children}</View>;
}
export function Field({
  label,
  hideLabel,
  ...props
}: TextInputProps & { label: string; hideLabel?: boolean }) {
  const s = useStyles();
  return (
    <View style={{ gap: 5 }}>
      {!hideLabel && (
        <T type="hint" style={{ textAlign: "left" }}>
          {label}
        </T>
      )}
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={paint("#748ba1")}
        {...props}
        style={[
          s.panel,
          { fontSize: 16, color: paint("#506d8b"), minHeight: 49 },
          props.multiline && { minHeight: 95, textAlignVertical: "top" },
          props.style,
        ]}
      />
    </View>
  );
}
export function Header({
  back,
  profile,
  title = "THAW",
  settings,
}: {
  back: () => void;
  profile?: () => void;
  settings?: () => void;
  title?: string;
}) {
  const s = useStyles();
  return (
    <Row>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={tr("Geri")}
        style={s.icon}
        onPress={back}
      >
        <Svg width={24} height={24} viewBox="0 0 24 24">
          <Circle cx={12} cy={12} r={11} fill={paint("#789ac0")} />
          <Path d="M14 6l-6 6 6 6" stroke="white" strokeWidth={2} fill="none" />
        </Svg>
      </Pressable>
      <T
        type={title === "THAW" ? "brand" : "title"}
        style={{ fontSize: title === "THAW" ? 16 : 18 }}
      >
        {title}
      </T>
      {settings ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={tr("Ayarlar")}
          style={s.icon}
          onPress={settings}
        >
          <Svg width={22} height={22} viewBox="0 0 24 24">
            <Path
              fill="#789ac0"
              fillRule="evenodd"
              d="M10 1H14L15 4 17 5 20 4 22 8 20 10V14L22 16 20 20 17 19 15 20 14 23H10L9 20 7 19 4 20 2 16 4 14V10L2 8 4 4 7 5 9 4Z M8 12a4 4 0 1 0 8 0a4 4 0 1 0-8 0"
            />
          </Svg>
        </Pressable>
      ) : profile ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={tr("Profil")}
          onPress={profile}
          style={s.icon}
        >
          <Svg width={24} height={24} viewBox="0 0 24 24">
            <Circle cx={12} cy={7} r={5} fill={paint("#789ac0")} />
            <Path d="M2 22a10 9 0 0 1 20 0Z" fill={paint("#789ac0")} />
          </Svg>
        </Pressable>
      ) : (
        <View style={s.icon} />
      )}
    </Row>
  );
}
export function Slider({
  label,
  value,
  display,
  min,
  max,
  step,
  onChange,
}: {
  label: string;
  value: number;
  display: string;
  min: number;
  max: number;
  step: number;
  onChange: (n: number) => void;
}) {
  const height = 154;
  const update = (y: number) =>
    onChange(
      Math.max(
        min,
        Math.min(
          max,
          min +
            Math.round(((1 - (y - 14) / (height - 28)) * (max - min)) / step) *
              step,
        ),
      ),
    );
  const pan = PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderGrant: (e) => update(e.nativeEvent.locationY),
    onPanResponderMove: (e) => update(e.nativeEvent.locationY),
  });
  const ratio = (value - min) / (max - min);
  return (
    <View style={{ alignItems: "center", flex: 1, gap: 9 }}>
      <T style={{ fontSize: 12 }}>{display}</T>
      <View
        {...pan.panHandlers}
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={label}
        accessibilityValue={{ min, max, now: value, text: display }}
        accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
        onAccessibilityAction={(e) =>
          onChange(
            Math.min(
              max,
              Math.max(
                min,
                value +
                  (e.nativeEvent.actionName === "increment" ? step : -step),
              ),
            ),
          )
        }
        style={{
          width: 46,
          height,
          alignItems: "center",
          ...{ touchAction: "none" },
        }}
      >
        <View
          pointerEvents="none"
          style={{
            width: 29,
            height,
            borderRadius: 18,
            backgroundColor: paint("#e2edf7"),
            overflow: "hidden",
          }}
        >
          <View
            style={{
              position: "absolute",
              bottom: 0,
              width: 29,
              height: 14 + ratio * (height - 28),
              backgroundColor: paint("#b4dafe"),
            }}
          />
          <View
            style={{
              position: "absolute",
              width: 28,
              height: 28,
              borderRadius: 14,
              bottom: ratio * (height - 28),
              backgroundColor: paint("#f9fcff"),
              borderWidth: 1,
              borderColor: paint("#c5d9ed"),
            }}
          />
        </View>
      </View>
      <T type="hint">{label}</T>
    </View>
  );
}
function makeStyles(dark: boolean, theme?: Preferences["theme"]) {
  const paint = (hex: string) => tint(hex, dark, theme);
  return StyleSheet.create({
    text: {
      fontSize: 15,
      color: paint("#506d8b"),
      textAlign: "center",
      lineHeight: 22,
    },
    brand: { fontWeight: "700", letterSpacing: 5, fontSize: 16 },
    title: { fontSize: 19, fontWeight: "600", lineHeight: 29 },
    hint: { fontSize: 13, color: paint("#506d8b"), lineHeight: 19 },
    button: { fontWeight: "500", color: paint("#52749b") },
    left: { fontWeight: "600", textAlign: "left", fontSize: 16 },
    panel: {
      padding: 14,
      backgroundColor: paint("#ffffff80"),
      borderRadius: 17,
      borderWidth: 1,
      borderColor: paint("#d0dfed"),
      gap: 8,
    },
    row: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 8,
    },
    icon: {
      width: 44,
      height: 44,
      alignItems: "center",
      justifyContent: "center",
    },
    btn: {
      paddingHorizontal: 14,
      paddingVertical: 12,
      minHeight: 51,
      borderWidth: 1,
      borderRadius: 15,
      borderColor: paint("#c5d9ed"),
      backgroundColor: paint("#ffffffaa"),
      alignItems: "center",
      justifyContent: "center",
    },
    primary: {
      backgroundColor: paint("#d5ebff"),
      borderColor: paint("#bdd9f5"),
    },
    plain: { backgroundColor: "transparent", borderWidth: 0 },
    grow: { flex: 1 },
    push: { marginTop: "auto" },
    center: {
      flexGrow: 1,
      alignItems: "center",
      justifyContent: "center",
      gap: 14,
    },
    screen: {
      flexGrow: 1,
      gap: 15,
      paddingHorizontal: 32,
      paddingTop: 55,
      paddingBottom: 28,
    },
    root: {
      flex: 1,
      width: "100%",
      maxWidth: 402,
      alignSelf: "center",
      backgroundColor: paint("#ecf0f3"),
    },
  });
}
const light = makeStyles(false),
  night = makeStyles(true);
const palettes = {
  ice: light,
  mint: makeStyles(false, "mint"),
  rose: makeStyles(false, "rose"),
  lavender: makeStyles(false, "lavender"),
};
export const useStyles = () =>
  usePrefs((p) => (p.dark ? night : palettes[p.theme ?? "ice"]));
