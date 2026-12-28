import fs from "node:fs";
import path from "node:path";
import { gzipSync } from "node:zlib";
const root = process.argv[2],
  src = path.join(root, "client");
const files = {};
for (const name of fs.readdirSync(src, { recursive: true })) {
  const file = path.join(src, name);
  if (!fs.statSync(file).isFile()) continue;
  const type = {
    ".html": "text/html; charset=utf-8",
    ".js": "application/javascript; charset=utf-8",
    ".webmanifest": "application/manifest+json",
    ".png": "image/png",
    ".gz": "application/octet-stream",
    ".txt": "text/plain",
    ".md": "text/plain",
  }[path.extname(name)];
  if (!type) throw Error(name);
  files["/" + name.replaceAll("\\", "/")] = [
    type,
    gzipSync(fs.readFileSync(file), { level: 9 }).toString("base64"),
  ];
}
const code =
  fs.readFileSync(new URL("./shop.mjs", import.meta.url), "utf8") +
  "\nconst files=" +
  JSON.stringify(files) +
  `
export default {async fetch(req){
 const path=new URL(req.url).pathname
 if(path==="/api/product")return product(req)
 const file=files[path==="/"?"/index.html":path]
 if(!file||!["GET","HEAD"].includes(req.method))return new Response(null,{status:404})
 const bytes=Uint8Array.from(atob(file[1]),c=>c.charCodeAt(0))
 const body=new Response(bytes).body.pipeThrough(new DecompressionStream("gzip"))
 return new Response(req.method==="HEAD"?null:body,{headers:{"Content-Type":file[0],"Cache-Control":"no-cache","Referrer-Policy":"no-referrer","X-Content-Type-Options":"nosniff"}})
}}`;
fs.mkdirSync(path.join(root, "dist/server"), { recursive: true });
fs.mkdirSync(path.join(root, "dist/.openai"), { recursive: true });
fs.copyFileSync(
  path.join(root, ".openai/hosting.json"),
  path.join(root, "dist/.openai/hosting.json"),
);
fs.writeFileSync(path.join(root, "dist/server/index.js"), code);
console.log("Worker bytes", code.length);
