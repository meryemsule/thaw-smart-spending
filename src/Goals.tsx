import { Jar } from "./presentation/Jar";
import { usePrefs } from "./preferences";
import { fund, deposits } from "./features";
import { tr, paint, percentage } from "./preferences";
import type { Records, Product, Goal, Commit } from "./models";
import React, { useState } from "react";
import { View, Pressable } from "react-native";
import { Button as B, Field, Row, T, useStyles } from "./ui";

import { money } from "./domain";
import { goalTotals, cents, putGoal, assign } from "./features";
const tl = (n: number) => money(n / 100);
export default function Goals({
  data,
  history,
  commit,
  focusId,
  scroll,
}: {
  data: Records;
  history: Product[];
  commit: Commit;
  focusId: string | null;
  scroll: React.RefObject<import("react-native").ScrollView | null>;
}) {
  const en = usePrefs((p) => p.language === "en");
  const s = useStyles();
  const [offer, prompt] = useState<string | null>(null);
  const pledged = savedId(offer);
  function savedId(id: string | null) {
    return history.find((p) => p.id === id && p.status === "saved");
  }
  const goals = Object.values(data.goals || {})
    .filter((g) => !g.deleted)
    .sort((a, b) => b.updated - a.updated);
  const [form, set] = useState<{
      id?: string;
      name: string;
      target: string;
      actual: string;
    } | null>(null),
    [error, fail] = useState(""),
    [remove, confirm] = useState(false),
    [selected, select] = useState(focusId);
  React.useEffect(() => {
    scroll.current?.scrollTo({ y: 0, animated: false });
  }, [!!form, selected]);
  const saved = history.filter((p) => p.status === "saved"),
    chosen = saved.find((p) => p.id === selected);
  function edit(g?: Goal | null) {
    fail("");
    confirm(false);
    set(
      g
        ? {
            id: g.id,
            name: g.name,
            target: String(g.target / 100),
            actual: String(g.actual / 100),
          }
        : { name: "", target: "", actual: "" },
    );
  }
  function save(deleted = false) {
    if (!form) return;
    const id =
      form.id ||
      "goal-" + Date.now() + "-" + Math.random().toString(36).slice(2, 9);
    const next = putGoal(data, {
      id,
      name: form.name,
      actual: cents(form.actual || "0"),
      target: cents(form.target),
      deleted,
    });
    if (next === data)
      return fail(
        tr(
          "Hedef adı ve pozitif bir hedef tutarı gir. Tutarları 1250,50 biçiminde yaz.",
        ),
      );
    commit(next, id);
    set(null);
    confirm(false);
  }
  function link(id: string | null) {
    if (!chosen) return;
    const next = assign(data, chosen.id, id);
    if (next !== data) commit(next, chosen.id);
    prompt(id ? chosen.id : null);
    select(null);
  }
  if (form)
    return (
      <>
        <T type="title">{form.id ? tr("Hedefi güncelle") : tr("Yeni hedef")}</T>
        <Field
          label={tr("Hedef adı")}
          maxLength={45}
          placeholder={tr("Örn. Yaz tatili")}
          value={form.name}
          onChangeText={(name) => set({ ...form, name })}
        />
        <Field
          label={tr("Hedef tutarı (₺)")}
          keyboardType="decimal-pad"
          placeholder="25000"
          value={form.target}
          onChangeText={(target) => set({ ...form, target })}
        />
        <Field
          label={
            form.id && history.some((p) => p.goalId === form.id && p.funded)
              ? en
                ? "Other savings (₺)"
                : "Kumbara dışındaki birikimim (₺)"
              : tr("Toplam birikimim (₺)")
          }
          keyboardType="decimal-pad"
          placeholder="0"
          value={form.actual}
          onChangeText={(actual) => set({ ...form, actual })}
        />
        <T type="hint">
          {en
            ? "Exclude amounts already logged in the jar. No money is transferred."
            : "Kumbaraya kaydettiğin tutarları tekrar ekleme. THAW para transferi yapmaz."}
        </T>
        {!!error && <T accessibilityRole="alert">{error}</T>}
        {remove ? (
          <View style={s.panel}>
            <T>
              {tr(
                "Bu hedefi silmek istediğine emin misin? Karar geçmişin korunur.",
              )}
            </T>
            <Row>
              <B style={s.grow} onPress={() => confirm(false)}>
                {tr("İptal")}
              </B>
              <B style={s.grow} onPress={() => save(true)}>
                {tr("Evet, sil")}
              </B>
            </Row>
          </View>
        ) : (
          <>
            <B primary onPress={() => save()}>
              {tr("Kaydet")}
            </B>
            <B plain onPress={() => set(null)}>
              {tr("Vazgeç")}
            </B>
            {!!form.id && (
              <B plain onPress={() => confirm(true)}>
                {tr("Hedefi sil")}
              </B>
            )}
          </>
        )}
      </>
    );
  return (
    <>
      <T type="title">{en ? "Dream jar" : "Hayal kumbarası"}</T>
      {chosen && (
        <View style={[s.panel, { backgroundColor: paint("#e0f1ff") }]}>
          <T type="left">
            {chosen.name} · {money(chosen.price)}
          </T>
          <T>{tr("Bu tutarı hangi hedefe bağlamak istersin?")}</T>
          {chosen.funded && (
            <T type="hint">
              {en
                ? "Changing the goal removes the previous deposit."
                : "Hedefi değiştirirsen bu tutar eski kumbaradan çıkar."}
            </T>
          )}
          {goals.map((g) => (
            <B
              key={g.id}
              primary={chosen.goalId === g.id}
              onPress={() => link(g.id)}
            >
              {g.name}
            </B>
          ))}
          {chosen.goalId && (
            <B onPress={() => link(null)}>{tr("Bağlantıyı kaldır")}</B>
          )}
          <B plain onPress={() => select(null)}>
            {tr("Şimdi değil")}
          </B>
        </View>
      )}
      {!goals.length && (
        <View style={s.center}>
          <Jar percent={0} />
          <T type="title">{tr("Ne için biriktiriyorsun?")}</T>
          <T>{tr("Bir hedef belirle ve birikimini takip et.")}</T>
        </View>
      )}
      {!chosen &&
        goals
          .sort(
            (a, b) =>
              Number(b.id === pledged?.goalId) -
              Number(a.id === pledged?.goalId),
          )
          .map((g) => {
            const { potential, remaining, percent } = goalTotals(g, history);
            return (
              <View key={g.id} style={s.panel}>
                <Row>
                  <T type="left" style={s.grow}>
                    {g.name}
                  </T>
                  <T type="title">{percentage(percent)}</T>
                </Row>
                <Jar percent={percent} />
                <View
                  accessibilityRole="progressbar"
                  accessibilityLabel={g.name}
                  accessibilityValue={{ min: 0, max: 100, now: percent }}
                  style={{
                    height: 13,
                    borderRadius: 12,
                    backgroundColor: paint("#dfebf7"),
                  }}
                >
                  <View
                    style={{
                      backgroundColor: paint("#83bdf5"),
                      height: 13,
                      borderRadius: 12,
                      width: `${percent}%`,
                    }}
                  />
                </View>
                <Row>
                  <T type="hint" style={{ flex: 1, textAlign: "left" }}>
                    {tr("Birikim")} {tl(g.actual + deposits(g, history))}
                  </T>
                  <T type="hint" style={{ flex: 1, textAlign: "right" }}>
                    {tr("Hedef")} {tl(g.target)}
                  </T>
                </Row>
                <T type="button">
                  {remaining
                    ? tl(remaining) + tr(" kaldı")
                    : tr("Hedefine ulaştın!")}
                </T>
                <T type="hint">
                  {tr("Potansiyel tasarruf ·")} {tl(potential)}
                </T>
                {pledged && pledged.goalId === g.id && (
                  <View style={{ gap: 6 }}>
                    <T>
                      {pledged.name} · {money(pledged.price)}
                    </T>
                    <T type="hint">
                      {en
                        ? "Log only money you set aside. No bank transfer."
                        : "Yalnızca gerçekten ayırdıysan kaydet. Para transferi yapılmaz."}
                    </T>
                    <B
                      primary
                      onPress={() => {
                        const next = fund(data, pledged.id, !pledged.funded);
                        if (next !== data) commit(next, pledged.id);
                        prompt(null);
                      }}
                    >
                      {pledged.funded
                        ? en
                          ? "Undo deposit"
                          : "Kumbara kaydını geri al"
                        : en
                          ? "I set this aside"
                          : "Bu tutarı ayırdım"}
                    </B>
                    <B
                      plain
                      onPress={() => {
                        select(pledged.id);
                        prompt(null);
                      }}
                    >
                      {en ? "Change goal" : "Hedefi değiştir"}
                    </B>
                    <B plain onPress={() => prompt(null)}>
                      {tr("Şimdi değil")}
                    </B>
                  </View>
                )}
                <B onPress={() => edit(g)}>{tr("Birikimi düzenle")}</B>
              </View>
            );
          })}
      <B primary onPress={() => edit(null)}>
        {tr("Hedef oluştur")}
      </B>
      <T type="hint">
        {tr(
          "Vazgeçtiğin ürünler potansiyel tasarruf olarak görünür. Yalnızca girdiğin birikim hedefi ilerletir.",
        )}
      </T>
      {!chosen && saved.length > 0 && (
        <>
          <T type="left">{tr("Vazgeçtiğin ürünler")}</T>
          <T type="hint">
            {tr("Bir ürünü tek bir hedefle ilişkilendirebilirsin.")}
          </T>
          {saved.map((p) => {
            const goal = goals.find((g) => g.id === p.goalId);
            return (
              <Pressable
                key={p.id}
                accessibilityRole="button"
                onPress={() => {
                  if (goal) {
                    prompt(p.id);
                    scroll.current?.scrollTo({ y: 0, animated: true });
                  } else select(p.id);
                }}
                style={[s.panel, s.row]}
              >
                <View style={s.grow}>
                  <T type="left">{p.name}</T>
                  <T type="hint" style={{ textAlign: "left" }}>
                    {money(p.price)} · {goal?.name || tr("Hedef seç")}
                    {goal && p.funded
                      ? en
                        ? " · Deposited"
                        : " · Kumbarada"
                      : ""}
                  </T>
                </View>
                <T type="title">›</T>
              </Pressable>
            );
          })}
        </>
      )}
    </>
  );
}
