import React, { useState, useEffect } from "react";
import { Platform, View, Share } from "react-native";
import { T, Button, Field, useStyles } from "../ui";
import { usePrefs } from "../preferences";
type Install = Event & { prompt: () => Promise<void> };
const web = Platform.OS === "web" && typeof window !== "undefined";
let install: Install | undefined;
if (web)
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    install = e as Install;
  });
export default function MobileTools() {
  const en = usePrefs((p) => p.language === "en"),
    s = useStyles();
  const [open, toggle] = useState(false),
    [help, show] = useState(false),
    [message, set] = useState(""),
    [notice, notify] = useState(""),
    [ready, mark] = useState(false);
  useEffect(() => {
    if (!web || !navigator.serviceWorker) return;
    let live = true;
    navigator.serviceWorker.ready
      .then((reg) => {
        if (live && reg.active?.scriptURL.endsWith("/thaw-sw.js")) mark(true);
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);
  async function add() {
    const event = install;
    install = undefined;
    if (event) {
      try {
        await event.prompt();
        return;
      } catch {}
    }
    show(!help);
  }
  async function share() {
    const text = "THAW · " + message.trim();
    if (!message.trim()) return;
    try {
      if (!web) await Share.share({ message: text });
      else if (navigator.share) await navigator.share({ text });
      else {
        await navigator.clipboard.writeText(text);
        notify(en ? "Copied" : "Mesaj kopyalandı");
      }
    } catch (err) {
      if ((err as Error).name !== "AbortError")
        notify(
          en
            ? "Select and copy the text above."
            : "Yukarıdaki mesajı seçip kopyalayabilirsin.",
        );
    }
  }
  return (
    <View style={{ gap: 10 }}>
      {web && location.protocol !== "file:" && (
        <View style={s.panel}>
          {ready && (
            <T type="hint">
              {en ? "Ready for offline use" : "Çevrimdışı kullanıma hazır"}
            </T>
          )}
          {!window.matchMedia("(display-mode: standalone)").matches && (
            <Button onPress={add}>
              {en ? "Add to home screen" : "Ana ekrana ekle"}
            </Button>
          )}
          {help && (
            <T type="hint">
              {en
                ? "iPhone: Safari → Share → Add to Home Screen. Android: Chrome → ⋮ → Install app."
                : "iPhone’da Safari → Paylaş → Ana Ekrana Ekle. Android’de Chrome → ⋮ → Uygulamayı yükle veya Ana ekrana ekle."}
            </T>
          )}
        </View>
      )}
      <Button onPress={() => toggle(!open)}>
        {en ? "Feedback" : "Geri bildirim"}
      </Button>
      {open && (
        <>
          <Field
            label={en ? "What could be easier?" : "Neyi kolaylaştırabiliriz?"}
            multiline
            maxLength={700}
            value={message}
            onChangeText={(v) => {
              set(v);
              notify("");
            }}
          />
          <T type="hint">
            {en
              ? "Only your message is shared. Choose a recipient yourself."
              : "Yalnızca yazdığın mesaj paylaşılır. Alıcıyı sen seçersin."}
          </T>
          {!!message.trim() && (
            <Button primary onPress={share}>
              {web && !navigator.share
                ? en
                  ? "Copy message"
                  : "Mesajı kopyala"
                : en
                  ? "Share message"
                  : "Mesajı paylaş"}
            </Button>
          )}
          {!!notice && <T>{notice}</T>}
        </>
      )}
    </View>
  );
}
