import React, { useState } from "react";
import { Pressable, View } from "react-native";
import * as Picker from "expo-image-picker";
import { manipulateAsync, SaveFormat } from "expo-image-manipulator";
import { T } from "../ui";
import { paint, usePrefs } from "../preferences";
import Svg, { Path, Circle } from "react-native-svg";

export default function ProductPhoto({
  value,
  profile = false,
  onChange,
}: {
  value?: string;
  profile?: boolean;
  onChange: (url?: string) => void;
}) {
  const en = usePrefs((p) => p.language === "en");
  const [busy, wait] = useState(false),
    [failed, error] = useState(false);
  async function pick() {
    error(false);
    if (value) {
      onChange();
      return;
    }
    wait(true);
    try {
      const choice = await Picker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        quality: 1,
        allowsEditing: true,
        aspect: [1, 1],
      });
      if (choice.canceled) return;
      const file = choice.assets[0];
      for (const size of [220, 150, 105]) {
        const result = await manipulateAsync(
          file.uri,
          [
            {
              resize:
                file.width > file.height ? { width: size } : { height: size },
            },
          ],
          { format: SaveFormat.JPEG, compress: 0.68, base64: true },
        );
        if (result.base64 && result.base64.length < 14500) {
          onChange("data:image/jpeg;base64," + result.base64);
          return;
        }
      }
      throw Error();
    } catch {
      error(true);
    } finally {
      wait(false);
    }
  }
  return (
    <View
      style={{
        position: profile ? "relative" : "absolute",
        right: 0,
        bottom: 0,
        alignItems: "flex-end",
      }}
    >
      {failed && (
        <T accessibilityRole="alert" type="hint">
          {en ? "Try another photo" : "Başka fotoğraf dene"}
        </T>
      )}
      <Pressable
        disabled={busy}
        accessibilityRole="button"
        accessibilityLabel={
          profile && !value
            ? en
              ? "Add profile photo"
              : "Profil fotoğrafı ekle"
            : value
              ? en
                ? "Remove photo"
                : "Fotoğrafı kaldır"
              : en
                ? "Add product photo"
                : "Ürün fotoğrafı ekle"
        }
        onPress={pick}
        style={{
          alignItems: "center",
          justifyContent: "center",
          borderRadius: 24,
          width: 46,
          height: 46,
          backgroundColor: paint("#ffffffaa"),
          borderWidth: 1,
          borderColor: paint("#c5d9ed"),
        }}
      >
        <Svg
          width={23}
          height={23}
          viewBox="0 0 24 24"
          fill="none"
          stroke={paint("#52749b")}
          strokeWidth={1.65}
          strokeLinejoin="round"
          strokeLinecap="round"
        >
          {value ? (
            <Path d="M6 6L18 18 M6 18L18 6" />
          ) : (
            <>
              <Path d="M3 6H7L9 3H15L17 6H21Q23 6 23 8V18Q23 21 20 21H4Q1 21 1 18V8Q1 6 3 6Z" />
              <Circle cx={12} cy={13} r={4} />
            </>
          )}
        </Svg>
      </Pressable>
    </View>
  );
}
