import React, { useRef, useState } from "react";
import { Platform, View } from "react-native";
import { CameraView, useCameraPermissions } from "expo-camera";
import { Button, Row, T, useStyles, Field } from "../ui";
import { usePrefs } from "../preferences";
import { priceCandidates, scanValue } from "../domain/prices";
import { money } from "../domain";

export function Scanner({
  accept,
}: {
  accept: (data: { url?: string; barcode?: string; price?: number }) => void;
}) {
  const [mode, set] = useState<"closed" | "menu" | "code" | "price">("closed");
  const [message, say] = useState(""),
    [raw, type] = useState(""),
    [busy, wait] = useState(false);
  const [values, list] = useState<number[]>([]);
  const [permission, ask] = useCameraPermissions(),
    camera = useRef<CameraView>(null),
    read = useRef(false);
  const en = usePrefs((p) => p.language === "en"),
    s = useStyles();
  function code(value: string) {
    if (read.current) return;
    const parsed = scanValue(value);
    if (!parsed)
      return say(
        en
          ? "Use a retail barcode or HTTPS link."
          : "Ürün barkodu veya HTTPS bağlantısı kullan.",
      );
    read.current = true;
    accept(parsed);
    set("closed");
    type("");
  }
  async function open(target: "price" | "code") {
    say("");
    list([]);
    read.current = false;
    try {
      if (permission?.granted || (await ask()).granted) set(target);
      else say(en ? "Camera permission needed." : "Kamera izni gerekli.");
    } catch {
      say(en ? "Camera unavailable" : "Kamera kullanılamıyor");
    }
  }
  async function capture() {
    if (!camera.current) return;
    wait(true);
    try {
      const photo = await camera.current.takePictureAsync({ quality: 0.85 });
      if (!photo) throw Error();
      try {
        const reader = (await import("@react-native-ml-kit/text-recognition"))
          .default;
        const result = await reader.recognize(photo.uri);
        const options = priceCandidates(result.text);
        list(options);
        set("menu");
        say(
          options.length
            ? en
              ? "Confirm the price"
              : "Fiyatı onayla"
            : en
              ? "No clear price. Try again."
              : "Fiyat okunamadı. Yeniden dene.",
        );
      } finally {
        const { File } = await import("expo-file-system");
        const file = new File(photo.uri);
        if (file.exists) file.delete();
      }
    } catch {
      say(
        en
          ? "Use the native build or enter a price manually."
          : "Mobil derlemeyi kullan veya fiyatı elle gir.",
      );
      set("menu");
    } finally {
      wait(false);
    }
  }
  if (mode === "closed")
    return (
      <Button
        plain
        onPress={() => {
          set("menu");
          list([]);
          say("");
          read.current = false;
        }}
      >
        {en ? "Scan code or price" : "Kod veya fiyat tara"}
      </Button>
    );
  return (
    <View style={s.panel}>
      {mode === "menu" ? (
        <>
          <Row>
            <Button style={s.grow} onPress={() => open("code")}>
              {en ? "Barcode / QR" : "Barkod / QR"}
            </Button>
            {Platform.OS !== "web" && (
              <Button style={s.grow} onPress={() => open("price")}>
                {en ? "Read price" : "Etiket oku"}
              </Button>
            )}
          </Row>
          <Field
            label={en ? "Barcode or QR link" : "Barkod veya QR bağlantısı"}
            value={raw}
            onChangeText={type}
            maxLength={2048}
          />
          <Button onPress={() => code(raw)}>
            {en ? "Use code" : "Kodu kullan"}
          </Button>
        </>
      ) : (
        <>
          <CameraView
            ref={camera}
            style={{ height: 230 }}
            facing="back"
            barcodeScannerSettings={{
              barcodeTypes: ["qr", "ean13", "ean8", "upc_a", "upc_e", "itf14"],
            }}
            onBarcodeScanned={
              mode === "code" ? (event) => code(event.data) : undefined
            }
            onMountError={() => {
              say(en ? "Camera unavailable" : "Kamera kullanılamıyor");
              set("menu");
            }}
          />
          {mode === "price" && (
            <Button primary disabled={busy} onPress={capture}>
              {en ? "Capture label" : "Etiketi çek"}
            </Button>
          )}
        </>
      )}
      {!!message && <T type="hint">{message}</T>}
      {values.map((price) => (
        <Button
          key={price}
          onPress={() => {
            accept({ price });
            set("closed");
          }}
        >
          {money(price)}
        </Button>
      ))}
      <Button disabled={busy} plain onPress={() => set("closed")}>
        {en ? "Close" : "Kapat"}
      </Button>
    </View>
  );
}
