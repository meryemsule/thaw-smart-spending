import { priceCandidates } from "./prices";
export type Reading = { name: string; prices: number[] };
const skip =
  /taksit|aylık|ayda |ücretsiz|kargo|kupon|kazanç|takas|eskiyi|ödül|tasarruf|başlayan|indirim tutarı|kazan|cashback|installment|per month|shipping|[0-9]\s*[x×]\s*\d/i;
const noise =
  /sepete ekle|hemen al|satın al|değerlendir|yorum|satıcı|teslimat|soru|favori|ürün bilg|puan|ödeme|paylaş|sepetim|hesabım|filtre|fiyat|mağaza|son görülen|çalışma|stokta|kampanya|^renk|^beden|^kapasite|^trendyol$|^hepsiburada$|^amazon|add to cart|buy now|reviews?|seller|delivery|\bwww\.|https?:|@|^[\d\s:.,%]+$/i;
const product =
  /iphone|airpods|ipad|galaxy|macbook|watch|kulaklık|bilgisayar|telefon|laptop|tablet|saat|çanta|sneaker|ayakkabı|elbise|kitap|parfüm|kamera|süpürge|headphone|earbuds|oyuncu|sweatshirt|klavye|kahve|ayakkabi|kulaklik|\d+\s*(gb|tb|ml)\b/i;
export function readListing(text: string): Reading {
  const lines = text
    .normalize("NFC")
    .split(/\r?\n/)
    .map((t) =>
      t
        .replace(/\s+/g, " ")
        .replace(/^[•|>★\s]+/, "")
        .trim(),
    )
    .filter(Boolean);
  const amounts: { price: number; score: number; line: number }[] = [];
  for (const [line, raw] of lines.entries()) {
    if (skip.test(raw)) continue;
    const s = raw
      .replace(/(\d)\s*([,.])\s*(?=\d)/g, "$1$2")
      .replace(/(\d)\s*T[LİI1]\b/gi, "$1 TL");
    const currency = /₺|\b(?:TL|TRY)\b/i.test(s);
    if (!currency && !/\d[.,]\d{2}(?!\d)/.test(s)) continue;
    if (!currency && /yorum|değerlendir|\d:\d|%|puan|GB|inch/i.test(s))
      continue;
    for (const price of priceCandidates(s)) {
      if (!currency && price < 10) continue;
      const score =
        (currency ? 5 : 0) +
        (/sepette|satış fiyat|şimdi|son fiyat|kampanyalı/i.test(s) ? 5 : 0) -
        (/liste fiyat|eski fiyat|normal fiyat|önceki/i.test(s) ? 8 : 0);
      amounts.push({ price, score, line });
    }
  }
  amounts.sort((a, b) => b.score - a.score || a.line - b.line);
  const pivot = amounts[0]?.line ?? 0;
  const names = lines
    .map((raw, i) => {
      const name = raw
        .replace(/(?:₺\s*\d[\d.,]*|\d[\d.,]*\s*(?:TL|TRY)\b).*$/i, "")
        .trim();
      if (
        !/[a-zçşğıöü]{3}/i.test(name) ||
        noise.test(name) ||
        skip.test(name) ||
        name.length > 140 ||
        /%/.test(name)
      )
        return null;
      const score =
        (product.test(name) ? 9 : 0) +
        Math.min(name.split(" ").length, 6) +
        (i < pivot ? 2 : 0) -
        Math.min(4, Math.abs(i - pivot) * 0.35);
      return { name, score, i };
    })
    .filter((x) => x !== null)
    .sort((a, b) => b.score - a.score);
  const first = names[0];
  let name = first?.name ?? "";
  if (first) {
    const next = names.find((n) => n.i === first.i + 1 && n.i < pivot);
    if (
      next &&
      name.length + next.name.length < 75 &&
      (/\b(gb|tb|ml|pro|ultra|plus|max)\b/i.test(next.name) || name.length < 9)
    )
      name += " " + next.name;
    const previous = names.find((n) => n.i === first.i - 1);
    if (
      previous &&
      /^(apple|samsung|nike|adidas|sony|xiaomi|dyson|lenovo|asus)$/i.test(
        previous.name,
      )
    )
      name = previous.name + " " + name;
  }
  return {
    name: name.slice(0, 75),
    prices: [...new Set(amounts.map((x) => x.price))].slice(0, 4),
  };
}
