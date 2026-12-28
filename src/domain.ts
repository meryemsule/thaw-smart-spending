import { tr, locale } from "./preferences";
import type {
  Records,
  Settings,
  Product,
  Status,
  RemovedProduct,
} from "./models";
const blank = (): Records => ({
  settings: {
    income: 56000,
    work: 40,
    expense: 70,
    saving: 10,
    days: 7,
    updated: 0,
  },
  products: {},
  goals: {},
});
const rate = (s: Settings) => s.income / (s.work * 4);
const money = (n: number) =>
  "₺" + n.toLocaleString(locale(), { maximumFractionDigits: 2 });
const time = (h: number) =>
  h > 0 && h < 1
    ? Math.max(1, Math.round(h * 60)) + tr(" dk")
    : Math.round(h) + tr(" saat");
const remaining = (ms: number) => {
  if (ms <= 0) return tr("Karar zamanı");
  const n = Math.ceil(ms / 1000);
  return n < 60
    ? n + tr(" sn kaldı")
    : n < 3600
      ? Math.ceil(n / 60) + tr(" dk kaldı")
      : (n >= 86400 ? Math.floor(n / 86400) + tr("g ") : "") +
        Math.floor((n % 86400) / 3600) +
        tr("sa ") +
        Math.floor((n % 3600) / 60) +
        tr("dk kaldı");
};
function report(data: Records) {
  const records = Object.values(data.products)
    .filter((p) => p.status !== "deleted")
    .sort((a, b) => (b.decidedAt ?? b.updated) - (a.decidedAt ?? a.updated));
  const saved = records.filter((p) => p.status === "saved");
  return {
    active: records.filter((p) => p.status === "open"),
    history: records.filter((p) => p.status !== "open"),
    budget: saved.reduce((s, p) => s + Math.round(p.price * 100), 0) / 100,
    hours: saved.reduce((s, p) => s + p.price / p.rate, 0),
  };
}
function merge(local: Records, remote: Records) {
  const out = {
    ...((local.observations ?? remote.observations)
      ? { observations: local.observations ?? remote.observations }
      : {}),
    goals: { ...local.goals },
    settings: local.settings,
    products: { ...local.products },
  };
  if (remote.settings.updated > local.settings.updated)
    out.settings = remote.settings;
  for (const p of Object.values(remote.products))
    if (!out.products[p.id] || p.updated > out.products[p.id].updated)
      out.products[p.id] = p;
  for (const g of Object.values(remote.goals || {}))
    if (!out.goals[g.id] || g.updated > out.goals[g.id].updated)
      out.goals[g.id] = g;
  return out;
}
function change(
  data: Records,
  p: Product,
  status: Status,
  days = 0,
  now = Date.now(),
) {
  const prev = data.products[p.id];
  if (prev && prev.status !== "open") return data;
  if (!["open", "saved", "bought", "deleted"].includes(status)) return data;
  if (status !== "open" && !prev) return data;
  if (status === "open" && ![0, 7, 14, 30].includes(days)) return data;
  if (prev) {
    if (["saved", "bought"].includes(status) && prev.until > now) return data;
    p =
      status === "open"
        ? { ...prev, note: p.note, reason: p.reason ?? null }
        : prev;
  }
  const record: Product | RemovedProduct =
    status === "deleted"
      ? { status, id: p.id, updated: now }
      : {
          ...p,
          status,
          updated: now,
          ...(status === "open" ? { frozenAt: now } : { decidedAt: now }),
          until:
            status === "open"
              ? Math.max(now, p.until || 0) + (days ? days * 86400000 : 60000)
              : p.until,
        };
  return { ...data, products: { ...data.products, [p.id]: record } };
}
export { blank, rate, money, time, remaining, report, merge, change };
