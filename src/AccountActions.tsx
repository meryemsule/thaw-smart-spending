import React, { useState } from "react";
import type { User } from "firebase/auth";
import { Button, T } from "./ui";
import {
  emulator,
  resetPassword,
  verifyEmail,
  refreshAccount,
} from "./firebase";
import { usePrefs } from "./preferences";
type Action = "reset" | "verify" | "refresh";
export function AccountActions({
  account,
  email = "",
}: {
  account?: User;
  email?: string;
}) {
  const [busy, setBusy] = useState(false),
    [status, setStatus] = useState<
      "invalid" | "sent" | "pending" | "error" | null
    >(null);
  const en = usePrefs((p) => p.language === "en");
  async function run(action: Action) {
    if (action === "reset" && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim()))
      return setStatus("invalid");
    setStatus(null);
    setBusy(true);
    try {
      if (action === "reset") await resetPassword(email.trim(), en);
      else if (account && action === "verify") await verifyEmail(account, en);
      else if (account) await refreshAccount(account);
      setStatus(action === "refresh" ? "pending" : "sent");
    } catch {
      setStatus("error");
    } finally {
      setBusy(false);
    }
  }
  if (account?.emailVerified)
    return <T type="hint">{en ? "Email verified" : "E-posta doğrulandı"}</T>;
  return (
    <>
      {account ? (
        <>
          <Button disabled={busy} onPress={() => run("verify")}>
            {en ? "Verify email" : "E-postamı doğrula"}
          </Button>
          <Button plain disabled={busy} onPress={() => run("refresh")}>
            {en ? "Check verification" : "Doğrulamayı kontrol et"}
          </Button>
        </>
      ) : (
        <Button plain disabled={busy} onPress={() => run("reset")}>
          {en ? "Forgot password?" : "Parolamı unuttum"}
        </Button>
      )}
      {status && (
        <T accessibilityLiveRegion="polite" type="hint">
          {status === "invalid"
            ? en
              ? "Enter a valid email above."
              : "Yukarıya geçerli bir e-posta yaz."
            : status === "pending"
              ? en
                ? "Email still unverified."
                : "E-posta henüz doğrulanmadı."
              : status === "error"
                ? en
                  ? "Could not complete the request. Try again later."
                  : "İşlem tamamlanamadı. Daha sonra tekrar dene."
                : emulator
                  ? en
                    ? "Test mode. Check the emulator terminal for a link."
                    : "Test modunda bağlantı için emülatör terminaline bak."
                  : en
                    ? "Check your inbox if this address is registered."
                    : "Adres kayıtlıysa gelen kutunu kontrol et."}
        </T>
      )}
    </>
  );
}
