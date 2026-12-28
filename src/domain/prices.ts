import type { Product } from "../models";
export type Quote = { source: string; price: number; at: number };
export type Tracking = {
  links: string[];
  history: Quote[];
  enabled: boolean;
  checked: number;
};
export function priceCandidates(text: string) {
  const out = new Set<number>();
  for (const line of text.split(/\r?\n/)) {
    const regex =
      /(?:₺\s*)?\b(?:\d{1,3}(?:\.\d{3})+|\d{1,9})(?:[.,]\d{2})?\b(?:\s*(?:tl|try|₺))?/gi;
    for (const match of line.matchAll(regex)) {
      if (!/₺|tl|try|[.,]\d{2}$/i.test(match[0])) continue;
      const raw = match[0]
        .replace(/[^\d.,]/g, "")
        .replace(/\.(?=\d{3}(?:[.,]|$))/g, "")
        .replace(",", ".");
      const n = Number(raw);
      if (n > 0 && n < 1e10) out.add(n);
    }
  }
  return [...out].slice(0, 10);
}
export function scanValue(raw: string) {
  const v = raw.trim();
  if (/^\d{8,14}$/.test(v) && [8, 12, 13, 14].includes(v.length))
    return { barcode: v };
  if (/^https:\/\/[^\s]+$/i.test(v) && v.length <= 2048) {
    try {
      const url = new URL(v);
      if (!url.username && !url.password && url.hostname) return { url: v };
    } catch {}
  }
  return null;
}
export function storeUrl(v: string) {
  try {
    const u = new URL(v.trim());
    if (
      u.protocol !== "https:" ||
      u.username ||
      u.password ||
      u.port ||
      ![
        "www.apple.com",
        "www.hepsiburada.com",
        "www.amazon.com.tr",
        "www.trendyol.com",
      ].includes(u.hostname) ||
      u.pathname === "/" ||
      v.length > 2048
    )
      return "";
    return u.origin + u.pathname;
  } catch {
    return "";
  }
}
export const host = (url: string) =>
  new URL(url).hostname.replace(/^www\./, "");
export function tracking(p: Product): Tracking {
  if (p.tracking) return p.tracking;
  const url = storeUrl(p.url);
  return {
    enabled: false,
    checked: 0,
    links: url ? [url] : [],
    history: [
      {
        at: p.observedAt ?? p.frozenAt ?? p.updated,
        source: url ? host(url) : "THAW",
        price: p.price,
      },
    ],
  };
}
export function latest(history: Quote[]) {
  const rows = new Map<string, Quote>();
  for (const q of history) rows.set(q.source, q);
  return [...rows.values()].sort((a, b) => a.price - b.price);
}
export function recordPrices(track: Tracking, quotes: Quote[]) {
  const previous = latest(track.history);
  const drops = quotes.filter((q) => {
    const prior = previous.find((v) => v.source === q.source);
    return prior && Math.round(q.price * 100) < Math.round(prior.price * 100);
  });
  return {
    drops,
    next: { ...track, history: [...track.history, ...quotes].slice(-60) },
  };
}
