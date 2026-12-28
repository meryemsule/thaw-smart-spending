import type { Category } from "../models";
import { priceCandidates } from "./prices";
const stores =
  /^(?:(?:www\.)?(?:apple\.com|trendyol\.com|amazon\.com\.tr|hepsiburada\.com)|m\.(?:trendyol|hepsiburada)\.com|ty\.gl|ty\.link|amzn\.eu|amzn\.to|app\.hb\.biz)$/i;
export function splitPaste(text: string) {
  const match = text.match(/(?:https?:\/\/|www\.)[^\s<>"“”]+/i);
  const raw = (match?.[0] || text.trim()).replace(/[.,;!)\]]+$/, "");
  const rest = match ? text.replace(match[0], "").trim() : "";
  // Do not turn a discount, trade-in or monthly installment into the product price.
  const prices = priceCandidates(
    rest
      .split(/\r?\n/)
      .filter(
        (s) =>
          /(?:₺|\bTL\b|\bTRY\b)/i.test(s) &&
          !/taksit|aylık|indirim|kazanç|kupon|kargo|eskiyi|başlayan|%/i.test(s),
      )
      .join("\n"),
  );
  let url = "",
    target = "",
    name = "";
  try {
    const parsed = new URL(/^https?:\/\//i.test(raw) ? raw : "https://" + raw);
    if (
      !parsed.hostname.includes(".") ||
      parsed.username ||
      parsed.password ||
      parsed.port ||
      parsed.pathname === "/" ||
      raw.length > 2048
    )
      return null;
    url = parsed.href;
    if (stores.test(parsed.hostname))
      target = "https://" + parsed.hostname + parsed.pathname;
    const parts = parsed.pathname.split("/").filter(Boolean);
    const slug = parts[1] === "dp" ? parts[0] : (parts.at(-1) ?? "");
    if (/[-_]/.test(slug) && !/^([A-Za-z0-9]{1,5}-){1,4}[\d]+$/.test(slug)) {
      name = decodeURIComponent(slug)
        .replace(/\.html?$/i, "")
        .replace(/-p(?:m)?-.*$|-\d{5,}$/i, "")
        .replace(/[-_]+/g, " ")
        .trim()
        .slice(0, 75);
      name = name
        .split(" ")
        .map((part) => {
          const lower = part.toLowerCase();
          const formats: Record<string, string> = {
            iphone: "iPhone",
            ipad: "iPad",
            airpods: "AirPods",
            macbook: "MacBook",
            gb: "GB",
            tb: "TB",
            mb: "MB",
            usb: "USB",
            tv: "TV",
          };
          return formats[lower] ?? part.charAt(0).toUpperCase() + part.slice(1);
        })
        .join(" ");
    }
  } catch {
    return null;
  }
  const caption = rest
    .split(/\r?\n/)
    .map((s) => s.trim())
    .find(
      (s) =>
        s.length > 2 &&
        s.length <= 75 &&
        !/https?:|incele|paylaş|kaçırma|trendyol|hepsiburada|göz at|₺|\d\s*TL/i.test(
          s,
        ) &&
        !priceCandidates(s).length,
    );
  return {
    url,
    target,
    name: name || caption || "",
    price: prices.length === 1 ? String(prices[0]) : "",
  };
}
export function category(name: string): Category {
  const n = name.toLowerCase();
  if (/kulakl|headphone|airpods|earbud/.test(n)) return "head";
  if (/ayakkab|sneaker|shoe|terlik/.test(n)) return "shoe";
  if (/çanta|canta|bag/.test(n)) return "bag";
  return "box";
}
export function amount(input: string) {
  let s = input.trim().replace(/\s|₺|TL|TRY/gi, "");
  if (/^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(s)) s = s.replace(/\./g, "");
  if (/^\d{1,3}(,\d{3})+\.\d{1,2}$/.test(s)) s = s.replace(/,/g, "");
  if (!/^\d+([.,]\d{1,2})?$/.test(s)) return 0;
  const value = Number(s.replace(",", "."));
  return value > 0 && value < 1e10 ? value : 0;
}
