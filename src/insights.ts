import type {
  HistoryRow,
  RangeDays,
  Decision,
  Query,
  Report,
  Period,
  Category,
  Outcome,
  Reason,
} from "./models";
import { reasons } from "./features";
// Calendar days, independent of the length of a local day at DST changes.
const stamp = (d: Date) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
const iso = (n: number) => new Date(n).toISOString().slice(0, 10);
const day = 86400000;
const empty = () => ({
  saved: 0,
  bought: 0,
  saved_kurus: 0,
  spent_kurus: 0,
  minutes: 0,
});
const categories = {
  head: "Kulaklık",
  shoe: "Ayakkabı",
  bag: "Çanta",
  box: "Diğer",
};
function queryFor(history: HistoryRow[], days: RangeDays, now = new Date()) {
  const end = stamp(now),
    decisions: Decision[] = [];
  for (const p of history) {
    if (p.status !== "saved" && p.status !== "bought") continue;
    const at = stamp(new Date(p.decidedAt ?? p.updated));
    if (!Number.isFinite(at) || at > end || at <= end - 2 * days * day)
      continue;
    decisions.push({
      day: iso(at),
      status: p.status,
      ...(p.reason && Object.prototype.hasOwnProperty.call(reasons, p.reason)
        ? { reason: p.reason }
        : {}),
      category: Object.prototype.hasOwnProperty.call(categories, p.kind)
        ? p.kind
        : "box",
      kurus: Math.round(p.price * 100),
      minutes:
        p.status === "saved"
          ? Math.max(1, Math.round((60 * p.price) / p.rate))
          : 0,
    });
  }
  return { end: iso(end), days, decisions };
}
function summarize({ end, days, decisions }: Query) {
  const width = { 7: 1, 30: 5, 90: 15 }[days],
    first = Date.parse(end) - (days - 1) * day;
  const buckets = Array.from({ length: days / width }, (_, i) => ({
    ...empty(),
    start: iso(first + i * width * day),
    end: iso(first + ((i + 1) * width - 1) * day),
  }));
  const out: Report = {
    current: empty(),
    previous: empty(),
    categories: {},
    reasons: {},
    buckets,
  };
  function add(t: Period, p: Decision) {
    t[p.status]++;
    if (p.status === "saved") {
      t.saved_kurus += p.kurus;
      t.minutes += p.minutes;
    } else t.spent_kurus += p.kurus;
  }
  for (const p of decisions) {
    const offset = (Date.parse(p.day) - first) / day;
    if (offset < -days || offset >= days) continue;
    if (offset < 0) {
      add(out.previous, p);
      continue;
    }
    add(out.current, p);
    if (p.reason) {
      const row = (out.reasons[p.reason] ??= { saved: 0, bought: 0 });
      row[p.status]++;
    }
    add(buckets[Math.floor(offset / width)], p);
    if (p.status === "saved")
      out.categories[p.category] = (out.categories[p.category] || 0) + p.kurus;
  }
  return out;
}
function example(now = new Date()) {
  const rows: [number, number, Category, Outcome?][] = [
    [0, 650, "box"],
    [1, 1650, "shoe"],
    [2, 480, "bag", "bought"],
    [3, 890, "head"],
    [5, 350, "box"],
    [6, 480, "bag"],
    [9, 1100, "bag"],
    [13, 600, "shoe", "bought"],
    [17, 740, "head"],
    [24, 990, "shoe"],
    [29, 520, "box"],
    [37, 1220, "head"],
    [54, 830, "bag"],
    [72, 650, "box", "bought"],
    [98, 3800, "head"],
  ];
  return rows.map<HistoryRow>(([age, price, kind, status = "saved"]) => ({
    updated: new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() - age,
      12,
    ).getTime(),
    price,
    kind,
    status,
    rate: 350,
    reason: (
      [
        "sale",
        "like",
        "need",
        "sale",
        "reward",
        "like",
        "sale",
        "bored",
      ] as Reason[]
    )[age % 8],
  }));
}
export { queryFor, summarize, categories, example };
