import { apiFetch } from "./infrastructure/http";
import { Comparison } from "./Comparison";
import React, { useState, useRef, useEffect } from "react";
import { View } from "react-native";
import { Button, T, useStyles } from "./ui";
import { usePrefs } from "./preferences";
import { predictionInput, type PredictionResult } from "./prediction";
import type { Product } from "./models";

export default function Prediction({
  item,
  history,
  api,
}: {
  item: Product;
  history: Product[];
  api?: string;
}) {
  const en = usePrefs((p) => p.language === "en"),
    s = useStyles();
  const [open, show] = useState(false);
  const [state, set] = useState<PredictionResult | "busy" | "error" | null>(
    null,
  );
  const active = useRef<AbortController | null>(null);
  const input = predictionInput(item, history);
  const signature = JSON.stringify(input);
  useEffect(() => {
    set(null);
    return () => {
      active.current?.abort();
      active.current = null;
    };
  }, [signature, api]);
  async function predict() {
    const controller = new AbortController();
    active.current = controller;
    set("busy");
    const timer = setTimeout(() => controller.abort(), 20000);
    try {
      const res = await apiFetch(api + "/v1/prediction", {
        method: "POST",
        body: signature,
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
      });
      if (!res.ok) throw Error();
      const value: PredictionResult = await res.json();
      if (
        value.samples !== input.history.length ||
        !["ready", "need_history", "unreliable"].includes(value.status) ||
        (value.status === "ready" &&
          !(
            value.validation_size === Math.floor(input.history.length / 4) &&
            typeof value.probability === "number" &&
            value.probability >= 0 &&
            value.probability <= 1
          ))
      )
        throw Error();
      if (active.current === controller) set(value);
    } catch {
      if (active.current === controller) set("error");
    } finally {
      clearTimeout(timer);
    }
  }
  const n = input.history.length;
  return (
    <>
      <Button plain onPress={() => show(!open)}>
        {en ? "Could I skip this purchase?" : "Bu üründen vazgeçer miyim?"}
      </Button>
      {open && (
        <View style={s.panel}>
          <T type="left">
            {en
              ? "Personal estimate · experimental"
              : "Kişisel tahmin · deneysel"}
          </T>
          {n < 40 ? (
            <T>
              {en
                ? `An estimate needs at least 40 decisions, including both purchases and skips. You have ${n}.`
                : `Tahmin için hem aldığın hem vazgeçtiğin ürünlerden en az 40 karar gerekli. Şu anda ${n} kararın var.`}
            </T>
          ) : !api ? (
            <T>
              {en
                ? "Connect the local Python service to use estimates."
                : "Tahmin için yerel Python servisini bağla."}
            </T>
          ) : (
            <>
              <T type="hint">
                {en
                  ? `Send ${n} decisions and this item to the API using category, reason, hour and price, income ratio and work-time bands. No names or notes.`
                  : `API’ye ${n} kararın ve bu ürün için kategori, neden, saat, fiyat aralığı, gelire oran aralığı ve çalışma süresi aralığı gönderilir. Adlar ve notlar paylaşılmaz.`}
              </T>
              <Button disabled={state === "busy"} onPress={predict}>
                {state === "busy"
                  ? en
                    ? "Calculating…"
                    : "Hesaplanıyor…"
                  : en
                    ? "Send and estimate"
                    : "Gönder ve hesapla"}
              </Button>

              {state === "error" ? (
                <T>
                  {en
                    ? "Service unavailable. You can still freeze the item."
                    : "Servise ulaşılamadı. Ürünü yine de dondurabilirsin."}
                </T>
              ) : (
                state &&
                state !== "busy" &&
                (state.status === "ready" && state.probability !== null ? (
                  <>
                    <T type="title">
                      {en
                        ? `Estimated chance of skipping this item · ${Math.round(state.probability * 100)}%`
                        : `Tahmini vazgeçme olasılığın · %${Math.round(state.probability * 100)}`}
                    </T>
                    <T type="hint">
                      {en
                        ? `Checked against your last ${state.validation_size} decisions. This is an estimate.`
                        : `Son ${state.validation_size} kararınla kontrol edildi. Sonuç kesin değildir.`}
                    </T>
                    {state.probability >= 0.5 && (
                      <T>
                        {en
                          ? "Try waiting 7 days before deciding."
                          : "Karar vermeden önce 7 gün beklemeyi deneyebilirsin."}
                      </T>
                    )}
                  </>
                ) : (
                  <T>
                    {en
                      ? "No reliable estimate yet. More varied decisions may help."
                      : "Henüz güvenilir bir tahmin yok. Daha çeşitli kararlar gerekebilir."}
                  </T>
                ))
              )}
              {state && typeof state === "object" && (
                <Comparison result={state} />
              )}
            </>
          )}
        </View>
      )}
    </>
  );
}
