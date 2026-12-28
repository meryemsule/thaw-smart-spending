import NetInfo from "./infrastructure/network";
import { pending } from "./domain/mobile";
import { usePrefs } from "./preferences";
import { create } from "zustand";
import { tr } from "./preferences";
import { rememberQuote } from "./domain/observations";
import type { Records, Observation } from "./models";
import type { User } from "firebase/auth";
import { useState, useRef, useEffect } from "react";
import Storage from "@react-native-async-storage/async-storage";
import { blank, merge, report } from "./domain";
import { loadRecords, storeRecords } from "./infrastructure/records";
import { queries } from "./infrastructure/http";
import { deleteAccount, sync, watch, send } from "./firebase";
import { schedule } from "./reminders";

type Session = {
  account: User | null;
  data: Records | null;
  notice: string;
  setAccount: (account: User | null) => void;
  setData: (data: Records | null) => void;
  setNotice: (notice: string) => void;
};
export const useSession = create<Session>((set) => ({
  account: null,
  data: null,
  notice: "",
  setAccount: (account) => set({ account }),
  setData: (data) => set({ data }),
  setNotice: (notice) => set({ notice }),
}));
export function useRecords() {
  const { account, data, notice, setAccount, setData, setNotice } =
    useSession();
  const [alerts, setAlerts] = useState(false);
  const erasing = useRef(false),
    ref = useRef(blank()),
    slot = useRef(""),
    tail = useRef(Promise.resolve());
  const connected = useRef(true);
  const retrySync = useRef(() => {});
  const [offline, setOffline] = useState(false);
  function remember(row: Observation) {
    if (
      !erasing.current &&
      slot.current &&
      account?.uid === useSession.getState().account?.uid
    )
      save(rememberQuote(ref.current, row));
  }
  function save(next: Records) {
    ref.current = next;
    setData(next);
    const key = slot.current;
    tail.current = tail.current
      .then(() => storeRecords(key, next))
      .catch(() =>
        setNotice(tr("Cihazda kayıt yapılamadı. Depolama alanını kontrol et.")),
      );
  }
  useEffect(() => {
    let active = true,
      stop: (() => void) | undefined,
      version = 0;
    let listen = () => {},
      timer: ReturnType<typeof setTimeout> | undefined;
    const retry = () => {
      if (!active || timer || !connected.current) return;
      timer = setTimeout(() => {
        timer = undefined;
        listen();
      }, 15000);
    };
    retrySync.current = retry;
    const network = NetInfo.addEventListener((state) => {
      const online = state.isConnected !== false;
      if (connected.current === online) return;
      connected.current = online;
      setOffline(!online);
      if (online) listen();
      else stop?.();
    });

    async function open(user: User | null) {
      const id = ++version;
      listen = () => {};
      stop?.();
      queries.clear();
      setData(null);
      setAccount(user);
      setNotice("");
      const key = "thaw:v2:" + (user?.uid || "local");
      await tail.current;
      let state: Records;
      try {
        state = await loadRecords(key);
      } catch {
        setNotice(tr("Kayıt okunamadı. Uygulamayı yeniden aç."));
        return;
      }
      if (!active || version !== id) return;
      slot.current = key;
      ref.current = state;
      setData(state);
      if (user) {
        const fail = () => {
          if (!active || version !== id || erasing.current) return;
          setNotice(tr("Bulut bağlantısı kurulamadı. Cihaz kaydı korunuyor."));
          retry();
        };
        listen = () => {
          if (
            !active ||
            version !== id ||
            erasing.current ||
            !connected.current
          )
            return;
          stop?.();
          stop = sync(
            user.uid,
            (remote, removed) => {
              if (
                !active ||
                version !== id ||
                erasing.current ||
                !connected.current
              )
                return;
              // Hard deletes come from account erasure. Never re-upload those keys.
              const local = ref.current;
              const next = merge(remote, local);
              for (const key of removed) {
                if (key === "settings") next.settings = remote.settings;
                else if (key.startsWith("goal-")) delete next.goals[key];
                else delete next.products[key];
              }
              if (JSON.stringify(next) !== JSON.stringify(ref.current))
                save(next);
              for (const [key, record] of pending(next, remote))
                send(user.uid, key, record).catch(fail);
            },
            fail,
          );
        };
        listen();
      }
    }
    Storage.getItem("thaw:alerts")
      .then((v) => setAlerts(v === "yes"))
      .catch(() => {});
    const unsubscribe = watch(open);
    if (!unsubscribe) open(null);
    return () => {
      active = false;
      network();
      clearTimeout(timer);
      stop?.();
      unsubscribe?.();
    };
  }, []);
  useEffect(() => {
    if (data)
      schedule(alerts ? report(data).active : []).catch(() =>
        setNotice(tr("Bildirim planlanamadı. Telefon izinlerini kontrol et.")),
      );
  }, [alerts, data]);
  function commit(next: Records, key: string) {
    if (erasing.current) return;
    save(next);
    if (account && connected.current)
      send(
        account.uid,
        key,
        key === "settings"
          ? next.settings
          : key.startsWith("goal-")
            ? next.goals[key]
            : next.products[key],
      ).catch(() => {
        if (useSession.getState().account?.uid !== account.uid) return;
        retrySync.current();
        setNotice(
          tr("Değişiklik cihazda saklandı. Bulut bağlantısını kontrol et."),
        );
      });
  }
  function notify(value: boolean) {
    setAlerts(value);
    Storage.setItem("thaw:alerts", value ? "yes" : "no").catch(() =>
      setNotice(tr("Tercih kaydedilemedi.")),
    );
  }
  async function erase(password: string) {
    if (erasing.current) throw Error();
    erasing.current = true;
    const key = slot.current;
    const remove = async () => {
      await tail.current;
      await Storage.removeItem(key);
      queries.clear();
      ref.current = blank();
    };
    try {
      if (account) await deleteAccount(account, password, remove);
      else {
        await remove();
        setData(blank());
      }
    } finally {
      erasing.current = false;
    }
  }
  return {
    offline:
      account && offline
        ? usePrefs.getState().language === "en"
          ? "Offline · Changes will sync when connected"
          : "Çevrimdışı · Bağlanınca eşitlenecek"
        : "",
    data,
    account,
    commit,
    alerts,
    notify,
    notice,
    setNotice,
    remember,
    erase,
  };
}
