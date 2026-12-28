import type { Product, Goal, RemovedGoal, Records } from "./models";
const reasons = {
  mood: "Moralimi düzeltmek",
  like: "Çok beğendim",
  sale: "İndirimi kaçırmamak",
  bored: "Sıkıldım",
  reward: "Kendimi ödüllendirmek",
  need: "İhtiyacım var",
};
function iceState(p: Product, now = Date.now()) {
  const start = p.frozenAt ?? p.updated;
  const duration = Math.max(1, p.until - start);
  const progress = Math.max(0, Math.min(1, 1 - (p.until - now) / duration));
  const cracked = p.until - now <= Math.min(86400000, duration * 0.25);
  return {
    progress,
    cracked,
    stage:
      progress >= 1
        ? "Çözüldü"
        : cracked
          ? "Çatlıyor"
          : progress >= 0.45
            ? "Eriyor"
            : "Donmuş",
  };
}
function cents(text: string) {
  const value = String(text).trim().replace(",", ".");
  if (!/^\d{1,10}(\.\d{1,2})?$/.test(value)) return null;
  const [l, r = ""] = value.split(".");
  return Number(l) * 100 + Number(r.padEnd(2, "0"));
}
export function deposits(goal: Goal, history: Product[]) {
  return history.reduce(
    (n, p) =>
      p.status === "saved" && p.goalId === goal.id && p.funded
        ? n + Math.round(p.price * 100)
        : n,
    0,
  );
}
export function fund(
  data: Records,
  id: string,
  confirmed: boolean,
  now = Date.now(),
) {
  const p = data.products[id];
  if (
    p?.status !== "saved" ||
    !p.goalId ||
    !data.goals[p.goalId] ||
    data.goals[p.goalId].deleted ||
    !!p.funded === confirmed
  )
    return data;
  return {
    ...data,
    products: {
      ...data.products,
      [id]: {
        ...p,
        funded: confirmed,
        decidedAt: p.decidedAt ?? p.updated,
        updated: Math.max(now, p.updated + 1),
      },
    },
  };
}
function goalTotals(goal: Goal, history: Product[]) {
  const total = goal.actual + deposits(goal, history);
  const potential = history
    .filter((p) => p.status === "saved" && !p.funded && p.goalId === goal.id)
    .reduce((n, p) => n + Math.round(p.price * 100), 0);
  return {
    potential,
    remaining: Math.max(0, goal.target - total),
    percent: Math.min(100, Math.floor((total * 100) / goal.target)),
  };
}
function putGoal(
  data: Records,
  goal: {
    id: string;
    name: string;
    target: number | null;
    actual: number | null;
    deleted: boolean;
  },
  now = Date.now(),
) {
  if (!goal.id.startsWith("goal-") || data.goals?.[goal.id]?.deleted)
    return data;
  const updated = Math.max(now, (data.goals?.[goal.id]?.updated || 0) + 1);
  let next: Goal | RemovedGoal;
  if (goal.deleted) next = { id: goal.id, deleted: true, updated };
  else {
    const { id, target, actual } = goal,
      name = goal.name.trim();
    if (
      !name ||
      target === null ||
      actual === null ||
      !Number.isSafeInteger(target) ||
      target <= 0 ||
      !Number.isSafeInteger(actual) ||
      actual < 0
    )
      return data;
    next = { id, name, target, actual, updated };
  }
  return { ...data, goals: { ...data.goals, [goal.id]: next } };
}
function assign(
  data: Records,
  id: string,
  goalId: string | null,
  now = Date.now(),
) {
  const p = data.products[id];
  if (
    p?.status !== "saved" ||
    (goalId && (!data.goals?.[goalId] || data.goals[goalId].deleted))
  )
    return data;
  const next = {
    ...p,
    goalId,
    funded: p.goalId === goalId ? !!p.funded : false,
    decidedAt: p.decidedAt ?? p.updated,
    updated: Math.max(now, p.updated + 1),
  };
  return { ...data, products: { ...data.products, [id]: next } };
}
export { reasons, iceState, cents, goalTotals, putGoal, assign };
