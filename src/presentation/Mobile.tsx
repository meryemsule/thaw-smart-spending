import React from "react";
import { AccessibilityInfo, Platform, Share, View } from "react-native";
import * as Haptics from "expo-haptics";
import { Button, T, useStyles } from "../ui";
import { usePrefs, paint } from "../preferences";
import { shareText } from "../domain/mobile";
import type { Product } from "../models";
export function feedback() {
  if (Platform.OS !== "web")
    void Haptics.notificationAsync(
      Haptics.NotificationFeedbackType.Success,
    ).catch(() => {});
}
export function announce(text: string) {
  if (Platform.OS === "ios" && text)
    AccessibilityInfo.announceForAccessibility(text);
}
export function Skeleton({ compact = false }: { compact?: boolean }) {
  const en = usePrefs((p) => p.language === "en"),
    s = useStyles();
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityState={{ busy: true }}
      accessibilityLabel={en ? "Loading" : "Yükleniyor"}
      style={[s.panel, { width: "100%", gap: 12 }]}
    >
      {!compact && <T type="brand">THAW</T>}
      {[80, 54, 68].slice(0, compact ? 2 : 3).map((n) => (
        <View
          key={n}
          style={{
            height: compact ? 10 : 18,
            width: `${n}%`,
            backgroundColor: paint("#c5d8e9"),
            borderRadius: 10,
          }}
        />
      ))}
    </View>
  );
}
export function ShareProduct({
  product,
  notice,
}: {
  product: Product;
  notice: (s: string) => void;
}) {
  const en = usePrefs((p) => p.language === "en");
  const label = en ? "Share product" : "Ürünü paylaş";
  const text = shareText(product);
  async function send() {
    try {
      if (Platform.OS === "web") {
        if (navigator.share) await navigator.share({ text });
        else {
          await navigator.clipboard.writeText(text);
          notice(en ? "Copied" : "Panoya kopyalandı");
        }
      } else await Share.share({ message: text });
    } catch (e) {
      if ((e as Error).name !== "AbortError")
        notice(en ? "Could not share" : "Paylaşılamadı");
    }
  }
  return (
    <Button plain onPress={send}>
      {label}
    </Button>
  );
}
