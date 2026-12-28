import type { Category, HistoryRow, Records, Settings } from "./models";
import { deposits } from "./features";
import { report } from "./domain";
export const kinds: Category[] = ["head", "shoe", "bag", "box"];
export const monthNames = (en: boolean) =>
  en
    ? [
        "Jan",
        "Feb",
        "Mar",
        "Apr",
        "May",
        "Jun",
        "Jul",
        "Aug",
        "Sep",
        "Oct",
        "Nov",
        "Dec",
      ]
    : [
        "Oca",
        "Şub",
        "Mar",
        "Nis",
        "May",
        "Haz",
        "Tem",
        "Ağu",
        "Eyl",
        "Eki",
        "Kas",
        "Ara",
      ];
export type Limits = Partial<Record<Category, number>>;
export function achievements(data: Records) {
  const { history, active, hours } = report(data);
  const saved = history.filter((p) => p.status === "saved");
  const goals = Object.values(data.goals ?? {}).filter(
    (g) =>
      !g.deleted && g.actual + deposits(g, history) >= g.target && g.target > 0,
  );
  return [
    { value: active.length + history.length, target: 1 },
    { value: saved.length, target: 5 },
    {
      value: saved.reduce((sum, p) => sum + Math.round(p.price * 100), 0) / 100,
      target: 10000,
    },
    { value: hours, target: 100 },
    { value: goals.length, target: 1 },
  ].map((b) => ({
    ...b,
    progress: Math.min(1, b.value / b.target),
    earned: b.value >= b.target,
  }));
}
const totals = () => ({
  saved: 0,
  spent: 0,
  skips: 0,
  purchases: 0,
  minutes: 0,
});
export function finances(
  rows: HistoryRow[],
  year: number,
  month: number | null,
  now = Date.now(),
) {
  const count = month === null ? 12 : new Date(year, month + 1, 0).getDate();
  const buckets = Array.from({ length: count }, totals);
  const categories = {
    head: totals(),
    shoe: totals(),
    box: totals(),
    bag: totals(),
  };
  const sum = totals();
  for (const row of rows) {
    const stamp = row.decidedAt ?? row.updated;
    const d = new Date(stamp);
    if (
      stamp > now ||
      d.getFullYear() !== year ||
      (month !== null && d.getMonth() !== month) ||
      row.status === "open"
    )
      continue;
    const bucket = buckets[month === null ? d.getMonth() : d.getDate() - 1];
    for (const total of [sum, bucket, categories[row.kind] ?? categories.box]) {
      if (row.status === "saved") {
        total.saved += Math.round(row.price * 100);
        total.skips++;
        total.minutes += Math.max(1, Math.round((row.price * 60) / row.rate));
      } else if (row.status === "bought") {
        total.spent += Math.round(row.price * 100);
        total.purchases++;
      }
    }
  }
  return { year, month, buckets, sum, categories };
}
export type FinancialReport = ReturnType<typeof finances>;
export function simulate(settings: Settings, change: number, spent: number) {
  const income = Math.round(settings.income * (100 + change));
  const expenses = Math.round(settings.income * settings.expense);
  const saving = Math.round((income * settings.saving) / 100);
  return {
    income,
    expenses,
    saving,
    remaining: income - expenses - saving - spent,
  };
}
