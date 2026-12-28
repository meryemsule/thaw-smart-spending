import React, { useEffect, useRef, useState } from "react";
import { View, Keyboard, Platform } from "react-native";
import { amount, category, splitPaste } from "../domain/quick";
import { lookup } from "../infrastructure/http";
import { rate, time } from "../domain";
import { usePrefs, tr } from "../preferences";
import { Button, Field, T, Row, useStyles } from "../ui";
import { Scanner } from "./Scanner";
import { Skeleton } from "./Mobile";
import type { Reading } from "../domain/recognition";
import { ScreenshotButton } from "./ScreenshotButton";
import ProductPhoto from "./ProductPhoto";
import { matching, suggest } from "../domain/coach";
import Ice from "../Ice";
import { lastSeen, priceLabel } from "../domain/observations";
import type { Product, Records, Observation } from "../models";

export default function QuickAdd({
  initial,
  reading,
  data,
  api,
  size,
  manual,
  remember,
  submit,
}: {
  remember: (q: Observation) => void;
  manual: boolean;
  initial: Product;
  reading?: Reading;
  data: Records;
  api?: string;
  size: number;
  submit: (p: Product, details: boolean) => void;
}) {
  const en = usePrefs((p) => p.language === "en"),
    s = useStyles();
  const [picture, setPicture] = useState(initial.photo);
  const [photo, setPhoto] = useState<Reading>();
  function applyImage(r: Reading) {
    edits.current = { name: true, price: true };
    setPhoto(r);
    setObserved(undefined);
    setStatus("idle");
    setCode(undefined);
    setName(r.name || (link ? name : ""));
    setPrice(r.prices.length ? priceLabel(r.prices[0]) : "");
    Keyboard.dismiss();
  }
  useEffect(() => {
    if (reading) applyImage(reading);
  }, [reading]);
  const [link, setLink] = useState(initial.url),
    [name, setName] = useState(initial.name),
    [price, setPrice] = useState(initial.price ? String(initial.price) : ""),
    [barcode, setCode] = useState(initial.barcode);
  const [status, setStatus] = useState<
    "idle" | "fetching" | "found" | "manual"
  >("idle");
  const [observed, setObserved] = useState(initial.observedAt);
  const [attempt, retry] = useState(0);
  const edits = useRef({ name: false, price: false });
  const details = splitPaste(link);
  const target = details?.target;
  const value = amount(price);
  const kind = category(name);
  const duplicate = matching(data, initial.id, link, name, barcode);
  const tip = value
    ? suggest(
        Object.values(data.products).filter(
          (p): p is Product => p.status !== "deleted",
        ),
        kind,
        value,
      )
    : undefined;
  const custom = useRef(false);
  function paste(raw: string) {
    custom.current = false;
    setPicture(undefined);
    setPhoto(undefined);
    const item = splitPaste(raw);
    edits.current = { name: false, price: false };
    setLink(item?.url ?? raw);
    const previous = item?.target ? lastSeen(data, item.target) : undefined;
    setObserved(item?.price ? undefined : previous?.at);
    setName(previous?.name || item?.name || "");
    setPrice(item?.price || (previous ? priceLabel(previous.price) : ""));
    setCode(undefined);
    setStatus("idle");
    retry((n) => n + 1);
    if (item) Keyboard.dismiss();
  }
  useEffect(() => {
    if (!initial.id && initial.url) paste(initial.url);
  }, [initial.url, initial.id]);
  useEffect(() => {
    if (!target || !api || (initial.id && !attempt)) return;
    let active = true;
    setStatus("fetching");
    const timer = setTimeout(() => {
      lookup(api, target, attempt > 1)
        .then((row) => {
          if (!active) return;
          const at = Date.now();
          if (!custom.current && row.image) setPicture(row.image);
          if (!row.price) {
            if (row.image && !edits.current.name) setName(row.name);
            setStatus("manual");
            return;
          }
          remember({ name: row.name, price: row.price, at, url: target });
          if (!edits.current.price) {
            setObserved(at);
            setPrice(priceLabel(row.price));
          }
          if (!edits.current.name) setName(row.name);
          setStatus("found");
        })
        .catch(() => {
          if (active) setStatus("manual");
        });
    }, 300);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [api, target, attempt, initial.id]);
  function save(extra: boolean) {
    if (!value) return;
    Keyboard.dismiss();
    submit(
      {
        ...initial,
        photo: picture,
        barcode,
        name: name.trim() || (en ? "Product" : "Ürün"),
        kind,
        price: value,
        observedAt: edits.current.price ? undefined : observed,
        url: details?.url ?? "",
      },
      extra,
    );
  }
  const waiting = status === "fetching" && !value;
  return (
    <>
      {(!manual || !!link) && (
        <Field
          label={tr("Ürün bağlantısı · isteğe bağlı")}
          hideLabel
          autoFocus={
            !reading && !initial.url && !manual && Platform.OS === "web"
          }
          placeholder={en ? "Paste product link" : "Ürün linkini yapıştır"}
          value={link}
          autoCapitalize="none"
          autoCorrect={false}
          maxLength={4096}
          keyboardType="url"
          onChangeText={paste}
          clearButtonMode="while-editing"
          style={{ textAlign: "center" }}
        />
      )}
      <View
        style={{ height: Math.min(size * 0.7, 164), justifyContent: "center" }}
      >
        {waiting ? (
          <Skeleton compact />
        ) : (
          <Ice
            size={Math.min(size * 0.7, 164)}
            mode="dry"
            name={name}
            photo={picture}
            kind={kind}
          />
        )}
        <ProductPhoto
          value={picture}
          onChange={(v) => {
            custom.current = true;
            setPicture(v);
          }}
        />
      </View>
      <View style={s.panel}>
        <Field
          hideLabel
          label={tr("Ürün adı")}
          multiline
          scrollEnabled={false}
          placeholder={
            en ? "Product name · optional" : "Ürün adı · isteğe bağlı"
          }
          value={name}
          maxLength={75}
          onChangeText={(v) => {
            edits.current.name = true;
            setName(v);
          }}
          style={{
            textAlign: "center",
            borderWidth: 0,
            backgroundColor: "transparent",
            minHeight: name.length > 30 ? 50 : 36,
            paddingHorizontal: 2,
            fontSize: 15,
            paddingVertical: 4,
          }}
        />
        <View style={{ position: "relative" }}>
          <Field
            hideLabel
            label={tr("Fiyat (₺)")}
            autoFocus={manual && !initial.price}
            placeholder={tr("Fiyat (₺)")}
            selectTextOnFocus
            value={price}
            maxLength={18}
            keyboardType="decimal-pad"
            onChangeText={(v) => {
              edits.current.price = true;
              setPrice(v);
            }}
            style={{
              fontWeight: "600",
              fontSize: 23,
              textAlign: "center",
              minHeight: 48,
              paddingVertical: 6,
            }}
          />
          {value > 0 && (
            <T
              style={{ position: "absolute", left: 15, top: 13, fontSize: 18 }}
            >
              ₺
            </T>
          )}
        </View>
        {photo && (
          <T type="hint">
            {en
              ? "From screenshot · Check the details"
              : "Ekran görüntüsünden okundu · Kontrol et"}
          </T>
        )}
        {photo && photo.prices.length > 1 && (
          <Row style={{ flexWrap: "wrap", justifyContent: "center" }}>
            {photo.prices.map((p) => (
              <Button
                key={p}
                primary={p === value}
                style={{
                  minHeight: 35,
                  paddingHorizontal: 8,
                  paddingVertical: 4,
                }}
                onPress={() => setPrice(priceLabel(p))}
              >
                {priceLabel(p)} ₺
              </Button>
            ))}
          </Row>
        )}
        <T type="hint" accessibilityLiveRegion="polite">
          {value
            ? (observed && !edits.current.price && status !== "found"
                ? (en ? "Last seen · " : "Son görülen · ") +
                  new Date(observed).toLocaleDateString(
                    en ? "en-GB" : "tr-TR",
                  ) +
                  " · "
                : status === "found" && !edits.current.price
                  ? en
                    ? "Store price · "
                    : "Mağaza fiyatı · "
                  : "") +
              time(value / rate(data.settings)) +
              (en ? " of work" : " çalışma")
            : waiting
              ? en
                ? "Checking store…"
                : "Mağaza fiyatı alınıyor…"
              : price
                ? en
                  ? "Check the price"
                  : "Fiyatı kontrol et"
                : photo
                  ? en
                    ? "Enter the price"
                    : "Fiyatı gir"
                  : link
                    ? en
                      ? "No price found. Just enter the price."
                      : "Fiyat bulunamadı. Yalnızca fiyatı girmen yeterli."
                    : en
                      ? "No link? Just enter the price."
                      : manual
                        ? "Sadece fiyatı girmen yeterli."
                        : "Link yoksa sadece fiyatı gir."}
        </T>
      </View>
      {duplicate && (
        <T accessibilityRole="alert" type="hint">
          {en ? "Similar item already added" : "Benzer ürünü daha önce ekledin"}{" "}
          · {duplicate.name} · {priceLabel(duplicate.price)} ₺
          {value > 0 && value < duplicate.price
            ? en
              ? " · Price dropped"
              : " · Fiyat düştü"
            : ""}
        </T>
      )}
      <Button primary disabled={!value} onPress={() => save(false)}>
        {tr("Ürünü Dondur")}
      </Button>
      <T type="hint">
        {data.settings.days} {en ? "days to decide" : "gün sonra karar ver"}
      </T>
      {tip && (
        <T type="hint">
          {en
            ? `Try ${tip.key} days in Duration & note. You skipped ${tip.total}/${tip.n} similar purchases.`
            : `Öneri · ${tip.key} gün. Benzer ${tip.n} üründen ${tip.total} tanesini almadın. Süre ve not bölümünden seçebilirsin.`}
        </T>
      )}
      <Row style={{ justifyContent: "center", flexWrap: "wrap", gap: 0 }}>
        <Button
          plain
          disabled={!value}
          style={{ paddingHorizontal: 8 }}
          onPress={() => save(true)}
        >
          {en ? "Duration & note" : "Süre ve not"}
        </Button>
        <Scanner
          accept={(scan) => {
            if (scan.url) paste(scan.url);
            if (scan.price) {
              edits.current.price = true;
              setPrice(String(scan.price));
            }
            if (scan.barcode) {
              const saved = Object.values(data.products).find(
                (p) => p.status !== "deleted" && p.barcode === scan.barcode,
              );
              paste("");
              setCode(scan.barcode);
              if (saved && saved.status !== "deleted") {
                setName(saved.name);
                setPrice(priceLabel(saved.price));
                setObserved(
                  saved.observedAt ?? saved.frozenAt ?? saved.updated,
                );
                setLink(saved.url);
              }
            }
          }}
        />
      </Row>
      <ScreenshotButton accept={applyImage} />
      {!!barcode && <T type="hint">{barcode}</T>}
      {status === "manual" && !value && (
        <Button plain onPress={() => retry((n) => n + 1)}>
          {en ? "Retry" : "Tekrar dene"}
        </Button>
      )}
    </>
  );
}
