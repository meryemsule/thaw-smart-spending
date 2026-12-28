import React, { useEffect, useState, useRef } from "react";
import { Platform, View } from "react-native";
import { Button, T } from "../ui";
import { screenshot } from "../infrastructure/screenshot";
import { readListing, type Reading } from "../domain/recognition";
import { usePrefs } from "../preferences";
export function ScreenshotButton({
  accept,
}: {
  accept: (result: Reading) => void;
}) {
  const en = usePrefs((p) => p.language === "en");
  const [busy, setBusy] = useState(false),
    [error, say] = useState("");
  const active = useRef(true),
    lock = useRef(false);
  async function read(file?: File) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    say("");
    try {
      const text = await screenshot(file);
      if (!active.current || text === null) return;
      const result = readListing(text);
      if (!result.name && !result.prices.length) throw Error();
      accept(result);
    } catch {
      if (active.current)
        say(
          en
            ? "Could not read. Try cropping to the product name and price."
            : "Okunamadı. Görüntüyü ad ve fiyat görünecek şekilde kırpıp tekrar dene.",
        );
    } finally {
      if (active.current) setBusy(false);
      lock.current = false;
    }
  }
  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
    };
  }, []);
  useEffect(() => {
    if (Platform.OS !== "web") return;
    const paste = (e: ClipboardEvent) => {
      const file = e.clipboardData?.files[0];
      if (file?.type.startsWith("image/")) {
        e.preventDefault();
        void read(file);
      }
    };
    document.addEventListener("paste", paste);
    return () => document.removeEventListener("paste", paste);
  });
  return (
    <View>
      <Button
        style={{ minHeight: 38, paddingVertical: 7 }}
        plain
        disabled={busy}
        onPress={() => read()}
      >
        {busy
          ? en
            ? "Reading image…"
            : "Görüntü okunuyor…"
          : en
            ? "Read screenshot"
            : "Ekran görüntüsünden ekle"}
      </Button>
      {!!error && (
        <T accessibilityRole="alert" type="hint">
          {error}
        </T>
      )}
    </View>
  );
}
