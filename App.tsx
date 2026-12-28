import Avatars from "./src/presentation/Avatars";
import { ProfileRow } from "./src/ProfileParts";
import { destination, type Destination } from "./src/domain/mobile";
import {
  Skeleton,
  ShareProduct,
  feedback,
  announce,
} from "./src/presentation/Mobile";
import { useMonitor } from "./src/application/monitor";
import { ScreenshotButton } from "./src/presentation/ScreenshotButton";
import type { Reading } from "./src/domain/recognition";
import QuickAdd from "./src/presentation/QuickAdd";
import * as Clipboard from "expo-clipboard";
import { splitPaste } from "./src/domain/quick";
import { Coach, Choices } from "./src/presentation/Coach";
import Monthly from "./src/presentation/Monthly";
import Prices from "./src/presentation/Prices";
import { Gate, Privacy } from "./src/presentation/Privacy";

import Prediction from "./src/EstimatePanel";
import { incomeBand } from "./src/prediction";
import { AccountActions } from "./src/AccountActions";
import { useAppearance, Personalize } from "./src/Personalize";
import FinanceScreen from "./src/FinanceScreen";
import Awards from "./src/Awards";
import { achievements } from "./src/finance";
import { usePrefs, tr, paint, percentage } from "./src/preferences";
import type { Screen, Settings, Product, Status } from "./src/models";
import { ReasonPicker } from "./src/Reasons";
import { reasons } from "./src/features";
import Goals from "./src/Goals";
import MobileTools from "./src/presentation/MobileTools";
import { Shatter, frost } from "./src/presentation/Frost";
import { iconFor } from "./src/productIcons";
import { TimedIce, Snow, useMotion } from "./src/Thaw";
import React, { useState, useEffect, useRef } from "react";
import {
  View,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  BackHandler,
  Linking,
  Animated,
  useWindowDimensions,
} from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import Svg, { Circle } from "react-native-svg";
import InsightsScreen from "./src/InsightsScreen";
import Ice from "./src/Ice";
import {
  T,
  Button as B,
  Field,
  Row,
  Header,
  Slider,
  useStyles,
} from "./src/ui";
import {
  blank,
  report,
  rate,
  money,
  time,
  remaining,
  change,
} from "./src/domain";
import { configured, login, logout, emulator } from "./src/firebase";
import { permission, supported } from "./src/reminders";
import { useRecords } from "./src/store";
const api = process.env.EXPO_PUBLIC_API_URL;
const shop =
  api ||
  (typeof window !== "undefined" &&
  typeof document !== "undefined" &&
  document.querySelector("meta[name=thaw-shop]")
    ? "/api"
    : undefined);
