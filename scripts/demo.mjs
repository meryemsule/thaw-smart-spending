import fs from "node:fs";
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
const { PNG } = createRequire(import.meta.url)("pngjs");
const src = process.argv[2] + "/",
  dst = process.argv[3] + "/";
if (!process.argv[3]) throw Error("Provide export and output directories");
fs.mkdirSync(dst, { recursive: true });
let html = fs.readFileSync(src + "index.html", "utf8");
let js = fs.readFileSync(src + html.match(/src="([^"]+)"/)[1], "utf8");
if (
  /AIza[\w-]{35}|BEGIN [^\n]{0,25}PRIVATE[ ]KEY|[@]gmail\.com|demo-thaw-mobile|C:\\Users\\|127\.0\.0\.1:8000|@[^" ]+\.ingest\.sentry\.io/.test(
    js,
  )
)
  throw Error("Review demo");
const localQR = fs.readFileSync("node_modules/jsqr/dist/jsQR.js", "base64");
js = js.replace(
  "https://cdn.jsdelivr.net/npm/jsqr@1.2.0/dist/jsQR.min.js",
  "data:application/javascript;base64," + localQR,
);
fs.writeFileSync(dst + "app.js", js);
fs.cpSync(src + "ocr", dst + "ocr", { recursive: true });
fs.copyFileSync("node_modules/jsqr/LICENSE", dst + "qr-license.txt");
html = html
  .replace(/src="[^"]+"/, 'src="/app.js"')
  .replace('lang="en"', 'lang="tr"')
  .replace(
    "<title>THAW</title>",
    `<title>THAW · Mobil Demo</title>
<meta name="robots" content="noindex,nofollow">
${process.argv[4] === "--shop" ? '<meta name="thaw-shop" content="enabled">' : ""}\n<meta name="theme-color" content="#ecf0f3">
<meta name="description" content="Bir ürünü dondur, kararını zamana bırak. THAW’ı telefonunda dene.">
<meta property="og:title" content="THAW · Mobil Demo">
<meta property="og:description" content="Bir ürünü dondur, kararını zamana bırak. Kayıt olmadan dene.">`,
  )
  .replace(
    "You need to enable JavaScript to run this app.",
    "THAW’ı açmak için JavaScript'i etkinleştir.",
  );
html = html
  .replace("shrink-to-fit=no", "shrink-to-fit=no, viewport-fit=cover")
  .replace(
    "</head>",
    `<link rel="manifest" href="/manifest.webmanifest">
<link rel="apple-touch-icon" href="/icon-180.png">
<link rel="icon" href="/icon-192.png">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<style>#root{box-sizing:border-box;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)}body{background:#ecf0f3}</style>
<script defer src="/install.js"></script></head>`,
  );
fs.writeFileSync(dst + "index.html", html);
const icons = [180, 192, 512].map((n) => {
  const image = new PNG({ width: n, height: n });
  for (let i = 0; i < n * n; i++) {
    const x = (i % n) / n - 0.5,
      y = Math.floor(i / n) / n - 0.5,
      a = Math.abs(x);
    const top = -0.37 + a * 0.5,
      mid = -0.07 - a * 0.5,
      bottom = 0.39 - a * 0.5;
    let c = [231, 243, 253];
    if (a < 0.3 && y > top && y < bottom) {
      c = y < mid ? [196, 230, 255] : x < 0 ? [125, 190, 249] : [73, 148, 223];
      if (
        Math.min(
          0.3 - a,
          y - top,
          Math.abs(mid - y),
          bottom - y,
          y > mid ? a : 1,
        ) < 0.011
      )
        c = [255, 255, 255];
      else c = c.map((v) => Math.min(255, Math.round(v + (0.08 - y) * 64)));
    }
    image.data.set([...c, 255], i * 4);
  }
  const file = "icon-" + n + ".png";
  fs.writeFileSync(dst + file, PNG.sync.write(image));
  return { src: "/" + file, type: "image/png", sizes: n + "x" + n };
});
fs.writeFileSync(
  dst + "manifest.webmanifest",
  JSON.stringify({
    name: "THAW",
    short_name: "THAW",
    lang: "tr",
    id: "/",
    start_url: "/",
    scope: "/",
    display: "standalone",
    theme_color: "#ecf0f3",
    background_color: "#ecf0f3",
    icons,
  }),
);
fs.writeFileSync(
  dst + "install.js",
  'if("serviceWorker" in navigator)navigator.serviceWorker.register("/thaw-sw.js",{updateViaCache:"none"}).catch(()=>{})',
);
const files = [
  "/app.js",
  "/install.js",
  "/manifest.webmanifest",
  ...icons.map((i) => i.src),
  ...["worker.js", "reader.js", "core.js", "tur.traineddata.gz"].map(
    (i) => "/ocr/" + i,
  ),
];
const hash = createHash("sha256");
for (const f of [...files, "/index.html"])
  hash.update(fs.readFileSync(dst + f));
fs.writeFileSync(
  dst + "thaw-sw.js",
  `
const version="thaw-v2-"+${JSON.stringify(hash.digest("hex").slice(0, 16))},files=${JSON.stringify(files)}
self.addEventListener("install",event=>event.waitUntil((async()=>{
 const cache=await caches.open(version)
 await cache.addAll(["/",...files].map(path=>new Request(path,{cache:"reload"})))
 await self.skipWaiting()
})()))
self.addEventListener("activate",event=>event.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith("thaw-v2-")&&key!==version)await caches.delete(key)
 await self.clients.claim()
})()))
self.addEventListener("fetch",event=>{
 const req=event.request,url=new URL(req.url)
 if(req.method!=="GET"||url.origin!==self.location.origin)return
 const page=req.mode==="navigate"&&["/","/index.html"].includes(url.pathname)
 if(!page&&!files.includes(url.pathname))return
 event.respondWith((async()=>{
 const cache=await caches.open(version)
 const match=await cache.match(page?"/":url.pathname)
 return match||fetch(req)
 })())
})
`,
);
console.log(fs.readdirSync(dst, { recursive: true }));
