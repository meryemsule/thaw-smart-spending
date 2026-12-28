import type Tesseract from "tesseract.js";
type Client = typeof Tesseract;
const browser = window as Window & {
  Tesseract?: Client;
  thawOCR?: Record<string, string>;
};
let loading: Promise<Client> | undefined;
function asset(key: string) {
  return browser.thawOCR?.[key] || new URL("/ocr/" + key, location.href).href;
}
function engine() {
  return (loading ??= new Promise<Client>((resolve, reject) => {
    const s = document.createElement("script");
    s.src = asset("reader.js");
    s.onload = () =>
      browser.Tesseract ? resolve(browser.Tesseract) : reject(Error("OCR"));
    s.onerror = () => {
      loading = undefined;
      reject(Error("OCR"));
    };
    document.head.appendChild(s);
  }));
}
async function pick() {
  return new Promise<File | null>((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/png,image/jpeg,image/webp,image/bmp";
    input.onchange = () => resolve(input.files?.[0] ?? null);
    input.oncancel = () => resolve(null);
    input.click();
  });
}
export async function screenshot(pasted?: File) {
  const file = pasted ?? (await pick());
  if (!file) return null;
  if (file.size > 20000000 || !/^image\/(png|jpeg|webp|bmp)$/.test(file.type))
    throw Error("Image format");
  const img = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  const scale = Math.min(2, 1600 / img.width, 4800 / img.height);
  canvas.width = Math.round(img.width * scale);
  canvas.height = Math.round(img.height * scale);
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  img.close();
  const client = await engine();
  const worker = await new Promise<Tesseract.Worker>((resolve, reject) => {
    const timeout = setTimeout(() => reject(Error("OCR timeout")), 25000);
    client
      .createWorker("tur", 1, {
        cacheMethod: "none",
        langPath: browser.thawOCR
          ? "https://offline.invalid/ocr"
          : new URL("/ocr", location.href).href,
        workerPath: asset("worker.js"),
        workerBlobURL: false,
        corePath: asset("core.js"),
        errorHandler: reject,
      })
      .then(resolve, reject)
      .finally(() => clearTimeout(timeout));
  });
  try {
    await worker.setParameters({
      tessedit_pageseg_mode: client.PSM.SPARSE_TEXT,
    });
    return (await worker.recognize(canvas)).data.text;
  } finally {
    await worker.terminate();
    canvas.width = 0;
    canvas.height = 0;
  }
}
