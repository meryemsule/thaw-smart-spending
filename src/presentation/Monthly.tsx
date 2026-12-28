import React, { useRef, useState } from "react";
import { Platform, View, Share } from "react-native";
import Svg, { Rect, Path, Text as Label, Circle } from "react-native-svg";
import { monthCard } from "../domain/coach";
import { T, Row, Button, useStyles } from "../ui";
import { locale, usePrefs } from "../preferences";
import type { Product } from "../models";
import { money } from "../domain";
export default function Monthly({ rows }: { rows: Product[] }) {
  const [open, set] = useState(false),
    [offset, move] = useState(0),
    [note, say] = useState(""),
    s = useStyles(),
    en = usePrefs((p) => p.language === "en");
  const ref = useRef<Svg>(null);
  const now = new Date(),
    date = new Date(now.getFullYear(), now.getMonth() + offset, 1);
  const month = date.toLocaleDateString(locale(), {
    year: "numeric",
    month: "long",
  });
  const c = monthCard(rows, date),
    hours = c.hours.toLocaleString(locale(), { maximumFractionDigits: 1 });
  const lines = en
    ? [
        c.frozen + " frozen this month",
        c.count + " purchases skipped",
        money(c.amount) + " not spent",
        hours + " hours of work saved",
      ]
    : [
        c.frozen + " ürün dondurdum",
        c.count + " üründen vazgeçtim",
        money(c.amount) + " harcamadım",
        hours + " saatlik emeğimi korudum",
      ];
  async function share() {
    say("");
    try {
      if (Platform.OS === "web") {
        const svg = document
          .querySelector("#monthly-thaw svg")!
          .cloneNode(true) as SVGElement;
        svg.setAttribute("width", "1080");
        svg.setAttribute("height", "1350");
        svg.removeAttribute("style");
        const img = new Image();
        img.src =
          "data:image/svg+xml;charset=utf-8," +
          encodeURIComponent(new XMLSerializer().serializeToString(svg));
        await img.decode();
        const canvas = document.createElement("canvas");
        canvas.width = 1080;
        canvas.height = 1350;
        canvas.getContext("2d")!.drawImage(img, 0, 0, 1080, 1350);
        const blob = await new Promise<Blob>((ok, fail) =>
          canvas.toBlob((b) => (b ? ok(b) : fail())),
        );
        const file = new File([blob], "THAW.png", { type: "image/png" });
        if (navigator.canShare?.({ files: [file] }))
          await navigator.share({ files: [file] });
        else {
          const a = document.createElement("a");
          a.href = URL.createObjectURL(file);
          a.download = file.name;
          a.click();
          setTimeout(() => URL.revokeObjectURL(a.href), 15000);
          say(en ? "PNG ready" : "PNG hazır");
        }
      } else {
        const fs = await import("expo-file-system/legacy"),
          sharing = await import("expo-sharing");
        if (!(await sharing.isAvailableAsync()))
          return await Share.share({
            message: ["THAW · " + month, ...lines].join("\n"),
          });
        const raw = await new Promise<string>((ok) =>
          ref.current!.toDataURL(ok, { width: 1080, height: 1350 }),
        );
        const path = fs.cacheDirectory + "THAW-" + Date.now() + ".png";
        await fs.writeAsStringAsync(path, raw, {
          encoding: fs.EncodingType.Base64,
        });
        try {
          await sharing.shareAsync(path, {
            mimeType: "image/png",
            UTI: "public.png",
          });
        } finally {
          await fs.deleteAsync(path, { idempotent: true });
        }
      }
    } catch (e) {
      if ((e as Error).name !== "AbortError")
        say(
          en
            ? "Sharing failed. Please try again."
            : "Paylaşılamadı. Tekrar dene.",
        );
    }
  }
  return (
    <>
      <Button onPress={() => set(!open)}>
        {en ? "Monthly savings card" : "Aylık tasarruf kartım"}
      </Button>
      {open && (
        <View style={s.panel}>
          <Row>
            <Button
              onPress={() => {
                move(offset - 1);
                say("");
              }}
            >
              ‹
            </Button>
            <T>{month}</T>
            <Button
              disabled={!offset}
              onPress={() => {
                move(offset + 1);
                say("");
              }}
            >
              ›
            </Button>
          </Row>
          <View
            nativeID="monthly-thaw"
            style={{ width: "100%", aspectRatio: 0.8 }}
          >
            <Svg ref={ref} width="100%" height="100%" viewBox="0 0 320 400">
              <Rect width={320} height={400} fill="#e9f3fb" />
              <Rect
                x={10}
                y={10}
                width={300}
                height={380}
                rx={24}
                stroke="#fff"
                strokeWidth={2}
                fill="#f3f9ff"
              />
              <Label
                fontFamily="sans-serif"
                x={160}
                y={46}
                fill="#51789c"
                fontSize={16}
                fontWeight="700"
                textAnchor="middle"
              >
                T H A W
              </Label>
              <Path
                d="M160 65L207 87V140L160 164L113 140V87Z"
                fill="#b3deff"
                stroke="#fff"
                strokeWidth={2}
              />
              <Path d="M160 111L207 87V140L160 164Z" fill="#85bbef" />
              <Path
                d="M113 87L160 111L207 87M160 111V164"
                stroke="white"
                strokeWidth={2}
                fill="none"
              />
              {[70, 243, 226, 87].map((x, i) => (
                <Circle
                  key={x}
                  cx={x}
                  cy={80 + i * 19}
                  r={3 + (i % 2)}
                  fill="#c4e1f9"
                />
              ))}
              <Label
                fontFamily="sans-serif"
                x={160}
                y={199}
                fontSize={18}
                fill="#476987"
                textAnchor="middle"
              >
                {month}
              </Label>
              {lines.map((line, i) => (
                <Label
                  fontFamily="sans-serif"
                  key={i}
                  x={160}
                  y={236 + i * 38}
                  fontSize={Math.min(i === 2 ? 20 : 16, 450 / line.length)}
                  fontWeight={i === 2 ? "700" : "400"}
                  fill={i === 2 ? "#2c5c8e" : "#4d7394"}
                  textAnchor="middle"
                >
                  {line}
                </Label>
              ))}
            </Svg>
          </View>
          <T type="hint">
            {en
              ? "Frozen this month and decisions made this month are counted separately."
              : "Dondurma ve vazgeçme sayıları kendi işlem ayına göre hesaplanır."}
          </T>
          <Button primary onPress={share}>
            {en ? "Share card" : "Kartı paylaş"}
          </Button>
          {!!note && <T>{note}</T>}
        </View>
      )}
    </>
  );
}
