import type { Records, Observation } from "../models";
import { splitPaste } from "./quick";
import { host } from "./prices";
import catalog from "./catalog.json";

// Known public observations are never returned as a fresh API response.
export function lastSeen(data: Records, target: string) {
  if (!target) return undefined;
  const candidates: Observation[] = [...catalog, ...(data.observations ?? [])];
  for (const p of Object.values(data.products)) {
    if (p.status === "deleted" || splitPaste(p.url)?.target !== target)
      continue;
    if (p.observedAt)
      candidates.push({
        url: target,
        name: p.name,
        price: p.price,
        at: p.observedAt,
      });
    for (const q of p.tracking?.history ?? []) {
      if (q.source === host(target) && q.at > (p.frozenAt ?? 0))
        candidates.push({
          url: target,
          name: p.name,
          at: q.at,
          price: q.price,
        });
    }
  }
  return candidates
    .filter((q) => q.url === target)
    .sort((a, b) => b.at - a.at)[0] as Observation | undefined;
}
export function rememberQuote(data: Records, row: Observation): Records {
  const observations = [
    row,
    ...(data.observations ?? []).filter((q) => q.url !== row.url),
  ].slice(0, 50);
  return { ...data, observations };
}
export function priceLabel(n: number) {
  return n
    .toFixed(2)
    .replace(".", ",")
    .replace(/\B(?=(\d{3})+,)/g, ".");
}
