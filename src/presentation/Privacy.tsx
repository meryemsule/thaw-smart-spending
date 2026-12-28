import React, { useEffect, useState, useRef } from "react";
import { AppState, Platform, View } from "react-native";
import * as Local from "expo-local-authentication";
import * as Secure from "expo-secure-store";
import { create } from "zustand";
import { usePrefs } from "../preferences";
import { T, Field, Button, Row, useStyles } from "../ui";
import { exportData } from "../infrastructure/transfer";
import type { Records } from "../models";
const native = Platform.OS !== "web";
const lockKey = "thaw.biometrics";
const useLock = create<{ enabled: boolean }>(() => ({ enabled: false }));
async function authenticate(en: boolean) {
  if (!(await Local.hasHardwareAsync()) || !(await Local.isEnrolledAsync()))
    return false;
  return (
    await Local.authenticateAsync({
      promptMessage: en ? "Unlock THAW" : "THAW kilidini aç",
      disableDeviceFallback: true,
      biometricsSecurityLevel: "strong",
      fallbackLabel: "",
    })
  ).success;
}
export function Gate({ children }: { children: React.ReactNode }) {
  const [locked, lock] = useState(native),
    [busy, setBusy] = useState(false),
    [failed, fail] = useState(false);
  const en = usePrefs((p) => p.language === "en"),
    s = useStyles(),
    pending = useRef(false);
  async function unlock() {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    try {
      const enabled = (await Secure.getItemAsync(lockKey)) === "on";
      useLock.setState({ enabled });
      if (!enabled || (await authenticate(en))) {
        lock(false);
        fail(false);
      } else fail(true);
    } catch {
      fail(true);
    } finally {
      setBusy(false);
      pending.current = false;
    }
  }
  useEffect(() => {
    if (!native) return;
    void unlock();
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "background" && useLock.getState().enabled) lock(true);
    });
    return () => sub.remove();
  }, []);
  if (!locked) return <>{children}</>;
  return (
    <View style={[s.root, s.center]}>
      <T type="brand">THAW</T>
      <Button disabled={busy} onPress={unlock}>
        {en ? "Unlock" : "Kilidi aç"}
      </Button>
      {failed && (
        <T>{en ? "Authentication failed." : "Kimlik doğrulanamadı."}</T>
      )}
    </View>
  );
}
export function Privacy({
  data,
  account,
  erase,
}: {
  data: Records;
  account: boolean;
  erase: (password: string) => Promise<void>;
}) {
  const en = usePrefs((p) => p.language === "en"),
    s = useStyles(),
    enabled = useLock((p) => p.enabled);
  const [status, message] = useState(""),
    [confirm, show] = useState(false),
    [password, set] = useState(""),
    [busy, wait] = useState(false);
  async function perform(action: () => Promise<void>) {
    if (busy) return;
    wait(true);
    message("");
    try {
      await action();
    } catch {
      message(
        en
          ? "Action incomplete. Check credentials, device permissions and connection."
          : "İşlem tamamlanamadı. Parolanı, cihaz izinlerini ve bağlantını kontrol et.",
      );
    } finally {
      wait(false);
    }
  }
  return (
    <View style={s.panel}>
      <T type="left">{en ? "Privacy & data" : "Gizlilik ve veriler"}</T>
      {native && (
        <Button
          disabled={busy}
          onPress={() =>
            perform(async () => {
              if (!(await authenticate(en))) throw Error();
              await Secure.setItemAsync(lockKey, enabled ? "off" : "on");
              useLock.setState({ enabled: !enabled });
            })
          }
        >
          {en
            ? enabled
              ? "Disable biometric lock"
              : "Enable biometric lock"
            : enabled
              ? "Biyometrik kilidi kapat"
              : "Biyometrik kilidi aç"}
        </Button>
      )}
      <T type="hint">
        {en
          ? "Your JSON export is unencrypted. Keep it private."
          : "JSON dosyası şifresizdir. Güvenli bir yerde sakla."}
      </T>
      <Button
        disabled={busy}
        onPress={() =>
          perform(() =>
            exportData(
              JSON.stringify(
                {
                  version: 1,
                  exportedAt: new Date().toISOString(),
                  records: data,
                },
                null,
                2,
              ),
            ),
          )
        }
      >
        {en ? "Export data" : "Verilerimi dışa aktar"}
      </Button>
      {!confirm ? (
        <Button plain disabled={busy} onPress={() => show(true)}>
          {account
            ? en
              ? "Delete account and records"
              : "Hesabı ve verileri sil"
            : en
              ? "Delete local records"
              : "Yerel kayıtları sil"}
        </Button>
      ) : (
        <>
          <T>
            {account
              ? en
                ? "Delete this account, its cloud records and its records on this device permanently?"
                : "Bu hesap, bulut kayıtları ve bu cihazdaki hesap verileri kalıcı olarak silinsin mi?"
              : en
                ? "Permanently erase this device’s guest products, goals and income settings?"
                : "Bu cihazdaki misafir ürünleri, hedefleri ve gelir ayarları kalıcı olarak silinsin mi?"}
          </T>
          {account && (
            <Field
              label={en ? "Current password" : "Mevcut parola"}
              secureTextEntry
              value={password}
              onChangeText={set}
            />
          )}
          <Row>
            <Button
              disabled={busy}
              style={s.grow}
              onPress={() => {
                show(false);
                set("");
                message("");
              }}
            >
              {en ? "Cancel" : "İptal"}
            </Button>
            <Button
              style={s.grow}
              disabled={busy || (account && !password)}
              onPress={() =>
                perform(async () => {
                  const pw = password;
                  set("");
                  await erase(pw);
                  show(false);
                })
              }
            >
              {en ? "Delete permanently" : "Kalıcı olarak sil"}
            </Button>
          </Row>
        </>
      )}
      {!!status && <T>{status}</T>}
    </View>
  );
}