const empty: Product = {
  id: "",
  updated: 0,
  until: 0,
  rate: 0,
  status: "open",
  kind: "box",
  name: "",
  url: "",
  price: 0,
  note: "",
};
function Countdown({ until }: { until: number }) {
  const [now, set] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => set(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  return (
    <T
      type="hint"
      style={{
        alignSelf: "flex-start",
        backgroundColor: paint("#dceeff"),
        paddingHorizontal: 9,
        borderRadius: 10,
      }}
    >
      {remaining(until - now)}
    </T>
  );
}
function Durations({
  value,
  select,
}: {
  value: number;
  select: (n: number) => void;
}) {
  const s = useStyles();
  return (
    <>
      <Row>
        {[7, 14, 30].map((n) => (
          <B
            key={n}
            style={[s.grow, { paddingHorizontal: 4, borderRadius: 9 }]}
            primary={n === value}
            onPress={() => select(n)}
          >
            {n === 30 ? tr("1 Ay") : n + tr(" Gün")}
          </B>
        ))}
      </Row>
    </>
  );
}
export default function App() {
  const { dark } = useAppearance();
  const [shared, setShared] = useState<Destination | null>(null);
  useEffect(() => {
    let active = true,
      received = false;
    const accept = (url: string | null) => {
      const route = destination(url);
      if (route && active) setShared(route);
    };
    if (Platform.OS === "web") {
      const hash = () => {
        if (location.hash.startsWith("#thaw://"))
          accept(location.hash.slice(1));
      };
      hash();
      window.addEventListener("hashchange", hash);
      return () => window.removeEventListener("hashchange", hash);
    }
    const sub = Linking.addEventListener("url", ({ url }) => {
      received = true;
      accept(url);
    });
    Linking.getInitialURL()
      .then((url) => {
        if (!received) accept(url);
      })
      .catch(() => {});
    return () => {
      active = false;
      sub.remove();
    };
  }, []);
  return (
    <SafeAreaProvider>
      <StatusBar style={dark ? "light" : "dark"} />
      <SafeAreaView style={{ flex: 1, backgroundColor: paint("#e2eef8") }}>
        <Gate>
          <Main shared={shared} clear={() => setShared(null)} />
        </Gate>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
function Main({
  shared,
  clear,
}: {
  shared: Destination | null;
  clear: () => void;
}) {
  const layout = usePrefs((p) => p.home);
  const motion = useMotion();
  const en = usePrefs((p) => p.language === "en");
  const s = useStyles();
  const {
    offline,
    data,
    account,
    commit,
    notice,
    setNotice,
    alerts,
    notify,
    remember,
    erase,
  } = useRecords();
  useMonitor(data, shop, commit, alerts);
  const [screen, setScreen] = useState<Screen>("loading"),
    [draft, setDraft] = useState(empty),
    [form, setForm] = useState<Settings>(() => blank().settings),
    [days, setDays] = useState(7);
  const [reading, setReading] = useState<Reading>();
  const [manual, setManual] = useState(false);
  const [historyOpen, showHistory] = useState(false);
  const [options, setOptions] = useState(false);
  const [durationOpen, toggleDuration] = useState(false);
  const [busy, setBusy] = useState(false),
    [email, setEmail] = useState(""),
    [password, setPassword] = useState(""),
    [create, setCreate] = useState(false);
  const scroll = useRef<ScrollView>(null);
  useEffect(() => {
    if (Platform.OS !== "web" || screen !== "home") return;
    const receive = (event: ClipboardEvent) => {
      const raw = event.clipboardData?.getData("text/plain");
      if (raw && splitPaste(raw)) {
        event.preventDefault();
        setDraft({ ...empty, url: raw });
        go("add");
      }
    };
    document.addEventListener("paste", receive);
    return () => document.removeEventListener("paste", receive);
  }, [screen]);
  const [allocation, allocate] = useState<string | null>(null);
  const goals = (id: string | null = null) => {
    allocate(id);
    go("goals");
  };

  const fade = useRef(new Animated.Value(1)).current;
  const { width, height } = useWindowDimensions(),
    size = Math.min(width - 70, 260, height * 0.29);
  const go = (name: Screen) => {
    setNotice("");
    setOptions(false);
    showHistory(false);
    toggleDuration(false);
    if (name !== "add") {
      setManual(false);
      setReading(undefined);
    }
    setScreen(name);
  };
  const update = (fields: Partial<Product>) =>
    setDraft((prev) => ({ ...prev, ...fields }));
  useEffect(() => announce(notice), [notice]);
  const stored = data?.products[draft.id];
  const product = stored && stored.status !== "deleted" ? stored : draft;
  useEffect(() => {
    if (data) {
      go(
        data.settings.updated || Object.keys(data.products).length || account
          ? "home"
          : "intro",
      );
      setPassword("");
      setCreate(false);
      setEmail("");

      setDraft(empty);
    }
  }, [!!data, account?.uid]);
  useEffect(() => {
    fade.setValue(0.3);
    Animated.timing(fade, {
      toValue: 1,
      duration: 230,
      useNativeDriver: true,
    }).start();
    if (screen === "freeze") {
      const t = setTimeout(() => go("home"), 670);
      return () => clearTimeout(t);
    }
    if (screen === "detail" && product.until > Date.now()) {
      const t = setInterval(() => {
        if (Date.now() >= product.until) {
          clearInterval(t);
          go("decision");
        }
      }, 500);
      return () => clearInterval(t);
    }
  }, [screen, product.until]);
  useEffect(() => {
    if (!shared || !data) return;
    clear();
    if (shared.screen === "add") {
      setDraft({ ...empty, url: shared.url });
      go("add");
    } else if (shared.screen === "product") {
      const item = data.products[shared.id];
      if (item?.status === "open") {
        setDraft(item);
        go(Date.now() >= item.until ? "decision" : "detail");
      } else {
        go("home");
        setNotice(en ? "Product unavailable" : "Ürün bulunamadı");
      }
    } else if (shared.screen === "goals") goals();
    else go(shared.screen);
  }, [shared, !!data]);
  function back() {
    if (screen === "home" || screen === "intro") return false;
    go(
      (
        {
          setup: draft.until ? "detail" : "add",
          account: "profile",
          insights: "profile",
          finance: "profile",
          awards: "profile",
          appearance: "profile",
          goals: allocation ? "home" : "profile",
          edit: "profile",
          calc: "intro",
          buy: "decision",
          remove: "detail",
          freeze: "home",
        } as Partial<Record<Screen, Screen>>
      )[screen] || "home",
    );
    return true;
  }
  useEffect(() => {
    const listener = BackHandler.addEventListener("hardwareBackPress", back);
    return () => listener.remove();
  });
  if (!data || screen === "loading")
    return (
      <View style={s.center}>
        {notice ? <T accessibilityRole="alert">{notice}</T> : <Skeleton />}
      </View>
    );
  const prefs = data.settings,
    stats = report(data);
  const saveSettings = (patch: Partial<Settings>) =>
    commit(
      { ...data, settings: { ...prefs, ...patch, updated: Date.now() } },
      "settings",
    );
  function record(status: Status) {
    if (!data) return;
    const p = status === "open" ? draft : product;
    const next = change(data, p, status, days);
    if (next === data) {
      go("home");
      return;
    }
    commit(next, p.id);
    if (status !== "deleted") feedback();
    go(status === "saved" || status === "bought" ? "result" : "home");
  }
  function freeze(item: Product, details: boolean) {
    if (!data) return;
    const p = {
      ...item,
      incomeBand: incomeBand(item.price, prefs.income),
      id: Date.now() + "-" + Math.random().toString(36).slice(2, 10),
      rate: rate(prefs),
    };
    setDraft(p);
    setDays(prefs.days);
    if (details) {
      go("setup");
      return;
    }
    commit(change(data, p, "open", prefs.days), p.id);
    feedback();
    go("freeze");
  }
  async function add() {
    let url = "";
    if (Platform.OS !== "web") {
      try {
        const raw = await Clipboard.getStringAsync();
        if (raw.length <= 4096 && splitPaste(raw)) url = raw;
      } catch {}
    }
    setDraft({ ...empty, url });
    go("add");
  }
  async function perform(fn: () => Promise<unknown>, message: string) {
    setNotice("");
    setBusy(true);
    try {
      await fn();
    } catch {
      setNotice(message);
    } finally {
      setBusy(false);
    }
  }
  const addChoices = (
    <View>
      <Row style={{ gap: 9 }}>
        <B primary style={s.grow} onPress={add}>
          {en ? "Paste link" : "Link Yapıştır"}
        </B>
        <B
          style={s.grow}
          onPress={() => {
            setManual(true);
            setDraft(empty);
            go("add");
          }}
        >
          {en ? "Enter manually" : "Elle ekle"}
        </B>
      </Row>
      <ScreenshotButton
        accept={(r) => {
          setDraft(empty);
          setReading(r);
          go("add");
        }}
      />
    </View>
  );
  const heading = (p: Product) => (
    <>
      <T>
        {p.name} · {money(p.price)}
      </T>
      <T type="title">
        {time(p.price / p.rate)} {tr("çalışma")}
      </T>
    </>
  );
  const home = () => go("home");
  const profile = () => {
    go("profile");
  };
  const header = <Header back={back} profile={profile} />;
  const button = (label: string, fn: () => void) => (
    <B
      primary
      onPress={fn}
      style={[
        s.push,
        {
          alignSelf: "center",
          minWidth: 144,
          marginBottom: height > 790 ? 56 : 18,
        },
      ]}
    >
      {label}
    </B>
  );
  let body;
  switch (screen) {
    case "intro":
      body = (
        <>
          <View
            style={{
              alignItems: "center",
              flexGrow: 1,
              justifyContent: "space-between",
              paddingTop: height * 0.016,
              paddingBottom: height * 0.128,
            }}
          >
            <T type="title" style={{ fontSize: 18 }}>
              {tr("Dürtüsel harcamalarını dondur.")}
            </T>
            <Ice
              mode="float"
              size={Math.min(width * 0.65, height * 0.303, 264)}
            />
            <T style={{ maxWidth: 290, lineHeight: 19 }}>
              {tr(
                "Beğendiğin ürünü soğuma odasına al. Gerçekten ihtiyacın olup olmadığını zaman ve emeğinle test et.",
              )}
            </T>
          </View>
          <Row
            style={{
              alignSelf: "center",
              width: "84%",
              marginBottom: height * 0.06,
            }}
          >
            <B
              style={{ width: "38%" }}
              onPress={() => {
                saveSettings({});
                home();
              }}
            >
              {tr("Atla")}
            </B>
            <B
              style={{ width: "38%" }}
              primary
              onPress={() => {
                setForm(prefs);
                go("calc");
              }}
            >
              {tr("Başlayalım")}
            </B>
          </Row>
        </>
      );
      break;
    case "edit":
    case "calc":
      body = (
        <>
          <T type="title" style={{ marginTop: 12, fontSize: 18 }}>
            {tr("Saatlik Değer Hesabı")}
          </T>
          <T>
            {tr(
              "Saatlik değerini belirle, fiyatları çalışma sürene çevirelim.",
            )}
          </T>
          <View style={s.center}>
            <Svg
              width={Math.min(252, height * 0.3)}
              height={Math.min(252, height * 0.3)}
              viewBox="0 0 182 182"
            >
              <Circle
                cx={91}
                cy={91}
                r={80}
                fill="none"
                stroke={paint("#dceaf7")}
                strokeWidth={20}
              />
              <Circle
                cx={91}
                cy={91}
                r={80}
                fill="none"
                stroke={paint("#a4cffb")}
                strokeWidth={20}
                strokeLinecap="round"
                strokeDasharray={[(503 * form.work) / 80, 504]}
                rotation="90"
                origin="91,91"
              />
            </Svg>
            <View style={{ position: "absolute" }}>
              <T type="title">{money(rate(form))}</T>
              <T type="hint">{tr("Net saatlik değerin")}</T>
            </View>
          </View>
          <View
            style={{
              borderTopLeftRadius: 44,
              borderTopRightRadius: 44,
              borderWidth: 1,
              borderBottomWidth: 0,
              borderColor: paint("#d0dfed"),
              marginHorizontal: -32,
              paddingHorizontal: 36,
              paddingTop: 10,
              paddingBottom: 44,
              gap: 32,
            }}
          >
            <View
              style={{
                backgroundColor: "#b1d4f7",
                height: 5,
                width: 55,
                borderRadius: 6,
                alignSelf: "center",
              }}
            />
            <Row>
              {(
                [
                  ["income", tr("Gelir"), 1000, 200000, 1000],
                  ["work", tr("Mesai"), 1, 80, 1],
                  ["expense", tr("Gider"), 0, 100, 1],
                  ["saving", tr("Birikim"), 0, 100, 1],
                ] as const
              ).map(([k, label, min, max, step], i) => (
                <Slider
                  key={k}
                  {...{ label, min, max, step }}
                  value={form[k]}
                  display={
                    i === 0
                      ? money(form[k])
                      : i === 1
                        ? form[k] + tr(" saat")
                        : percentage(form[k])
                  }
                  onChange={(v) =>
                    setForm((prev) => {
                      const a = { ...prev, [k]: v };
                      if (a.saving + a.expense > 100)
                        a[k === "saving" ? "expense" : "saving"] = 100 - v;
                      return a;
                    })
                  }
                />
              ))}
            </Row>
            <B
              primary
              style={{ alignSelf: "center", minWidth: 160 }}
              onPress={() => {
                saveSettings(form);
                if (screen === "edit") profile();
                else home();
              }}
            >
              {tr("Değerimi Onayla")}
            </B>
          </View>
        </>
      );
      break;
    case "home":
      body = (
        <>
          <Header back={() => go("intro")} profile={profile} />
          {layout === "jar" ? (
            <B primary onPress={() => goals()}>
              {en ? "Dream jar" : "Hayal kumbarası"}
            </B>
          ) : (
            layout !== "simple" && (
              <Row style={{ paddingHorizontal: 24, gap: 24, marginTop: 21 }}>
                {(
                  [
                    [tr("Dondurulan Ürün Sayısı"), stats.active.length],
                    [en ? "Time saved" : "Kurtarılan\nSaat", time(stats.hours)],
                  ] as const
                ).map(([label, v]) => (
                  <View
                    key={label}
                    style={[
                      s.panel,
                      s.grow,
                      { paddingHorizontal: 0, paddingVertical: 16 },
                    ]}
                  >
                    <T
                      style={{
                        height: 48,
                        paddingHorizontal: 16,
                        fontSize: 13,
                        lineHeight: 17,
                        paddingTop: 6,
                      }}
                    >
                      {label}
                    </T>
                    <T
                      type="title"
                      style={{
                        borderTopWidth: 1,
                        borderColor: paint("#d1e2f4"),
                        paddingTop: 10,
                        fontSize: 17,
                        fontWeight: "400",
                      }}
                    >
                      {v}
                    </T>
                  </View>
                ))}
              </Row>
            )
          )}
          {!stats.active.length ? (
            <View style={s.center}>
              <Ice
                kind="lock"
                size={Math.min(width * 0.65, height * 0.303, 264)}
              />
              <T type="title" style={{ fontSize: 16 }}>
                {tr("Soğuma odası şu an boş.")}
              </T>
              <T type="hint" style={{ maxWidth: 240 }}>
                {en
                  ? "Quiet and clear. No impulse purchases on ice yet."
                  : "Sakin ve berrak bir zihin. Dondurulmuş hiçbir dürtüsel istek yok."}
              </T>
            </View>
          ) : (
            <>
              {addChoices}
              <T type="left">{tr("Soğuma Odası")}</T>
              {stats.active.map((p) => (
                <Pressable
                  key={p.id}
                  accessibilityLabel={[
                    p.name,
                    money(p.price),
                    Date.now() >= p.until
                      ? en
                        ? "Ready"
                        : "Süre doldu"
                      : en
                        ? "Cooling"
                        : "Soğuyor",
                  ].join(", ")}
                  accessibilityRole="button"
                  onPress={() => {
                    setDraft(p);
                    go(Date.now() >= p.until ? "decision" : "detail");
                  }}
                  style={[s.row, s.panel, { padding: 10 }]}
                >
                  <TimedIce item={p} size={76} compact />
                  <View style={s.grow}>
                    <T type="left">{p.name}</T>
                    <T type="hint" style={{ textAlign: "left" }}>
                      {time(p.price / p.rate)} {tr("emek")}
                    </T>
                    <Countdown until={p.until} />
                  </View>
                  <T type="title">›</T>
                </Pressable>
              ))}
            </>
          )}
          {!stats.active.length && (
            <View style={[s.push, { marginBottom: height > 790 ? 46 : 8 }]}>
              {addChoices}
            </View>
          )}
        </>
      );
      break;
    case "add":
      body = (
        <>
          {header}
          <QuickAdd
            key={draft.url}
            initial={draft}
            reading={reading}
            manual={manual}
            size={size}
            api={shop}
            data={data}
            remember={remember}
            submit={freeze}
          />
        </>
      );
      break;
    case "freeze":
      body = (
        <View style={s.center}>
          <Ice
            size={size}
            mode="freeze"
            photo={draft.photo}
            name={draft.name}
            kind={draft.kind}
          />
          <T type="title" style={{ color: "white" }}>
            {tr("Donduruluyor…")}
          </T>
        </View>
      );
      break;
    case "setup":
      body = (
        <>
          {header}
          <Ice
            size={Math.min(size, 140)}
            photo={draft.photo}
            name={draft.name}
            kind={draft.kind}
          />
          <T type="hint" style={{ maxWidth: 228, alignSelf: "center" }}>
            {draft.name}
          </T>
          <T type="title" style={{ fontSize: 16, fontWeight: "500" }}>
            {time(draft.price / draft.rate)} {en ? "of work" : "çalışma emeği"}
          </T>
          <Field
            label={tr("Kendine not")}
            hideLabel
            multiline
            maxLength={400}
            placeholder={
              en
                ? "Why do you want it? Write it here."
                : "Neden almak istiyorsun? Buraya yaz."
            }
            value={draft.note}
            onChangeText={(note) => update({ note })}
          />
          <View style={{ paddingHorizontal: 20, marginVertical: 8 }}>
            <Durations value={days} select={setDays} />
          </View>
          <B
            primary
            style={{ alignSelf: "center", width: "74%" }}
            onPress={() => record("open")}
          >
            {tr("Kasaya Kilitle")}
          </B>
          <B plain onPress={() => setOptions(!options)}>
            {en ? "Reason and estimate" : "Alma nedeni ve tahmin"}{" "}
            {options ? "⌃" : "⌄"}
          </B>
          {options && (
            <>
              {!draft.until && (
                <Row style={{ flexWrap: "wrap" }}>
                  {(["head", "shoe", "bag", "box"] as const).map((kind, i) => (
                    <B
                      key={kind}
                      style={{ paddingHorizontal: 6, minHeight: 36 }}
                      primary={kind === draft.kind}
                      onPress={() => update({ kind })}
                    >
                      {
                        [
                          tr("Kulaklık"),
                          tr("Ayakkabı"),
                          tr("Çanta"),
                          en ? "Other" : "Diğer",
                        ][i]
                      }
                    </B>
                  ))}
                </Row>
              )}
              {!draft.until && (
                <Choices
                  item={draft}
                  update={update}
                  history={stats.history}
                  choose={setDays}
                />
              )}
              <ReasonPicker
                value={draft.reason}
                onChange={(reason) =>
                  update({
                    reason,
                    ...(reason === "need" ? { intent: "need" as const } : {}),
                  })
                }
              />
              {!draft.until && (
                <Prediction item={draft} history={stats.history} api={api} />
              )}
              <B primary={!days} onPress={() => setDays(0)}>
                {tr("1 dakika · kısa deneme")}
              </B>
            </>
          )}
        </>
      );
      break;
    case "detail":
    case "decision": {
      const done = product.until <= Date.now();
      const extend = () => {
        setDraft(product);
        setDays(prefs.days);
        go("setup");
      };
      body = (
        <>
          {header}
          <TimedIce
            key={done ? "end" : "waiting"}
            item={product}
            size={size * 0.9}
            done={done}
          />
          {!done && (
            <T type="hint">
              {en ? "Swipe sideways to rotate" : "Döndürmek için yana kaydır"}
            </T>
          )}
          {heading(product)}
          {done ? (
            <T type="title">{tr("Süre doldu")}</T>
          ) : (
            <View style={{ alignSelf: "center" }}>
              <Countdown until={product.until} />
            </View>
          )}
          <View style={s.panel}>
            {product.reason && reasons[product.reason] && (
              <T type="hint">
                {tr("Alma nedenin ·")} {tr(reasons[product.reason])}
              </T>
            )}
            <T type="left">{tr("Dondururken kendine notun")}</T>
            <T>{product.note || tr("Not bırakmadın.")}</T>
            {product.url ? (
              <T type="hint" selectable>
                {product.url}
              </T>
            ) : null}
          </View>
          <ShareProduct product={product} notice={setNotice} />
          <Prices
            key={product.id}
            product={product}
            data={data}
            commit={commit}
            api={shop}
            alerts={alerts}
          />
          {done ? (
            <>
              <T style={s.push}>{tr("Hâlâ almak istiyor musun?")}</T>
              <Row>
                <B primary style={s.grow} onPress={() => record("saved")}>
                  {tr("Vazgeçtim")}
                </B>
                <B style={s.grow} onPress={() => go("buy")}>
                  {tr("Alacağım")}
                </B>
              </Row>
              <B plain onPress={extend}>
                {tr("Biraz daha düşüneceğim")}
              </B>
            </>
          ) : (
            <>
              {button(tr("Beklemeyi uzat"), extend)}
              <B plain onPress={() => go("remove")}>
                {tr("Ürünü sil")}
              </B>
            </>
          )}
        </>
      );
      break;
    }
    case "remove":
    case "buy": {
      const buy = screen === "buy";
      body = (
        <>
          {header}
          <Ice
            mode="dry"
            size={size}
            photo={product.photo}
            name={product.name}
            kind={product.kind}
          />
          {heading(product)}
          <T>
            {buy
              ? tr("THAW ödeme almaz. Bu ürün tasarruf toplamına eklenmeyecek.")
              : tr("Ürünü silmek istediğine emin misin?")}
          </T>
          {button(buy ? tr("Aldım olarak işaretle") : tr("Sil"), () =>
            record(buy ? "bought" : "deleted"),
          )}
          <B plain onPress={back}>
            {tr("İptal")}
          </B>
        </>
      );
      break;
    }
    case "result":
      body = (
        <>
          <T type="brand">THAW</T>
          <View style={s.center}>
            <View>
              <Ice kind="lock" mode="float" size={size} />
              {product.status === "saved" && motion && (
                <>
                  <Snow size={size} />
                  <Shatter
                    size={size}
                    color={frost(iconFor(product.name, product.kind))}
                  />
                </>
              )}
            </View>
            <T type="title">
              {product.status === "saved"
                ? time(product.price / product.rate) + tr(" emeğini korudun.")
                : tr("Kararın kaydedildi.")}
            </T>
            <T>
              {product.status === "saved"
                ? money(product.price) + tr(" tasarruf karnene eklendi.")
                : tr("Ürün soğuma odasından çıkarıldı.")}
            </T>
          </View>
          {product.status === "saved" && (
            <>
              <T type="hint">
                {en
                  ? "Add this amount to your dream jar?"
                  : "Bu tutarı hayal kumbarana ayırmak ister misin?"}
              </T>
              <B primary onPress={() => goals(product.id)}>
                {tr("Hedefe bağla")}
              </B>
            </>
          )}
          {button(tr("Soğuma odasına dön"), home)}
          <B plain onPress={profile}>
            {tr("Tasarruf karnem")}
          </B>
        </>
      );
      break;
    case "goals":
      body = (
        <>
          <Header back={back} title={tr("Hedeflerim")} />
          <Goals
            scroll={scroll}
            data={data}
            history={stats.history}
            commit={commit}
            focusId={allocation}
          />
        </>
      );
      break;
    case "insights":
      body = (
        <>
          <Header back={profile} title={tr("İstatistikler")} />
          <Coach
            history={stats.history}
            rows={[...stats.active, ...stats.history]}
          />
          <Monthly rows={[...stats.active, ...stats.history]} />
          <InsightsScreen history={stats.history} api={api} />
        </>
      );
      break;
    case "finance":
      body = (
        <>
          <Header back={profile} title={en ? "Finance" : "Finans"} />
          <FinanceScreen
            history={stats.history}
            settings={prefs}
            save={saveSettings}
          />
        </>
      );
      break;
    case "awards":
      body = (
        <>
          <Header back={profile} title={en ? "Badges" : "Rozetler"} />
          <Awards data={data} />
        </>
      );
      break;
    case "appearance":
      body = (
        <>
          <Header title={en ? "Settings" : "Ayarlar"} back={profile} />
          <Personalize />
          <MobileTools />
          <View style={[s.panel, { padding: 0, gap: 0 }]}>
            <T
              type="left"
              style={{
                paddingHorizontal: 17,
                paddingVertical: 11,
                fontSize: 14,
              }}
            >
              {en ? "Cooling period & alerts" : "Süre ve bildirimler"}
            </T>
            <ProfileRow
              label={tr("Varsayılan Soğuma Süresi")}
              value={prefs.days + (en ? " days" : " Gün")}
              onPress={() => toggleDuration(!durationOpen)}
            />
            {durationOpen && (
              <View style={{ padding: 10 }}>
                <Durations
                  value={prefs.days}
                  select={(v) => {
                    saveSettings({ days: v });
                    toggleDuration(false);
                  }}
                />
              </View>
            )}
            <ProfileRow
              label={en ? "Timer notifications" : "Süre Dolum Bildirimleri"}
              onPress={() =>
                supported
                  ? perform(async () => {
                      if (alerts) notify(false);
                      else if (await permission()) notify(true);
                      else
                        setNotice(
                          tr("Bildirimler için cihaz ayarlarından izin ver."),
                        );
                    }, tr("Bildirim izni alınamadı."))
                  : setNotice(
                      en
                        ? "Available in the mobile app."
                        : "Mobil uygulamada kullanılabilir.",
                    )
              }
            >
              <View
                style={{
                  backgroundColor: alerts ? paint("#a4cffb") : paint("#dceaf7"),
                  width: 34,
                  borderRadius: 12,
                  padding: 2,
                  alignItems: alerts ? "flex-end" : "flex-start",
                }}
              >
                <View
                  style={{
                    width: 16,
                    height: 16,
                    borderRadius: 8,
                    backgroundColor: "white",
                  }}
                />
              </View>
            </ProfileRow>
          </View>
          <Privacy
            data={data}
            account={!!account}
            erase={async (password) => {
              await erase(password);
              setDraft(empty);

              setForm(blank().settings);
              go(account ? "home" : "intro");
            }}
          />
        </>
      );
      break;
    case "profile":
      body = (
        <>
          <Header
            back={home}
            title={tr("Profil")}
            settings={() => go("appearance")}
          />
          <View
            style={{
              alignItems: "center",
              marginTop: height > 790 ? 31 : 6,
              gap: 4,
            }}
          >
            <Avatars
              value={prefs.avatar}
              settings={prefs}
              save={saveSettings}
              unlocked={[0, 1, 4].map((i) => achievements(data)[i].earned)}
              choose={(avatar) => saveSettings({ avatar, portrait: undefined })}
            />
            <T type="title" style={{ fontSize: 18 }}>
              {prefs.nickname ||
                account?.displayName ||
                account?.email?.split("@")[0] ||
                tr("Profilim")}
            </T>
            <T type="hint">
              {en ? "Cool saver" : "Soğukkanlı Tasarrufçu"} ·{" "}
              {time(stats.hours)} {en ? "saved" : "kurtarıldı"}
            </T>
          </View>
          <Row style={[s.panel, { paddingHorizontal: 17 }]}>
            <View style={s.grow}>
              <T type="hint" style={{ textAlign: "left" }}>
                {tr("Mevcut saatlik değerin")}
              </T>
              <T type="left">
                {money(rate(prefs))} / {en ? "hr" : "saat"}
              </T>
              <T type="hint" style={{ textAlign: "left", fontSize: 11 }}>
                {money(prefs.income)} {tr("gelir ·")} {prefs.work}{" "}
                {tr("saat/hafta")}
              </T>
            </View>
            <B
              primary
              style={{
                minHeight: 34,
                paddingVertical: 5,
                paddingHorizontal: 11,
                borderRadius: 8,
              }}
              onPress={() => {
                setForm(prefs);
                go("edit");
              }}
            >
              {tr("Düzenle")}
            </B>
          </Row>
          <View style={[s.panel, { padding: 0, gap: 0 }]}>
            <ProfileRow
              first
              label={tr("Hedeflerim")}
              onPress={() => goals()}
            />
            <ProfileRow
              label={
                en
                  ? "Impulse analysis & statistics"
                  : "Dürtü Analizi & İstatistikler"
              }
              onPress={() => go("insights")}
            />
            <ProfileRow
              label={en ? "Financial analysis & PDF" : "Finansal analiz ve PDF"}
              onPress={() => go("finance")}
            />
            <ProfileRow
              label={en ? "My badges" : "Rozetlerim"}
              value={achievements(data).filter((b) => b.earned).length + " / 5"}
              onPress={() => go("awards")}
            />
          </View>
          {account && <AccountActions key={account.uid} account={account} />}
          {!!stats.history.length && (
            <B plain onPress={() => showHistory(!historyOpen)}>
              {en ? "Past decisions" : "Geçmiş kararlar"} ·{" "}
              {stats.history.length} {historyOpen ? "⌃" : "⌄"}
            </B>
          )}
          {historyOpen &&
            stats.history.map((p) => (
              <Row key={p.id} style={s.panel}>
                <T style={s.grow} type="left">
                  {p.name}
                </T>
                <T type="hint">
                  {p.status === "saved" ? tr("Vazgeçtim") : tr("Aldım")} ·{" "}
                  {money(p.price)}
                </T>
              </Row>
            ))}
          <T type="hint">
            {account
              ? emulator
                ? tr("Yerel Firebase test hesabı")
                : tr("Firebase hesabı")
              : tr("Kayıtların bu cihazda tutuluyor.")}
          </T>
          {configured ? (
            <B
              onPress={() =>
                account
                  ? perform(logout, tr("Çıkış yapılamadı."))
                  : go("account")
              }
            >
              {account ? tr("Çıkış yap") : tr("Hesaba bağlan")}
            </B>
          ) : null}
        </>
      );
      break;
    case "account":
      body = (
        <>
          <Header back={profile} title={tr("Hesap")} />
          <T type="title">{create ? tr("Hesap oluştur") : tr("Giriş yap")}</T>
          <T>
            {emulator
              ? tr("Yerel test ortamı. Gerçek parolanı kullanma.")
              : tr("Hesap ve cihaz kayıtları ayrı tutulur.")}
          </T>
          <Field
            label={tr("E-posta")}
            keyboardType="email-address"
            autoCapitalize="none"
            value={email}
            onChangeText={setEmail}
          />
          <Field
            label={tr("Parola")}
            secureTextEntry
            value={password}
            onChangeText={setPassword}
          />
          <B
            primary
            disabled={busy}
            onPress={() =>
              perform(
                () => login(email, password, create),
                tr(
                  "E-posta, parola veya bağlantıyı kontrol et. En az 6 karakter kullan.",
                ),
              )
            }
          >
            {create ? tr("Kaydol") : tr("Giriş yap")}
          </B>
          {!create && <AccountActions email={email} />}
          <B plain onPress={() => setCreate(!create)}>
            {create ? tr("Hesabım var") : tr("Yeni hesap oluştur")}
          </B>
        </>
      );
      break;
  }
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={[
        s.root,
        screen === "freeze" && { backgroundColor: paint("#87b3dc") },
      ]}
    >
      {!!offline && (
        <T type="hint" accessibilityLiveRegion="polite">
          {offline}
        </T>
      )}
      {notice ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLiveRegion="polite"
          accessibilityHint={en ? "Dismiss" : "Bildirimi kapat"}
          onPress={() => setNotice("")}
          style={{ backgroundColor: paint("#294969"), padding: 11 }}
        >
          <T style={{ color: "white" }}>{notice}</T>
        </Pressable>
      ) : null}
      <Animated.View style={{ flex: 1, opacity: fade }}>
        <ScrollView
          ref={scroll}
          key={screen}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={s.screen}
        >
          {body}
        </ScrollView>
      </Animated.View>
    </KeyboardAvoidingView>
  );
}
