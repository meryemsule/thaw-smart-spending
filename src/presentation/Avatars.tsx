import React, { useState } from "react";
import ProductPhoto from "./ProductPhoto";
import type { Settings } from "../models";
import { Field, Button } from "../ui";
import { View, Pressable, Image } from "react-native";
import Svg, { Circle, Path, Ellipse } from "react-native-svg";
import { Avatar } from "../ProfileParts";
import { paint, usePrefs } from "../preferences";
import { T, useStyles } from "../ui";
const labels = [
  "Klasik",
  "Gözlüklü",
  "Topuzlu",
  "Kıvırcık",
  "Bereli",
  "Kedi",
  "Penguen",
  "Kutup ayısı",
  "Tilki",
  "Koala",
  "Kar tavşanı",
  "Kral penguen",
];
const names = [
  "Classic",
  "Glasses",
  "Bun",
  "Curls",
  "Beanie",
  "Cat",
  "Penguin",
  "Polar bear",
  "Fox",
  "Koala",
  "Snow bunny",
  "Royal penguin",
];
function Portrait({ id, size }: { id: number; size: number }) {
  if (!id) return <Avatar size={size} />;
  const special = id;
  if (id >= 8) id = [5, 7, 7, 6][id - 8];
  const tone =
    special === 8
      ? "#eb9f63"
      : special === 9
        ? "#b8c4da"
        : [
            "",
            "#ecc3a3",
            "#ffdfc3",
            "#ae7358",
            "#f5c293",
            "#f3c49d",
            "#243f5e",
            "#fff",
          ][id];
  const ink = "#293e57",
    hair = ["", "#423c45", "#8e503f", "#3c3043", "#80594b"][id] || ink;
  const animal = id >= 5;
  return (
    <Svg width={size} height={size} viewBox="0 0 96 96">
      <Circle
        cx={48}
        cy={48}
        r={48}
        fill={
          [
            "",
            "#a1c9cf",
            "#ddb7c5",
            "#aeb0d6",
            "#b3cee9",
            "#97bece",
            "#a6cffa",
            "#93b0cf",
          ][id]
        }
      />
      {!animal && (
        <>
          <Path
            d="M14 82Q20 67 48 67Q76 67 82 82Q48 110 14 82"
            fill={["", "#477786", "#ae6784", "#f3ce91", "#5375a3"][id]}
          />
          <Path d="M39 58H57V71Q48 82 39 71Z" fill={tone} />
          <Ellipse cx={48} cy={36} rx={31} ry={30} fill={hair} />
          {id === 2 && <Circle cx={48} cy={13} r={13} fill={hair} />}
          {id === 3 &&
            [0, 1, 2, 3, 4].map((i) => (
              <Circle
                key={i}
                cx={22 + i * 13}
                cy={13 + 4 * (i - 2) ** 2}
                r={12}
                fill={hair}
              />
            ))}
          <Circle cx={22} cy={44} r={6} fill={tone} />
          <Circle cx={74} cy={44} r={6} fill={tone} />
          <Ellipse cx={48} cy={41} rx={26} ry={26} fill={tone} />
          <Path
            fill={hair}
            d={
              id === 2
                ? "M20 41Q17 11 48 11Q82 10 76 43Q61 37 53 21Q44 36 20 41"
                : "M19 38Q15 13 46 9Q81 12 76 40L66 26Q50 36 35 30L40 24Q31 35 19 38"
            }
          />
          {id === 4 && (
            <>
              <Path d="M17 31Q17 7 48 6Q80 8 79 31" fill="#4876a3" />
              <Path
                d="M18 31H78"
                stroke="#74a6ce"
                strokeWidth={12}
                strokeLinecap="round"
              />
              <Circle cx={48} cy={7} r={7} fill="#eff8ff" />
            </>
          )}
          {id === 1 && (
            <>
              <Circle
                cx={36}
                cy={44}
                r={9}
                fill="none"
                stroke={ink}
                strokeWidth={2}
              />
              <Circle
                cx={60}
                cy={44}
                r={9}
                fill="none"
                stroke={ink}
                strokeWidth={2}
              />
              <Path d="M45 43H51" stroke={ink} strokeWidth={2} />
            </>
          )}
        </>
      )}
      {special === 10 &&
        [33, 63].map((x) => (
          <Ellipse
            key={x}
            cx={x}
            cy={27}
            rx={9}
            ry={23}
            fill="#fbddec"
            stroke="white"
            strokeWidth={5}
          />
        ))}
      {animal && (
        <>
          {id === 5 && (
            <Path d="M15 50L17 15L43 31H55L79 15L81 50" fill={tone} />
          )}
          {id === 7 &&
            special !== 10 &&
            [24, 72].map((x) => (
              <Circle
                key={x}
                cx={x}
                cy={29}
                r={13}
                stroke="white"
                strokeWidth={6}
                fill="#d4e5f2"
              />
            ))}
          <Ellipse
            cx={48}
            cy={53}
            rx={34}
            ry={id === 6 ? 39 : 30}
            fill={tone}
          />
          {id === 6 && (
            <Path fill="white" d="M48 42C17 8 4 86 48 89C92 86 79 8 48 42" />
          )}
          {id !== 6 && (
            <Ellipse
              cx={48}
              cy={61}
              rx={17}
              ry={14}
              fill={id === 5 ? "#fff2df" : "#d9ecfa"}
            />
          )}
          {id === 5 && (
            <Path
              d="M10 51L27 55M10 63L27 61M86 51L69 55M86 63L69 61"
              stroke={ink}
              strokeWidth={2}
            />
          )}
          <Path
            d={
              id === 6
                ? "M37 54L48 49L59 54L48 62Z"
                : "M42 55Q48 52 54 55Q54 60 48 61Q42 60 42 55"
            }
            fill={id === 6 ? "#eeae50" : ink}
          />
        </>
      )}
      {special === 11 && (
        <Path
          d="M26 24L21 5L38 15L48 1L59 15L75 5L70 24Z"
          fill="#ffd06d"
          stroke="white"
          strokeWidth={2}
        />
      )}
      {[36, 60].map((x) => (
        <Circle key={x} cx={x} cy={animal ? 47 : 44} r={3} fill={ink} />
      ))}
      {id !== 6 && (
        <Path
          d={animal ? "M43 63Q48 68 53 63" : "M43 55Q48 60 53 55"}
          stroke={ink}
          strokeWidth={1.8}
          fill="none"
          strokeLinecap="round"
        />
      )}
    </Svg>
  );
}
export default function Avatars({
  value = 0,
  choose,
  settings,
  save,
  unlocked,
}: {
  settings?: Settings;
  save?: (p: Partial<Settings>) => void;
  unlocked?: boolean[];
  value?: number;
  choose: (avatar: number) => void;
}) {
  const [open, set] = useState(false),
    en = usePrefs((p) => p.language === "en"),
    s = useStyles();
  const list = en ? names : labels;
  const [name, edit] = useState(settings?.nickname ?? "");
  const locks = en
    ? ["Freeze a product", "Skip 5 purchases", "Complete a goal"]
    : ["Bir ürün dondur", "5 üründen vazgeç", "Bir hedef tamamla"];
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={
          (en ? "Change avatar" : "Avatarı değiştir") + " · " + list[value]
        }
        onPress={() => set(!open)}
      >
        {settings?.portrait ? (
          <Image
            source={{ uri: settings.portrait }}
            style={{ width: 96, height: 96, borderRadius: 48 }}
          />
        ) : (
          <Portrait size={96} id={value} />
        )}
        <View
          style={{
            position: "absolute",
            bottom: 0,
            right: 0,
            backgroundColor: paint("#ecf0f3"),
            padding: 4,
            borderRadius: 16,
          }}
        >
          <Svg width={19} height={19} viewBox="0 0 24 24">
            <Path
              fill={paint("#52749b")}
              d="M4 16L16 4L20 8L8 20L3 21ZM17 3L19 1L23 5L21 7Z"
            />
          </Svg>
        </View>
      </Pressable>
      {open && (
        <View style={[s.panel, { alignSelf: "stretch", paddingHorizontal: 8 }]}>
          <T type="hint">{en ? "Choose an avatar" : "Avatarını seç"}</T>
          {[0, 4, 8].map((row) => (
            <View
              key={row}
              style={{ flexDirection: "row", justifyContent: "space-evenly" }}
            >
              {list.slice(row, row + 4).map((label, i) => {
                const id = row + i;
                const locked = id >= 9 && !unlocked?.[id - 9] && value !== id;
                return (
                  <Pressable
                    key={id}
                    accessibilityRole="radio"
                    disabled={locked}
                    accessibilityLabel={
                      locked ? label + " · " + locks[id - 9] : label
                    }
                    aria-checked={id === value}
                    accessibilityState={{ checked: id === value }}
                    onPress={() => {
                      choose(id);
                      set(false);
                    }}
                    style={{
                      opacity: locked ? 0.38 : 1,
                      padding: 2,
                      borderRadius: 32,
                      borderWidth: 2,
                      borderColor:
                        id === value ? paint("#52749b") : "transparent",
                    }}
                  >
                    <Portrait id={id} size={48} />
                  </Pressable>
                );
              })}
            </View>
          ))}
          {locks.map(
            (label, i) =>
              !unlocked?.[i] && (
                <T type="hint" key={label}>
                  {list[i + 9]} · {label}
                </T>
              ),
          )}
          {save && (
            <>
              <View style={s.row}>
                <T>
                  {settings?.portrait
                    ? en
                      ? "Remove photo"
                      : "Fotoğrafı kaldır"
                    : en
                      ? "Profile photo"
                      : "Profil fotoğrafı"}
                </T>
                <ProductPhoto
                  profile
                  value={settings?.portrait}
                  onChange={(portrait) => save({ portrait })}
                />
              </View>
              <Field
                label={en ? "Display name" : "Kullanıcı adı"}
                maxLength={32}
                value={name}
                onChangeText={edit}
              />
              <Button
                primary
                onPress={() => {
                  save({ nickname: name.trim() });
                  set(false);
                }}
              >
                {en ? "Save" : "Kaydet"}
              </Button>
            </>
          )}
        </View>
      )}
    </>
  );
}
