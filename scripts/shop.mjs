const stores = [
  "hepsiburada.com",
  "trendyol.com",
  "amazon.com.tr",
  "apple.com",
];
const short = {
  "ty.gl": "trendyol.com",
  "ty.link": "trendyol.com",
  "app.hb.biz": "hepsiburada.com",
  "amzn.eu": "amazon.com.tr",
  "amzn.to": "amazon.com.tr",
};
function listing(raw) {
  const u = new URL(raw),
    h = u.hostname,
    store = Object.hasOwn(short, h) ? short[h] : h.replace(/^(m|www)\./, "");
  if (
    u.protocol !== "https:" ||
    u.username ||
    u.password ||
    u.port ||
    !stores.includes(store) ||
    raw.length > 2048 ||
    u.pathname.length < 2 ||
    u.pathname.startsWith("//")
  )
    throw Error();
  const alias = Object.hasOwn(short, h);
  if (
    !alias &&
    !(
      /-p-[\w-]+/i.test(u.pathname) ||
      (store === "apple.com" && u.pathname.startsWith("/tr/shop/")) ||
      (store === "amazon.com.tr" &&
        /\/(?:dp|gp\/product)\/[a-z0-9]{10}/i.test(u.pathname))
    )
  )
    throw Error();
  return {
    url: "https://" + (alias ? h : "www." + store) + u.pathname,
    alias,
    store,
  };
}
function clean(s) {
  return String(s || "")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}
export function parse(html) {
  const meta = new Map();
  for (const [tag] of html.matchAll(/<meta\s[^>]{1,3600}>/gi)) {
    const a = Object.fromEntries(
      [...tag.matchAll(/([\w:-]+)\s*=\s*(["'])(.*?)\2/gs)].map((m) => [
        m[1].toLowerCase(),
        clean(m[3]),
      ]),
    );
    meta.set(a.property || a.name || a.itemprop, a.content);
  }
  let partial;
  function quote(title, v, currency, img) {
    const name = clean(
      title ||
        meta.get("og:title") ||
        meta.get("twitter:title") ||
        html.match(/<title>([^<]+)/i)?.[1],
    ).slice(0, 75);
    const price = Number(String(v).replace(",", "."));

    const raw =
      (Array.isArray(img) ? img[0] : img) ||
      meta.get("og:image") ||
      meta.get("twitter:image");
    const image = clean(raw?.url || raw?.contentUrl || raw);
    if (!name) return;
    if (!(price > 0 && price < 1e10) || !/^TRY$/i.test(currency)) {
      if (
        !partial &&
        image.startsWith("https://") &&
        (title || meta.get("og:type")?.startsWith("product"))
      )
        partial = { name, image, price: null };
      return;
    }
    return {
      name,
      price: Math.round(price * 100) / 100,
      ...(/^https:\/\/[\w.-]+\/[^\s\\]+$/.test(image) ? { image } : {}),
    };
  }
  for (const block of html.matchAll(
    /<script\b[^>]{0,1000}application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi,
  )) {
    try {
      const stack = [JSON.parse(block[1])];
      while (stack.length) {
        const node = stack.pop();
        if (!node || typeof node !== "object") continue;
        if (Array.isArray(node)) {
          for (const row of node) stack.push(row);
          continue;
        }
        if (node["@graph"]) stack.push(node["@graph"]);
        if (node.mainEntity) stack.push(node.mainEntity);
        if (![].concat(node["@type"]).some((t) => /(^|\/)Product$/.test(t)))
          continue;
        quote(node.name, null, null, node.image);
        for (const o of [].concat(node.offers || [])) {
          const row = quote(
            node.name,
            o.price ?? o.lowPrice,
            o.priceCurrency,
            node.image,
          );
          if (row) return row;
        }
      }
    } catch {}
  }
  for (const [price, unit] of [
    ["product:price:amount", "product:price:currency"],
    ["og:price:amount", "og:price:currency"],
    ["price", "priceCurrency"],
  ]) {
    const row = quote(null, meta.get(price), meta.get(unit));
    if (row) return row;
  }
  return partial;
}
const requests = new Map();
export async function product(req) {
  const fail = (status) => new Response(null, { status });
  if (
    req.method !== "POST" ||
    !req.headers.get("content-type")?.startsWith("application/json") ||
    Number(req.headers.get("content-length") || 9999) > 4096
  )
    return fail(400);
  if (
    req.headers.get("origin") &&
    req.headers.get("origin") !== new URL(req.url).origin
  )
    return fail(403);
  const ip = req.headers.get("cf-connecting-ip") || "local",
    minute = Math.floor(Date.now() / 60000);
  if (requests.size > 2000) requests.clear();
  let quota = requests.get(ip);
  if (quota?.minute !== minute) {
    quota = { minute, n: 0 };
    requests.set(ip, quota);
  }
  if (++quota.n > 24) return fail(429);
  const ctrl = new AbortController(),
    timer = setTimeout(() => ctrl.abort(), 7800);
  try {
    let target = listing((await req.json()).url);
    for (let i = 0; i < 4; i++) {
      const response = await fetch(target.url, {
        headers: { Accept: "text/html", "Accept-Language": "tr-TR" },
        redirect: "manual",
        signal: ctrl.signal,
      });
      if ([301, 302, 303, 307, 308].includes(response.status)) {
        const next = listing(
          new URL(response.headers.get("location"), target.url).href,
        );
        if (next.store !== target.store) break;
        target = next;
        continue;
      }
      if (
        !response.ok ||
        target.alias ||
        !response.headers.get("content-type")?.includes("text/html")
      )
        break;
      const reader = response.body.getReader(),
        decoder = new TextDecoder();
      let html = "",
        size = 0;
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        if ((size += value.length) > 2500000) {
          await reader.cancel();
          break;
        }
        html += decoder.decode(value, { stream: true });
      }
      const row = parse(html);
      if (row)
        return Response.json(row, { headers: { "cache-control": "no-store" } });
      break;
    }
  } catch {
  } finally {
    clearTimeout(timer);
  }
  return fail(422);
}
