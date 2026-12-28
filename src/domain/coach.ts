import type { Product, Records, Category } from "../models";
import { splitPaste } from "./quick";
export const day = 86400000;
const clean = (v: string) =>
  v
    .toLocaleLowerCase("tr")
    .replace(/[^\p{L}\d]+/gu, " ")
    .trim();
function identity(url: string) {
  const target = splitPaste(url)?.target;
  if (!target) return "";
  const u = new URL(target),
    host = u.hostname.replace(/^(www|m)\./, "");
  const code =
    host === "trendyol.com"
      ? u.pathname.match(/-p-(\d+)/)?.[1]
      : host === "hepsiburada.com"
        ? u.pathname.match(/-p-([\da-z]+)/i)?.[1]
        : host === "amazon.com.tr"
          ? u.pathname.match(/\/dp\/([a-z0-9]+)/i)?.[1]
          : null;
  return host + "/" + (code || u.pathname.replace(/\/$/, ""));
}
export function matching(
  data: Records,
  id: string,
  url: string,
  name: string,
  barcode?: string,
) {
  const key = identity(url),
    title = clean(name);
  return Object.values(data.products)
    .filter((p): p is Product => p.status !== "deleted" && p.id !== id)
    .sort((a, b) => b.updated - a.updated)
    .find((p) => {
      if (barcode && p.barcode) return barcode === p.barcode;
      if (key && identity(p.url) === key) return true;
      return (
        title.length >= 3 &&
        !["ürün", "product"].includes(title) &&
        clean(p.name) === title
      );
    });
}
function period(p: Product) {
  return Math.round((p.until - (p.frozenAt ?? p.until)) / day);
}
const resolved = (p: Product) => p.status === "saved" || p.status === "bought";
function rank<T extends string | number>(
  rows: Product[],
  key: (p: Product) => T,
  score: (p: Product) => number,
  min = 1,
  average = false,
) {
  const bins = new Map<
    T,
    { key: T; n: number; total: number; score: number }
  >();
  for (const p of rows) {
    const k = key(p),
      b = bins.get(k) ?? { key: k, n: 0, total: 0, score: 0 };
    b.n++;
    b.total += score(p);
    b.score = b.total / (average ? b.n : 1);
    bins.set(k, b);
  }
  return [...bins.values()]
    .filter((b) => b.n >= min && b.total > 0)
    .sort((a, b) => b.score - a.score || b.n - a.n)[0];
}
const saved = (p: Product) => Number(p.status === "saved");
export function suggest(
  rows: Product[],
  kind: Category,
  price: number,
  reason?: Product["reason"],
) {
  // Nearest neighbours on category, relative price and stated motivation.
  const near = rows
    .filter(
      (p) => resolved(p) && p.price > 0 && [7, 14, 30].includes(period(p)),
    )
    .map((p) => ({
      p,
      d:
        Math.abs(Math.log2(p.price / price)) +
        Number(kind !== p.kind) * 2 +
        Number(!!reason && reason !== p.reason),
    }))
    .filter((x) => x.d <= 3)
    .sort((a, b) => a.d - b.d)
    .slice(0, 15);
  if (near.length < 5) return;
  return rank(
    near.map((x) => x.p),
    period,
    saved,
    3,
    true,
  );
}
export function weekly(rows: Product[], now = Date.now()) {
  const recent = rows.filter(
    (p) =>
      resolved(p) &&
      (p.decidedAt ?? p.updated) > now - 7 * day &&
      (p.decidedAt ?? p.updated) <= now,
  );
  const last = rows.filter(
    (p) => p.frozenAt && p.frozenAt > now - 7 * day && p.frozenAt <= now,
  );
  return {
    n: recent.length,
    skips: recent.filter(saved).length,
    hour: rank(
      last,
      (p) => Math.floor(new Date(p.frozenAt!).getHours() / 3) * 3,
      () => 1,
      2,
    ),
    kind: rank(recent, (p) => p.kind, saved, 2, true),
    mood: rank(
      recent.filter((p) => p.mood && p.status === "bought"),
      (p) => p.mood!,
      (p) => p.price,
    ),
    wait: rank(
      recent.filter((p) => period(p) >= 1),
      period,
      saved,
      2,
      true,
    ),
  };
}
export function monthCard(rows: Product[], date: Date) {
  const inside = (n: number) =>
    new Date(n).getMonth() === date.getMonth() &&
    new Date(n).getFullYear() === date.getFullYear();
  const saved = rows.filter(
    (p) => p.status === "saved" && inside(p.decidedAt ?? p.updated),
  );
  return {
    frozen: rows.filter((p) => p.frozenAt && inside(p.frozenAt)).length,
    count: saved.length,
    amount: saved.reduce((v, p) => v + Math.round(p.price * 100), 0) / 100,
    hours: saved.reduce((v, p) => v + (p.rate > 0 ? p.price / p.rate : 0), 0),
  };
}
