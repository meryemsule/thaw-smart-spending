import type { Product } from "./models";
const band = (amount: number) =>
  Math.min(34, Math.max(0, Math.floor(Math.log2(1 + amount))));
export const incomeBand = (price: number, income: number) =>
  Math.min(20, Math.floor((100 * price) / income));
function features(product: Product, now: number) {
  return {
    category: product.kind,
    reason: product.reason ?? null,
    hour: new Date(product.frozenAt ?? now).getHours(),
    price_band: band(product.price),
    work_band: band(product.price / product.rate),
    income_band: product.incomeBand ?? null,
  };
}
export function predictionInput(
  item: Product,
  history: Product[],
  now = Date.now(),
) {
  const rows = history
    .filter(
      (p) =>
        p.id !== item.id &&
        p.frozenAt != null &&
        p.frozenAt <= (p.decidedAt ?? p.updated) &&
        (p.decidedAt ?? p.updated) <= now &&
        (p.status === "saved" || p.status === "bought"),
    )
    .sort((a, b) => (a.decidedAt ?? a.updated) - (b.decidedAt ?? b.updated))
    .slice(-300);
  return {
    item: features(item, now),
    history: rows.map((p) => ({
      ...features(p, now),
      saved: p.status === "saved",
    })),
  };
}
export type PredictionResult = {
  status: "ready" | "need_history" | "unreliable";
  samples: number;
  validation_size: number;
  version?: string;
  probability: number | null;
  baseline?: number | null;
  selected?: "forest" | "logistic" | null;
  comparison?: {
    name: "forest" | "logistic";
    brier: number;
    correct: number;
    accuracy: number;
    precision: number;
    recall: number;
    f1: number;
    importance: Partial<
      Record<
        "reason" | "category" | "hour" | "price" | "work" | "income",
        number
      >
    >;
    matrix: number[][];
  }[];
  influences?: {
    feature: "reason" | "category" | "hour" | "price" | "work" | "income";
    points: number;
  }[];
};
