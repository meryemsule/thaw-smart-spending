import React, { useEffect } from "react";
import Storage from "@react-native-async-storage/async-storage";
import { usePrefs, type Preferences } from "./preferences";
import { Row, Button, T, useStyles } from "./ui";
const key = "thaw:appearance";
export function useAppearance() {
  const prefs = usePrefs();
  useEffect(() => {
    const initial = usePrefs.getState();
    let active = true;
    Storage.getItem(key)
      .then((raw) => {
        if (!active || !raw || initial !== usePrefs.getState()) return;
        const saved = JSON.parse(raw);
        usePrefs.setState({
          dark: saved.dark === true,
          theme: ["mint", "rose", "lavender"].includes(saved.theme)
            ? saved.theme
            : "ice",
          home: ["simple", "jar"].includes(saved.home) ? saved.home : "classic",
          language: saved.language === "en" ? "en" : "tr",
        });
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);
  return prefs;
}
export function Personalize() {
  const s = useStyles(),
    { dark, language, theme = "ice", home = "classic" } = usePrefs(),
    en = language === "en";
  const [error, setError] = React.useState(false);
  function change(patch: Partial<Preferences>) {
    usePrefs.setState(patch);
    setError(false);
    Storage.setItem(key, JSON.stringify(usePrefs.getState())).catch(() =>
      setError(true),
    );
  }
  return (
    <>
      <T type="left">{en ? "Appearance and language" : "Görünüm ve dil"}</T>
      <Row>
        <Button
          style={s.grow}
          primary={!dark}
          onPress={() => change({ dark: false })}
        >
          {en ? "Light" : "Açık"}
        </Button>
        <Button
          style={s.grow}
          primary={dark}
          onPress={() => change({ dark: true })}
        >
          {en ? "Dark" : "Koyu"}
        </Button>
      </Row>
      <Row>
        <Button
          style={s.grow}
          primary={!en}
          onPress={() => change({ language: "tr" })}
        >
          Türkçe
        </Button>
        <Button
          style={s.grow}
          primary={en}
          onPress={() => change({ language: "en" })}
        >
          English
        </Button>
      </Row>
      <T type="left">{en ? "Theme" : "Tema"}</T>
      {(
        [
          ["ice", "lavender"],
          ["mint", "rose"],
        ] as const
      ).map((row) => (
        <Row key={row[0]}>
          {row.map((k) => (
            <Button
              key={k}
              primary={!dark && theme === k}
              style={s.grow}
              onPress={() => change({ theme: k, dark: false })}
            >
              {
                {
                  ice: en ? "Ice blue" : "Buz mavisi",
                  mint: "Mint",
                  rose: en ? "Blush" : "Pudra",
                  lavender: en ? "Lavender" : "Lavanta",
                }[k]
              }
            </Button>
          ))}
        </Row>
      ))}
      <T type="left">{en ? "Home screen" : "Ana ekran"}</T>
      <Row>
        {(["classic", "simple", "jar"] as const).map((k, i) => (
          <Button
            style={[s.grow, { paddingHorizontal: 2 }]}
            key={k}
            primary={home === k}
            onPress={() => change({ home: k })}
          >
            {
              (en
                ? ["Classic", "Simple", "Jar"]
                : ["Klasik", "Sade", "Kumbara"])[i]
            }
          </Button>
        ))}
      </Row>
      {error && (
        <T>{en ? "Could not save preferences." : "Tercihler kaydedilemedi."}</T>
      )}
    </>
  );
}
