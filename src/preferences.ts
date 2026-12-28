import { create } from "zustand";
import { english } from "./english";
export type Preferences = {
  theme?: "ice" | "mint" | "rose" | "lavender";
  home?: "classic" | "simple" | "jar";
  dark: boolean;
  language: "tr" | "en";
};
export const usePrefs = create<Preferences>(() => ({
  dark: false,
  language: "tr",
}));
export const locale = () =>
  usePrefs.getState().language === "en" ? "en-US" : "tr-TR";
export const tr = (value: string) =>
  usePrefs.getState().language === "en" ? (english[value] ?? value) : value;
export const percentage = (n: number) =>
  locale() === "en-US" ? n + "%" : "%" + n;
const night: Record<string, string> = {
  "#ecf0f3": "#101e30",
  "#52749b": "#f0f8ff",
  "#ffffff80": "#192e46",
  "#d5ebff": "#245984",
  "#bdd9f5": "#426481",
  "#eff4f8": "#101e30",
  "#e2eef8": "#0b1727",
  "#345273": "#e1efff",
  "#285078": "#f0f8ff",
  "#506d8b": "#b5cde6",
  "#748ba1": "#a4bed9",
  "#ffffffb8": "#192e46",
  "#ffffffaa": "#213c57",
  "#ffffffab": "#213c57",
  "#c5e5ff": "#245984",
  "#dceeff": "#1c4162",
  "#d9edff": "#183854",
  "#e0f1ff": "#204362",
  "#e3edf8": "#304a62",
  "#e2edf7": "#28405a",
  "#d0dfed": "#35516b",
  "#c5d9ed": "#426481",
  "#cfdfef": "#375777",
  "#dfebf7": "#28405a",
  "#e0edf9": "#294361",
  "#e7f0fc": "#213c57",
  "#e8f1fb": "#213c57",
  "#f9fdff": "#172e44",
  "#87b3dc": "#1b4162",
  "#dceaf7": "#28425d",
  "#d1e2f4": "#2e506c",
  "#d4e4f3": "#2e506c",
  "#ccdeee": "#375777",
  "#457fb8": "#a5d4ff",
};
export const shade = (hex: string, dark: boolean) =>
  dark ? (night[hex] ?? hex) : hex;
export function tint(hex: string, dark: boolean, theme: Preferences["theme"]) {
  if (!theme || theme === "ice" || dark) return shade(hex, dark);
  const i = [
    "#ecf0f3",
    "#d5ebff",
    "#bdd9f5",
    "#52749b",
    "#506d8b",
    "#d0dfed",
    "#c5d9ed",
  ].indexOf(hex);
  return (
    {
      mint: [
        "#e9f5ef",
        "#c3efde",
        "#9ed2c5",
        "#336d64",
        "#395f57",
        "#c2ded3",
        "#b8d9cf",
      ],
      rose: [
        "#faf0f3",
        "#f9dbe6",
        "#e7b9c6",
        "#915570",
        "#805369",
        "#ecd3db",
        "#e8c6d3",
      ],
      lavender: [
        "#f1effa",
        "#e3dcff",
        "#cdc0f0",
        "#675596",
        "#615983",
        "#dcd5ee",
        "#d1c7ed",
      ],
    }[theme][i] ?? hex
  );
}
export const paint = (hex: string) => {
  const { dark, theme } = usePrefs.getState();
  return tint(hex, dark, theme);
};
