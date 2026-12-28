import { fromByteArray, toByteArray } from "base64-js";
const encoder = new TextEncoder();
async function key() {
  const generated = await crypto.subtle.generateKey(
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
  return new Promise<CryptoKey>((resolve, reject) => {
    const request = indexedDB.open("thaw-keyring", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("keys");
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result,
        tx = db.transaction("keys", "readwrite"),
        store = tx.objectStore("keys"),
        read = store.get("v1");
      read.onsuccess = () => {
        if (!read.result) store.add(generated, "v1");
      };
      tx.oncomplete = () => {
        db.close();
        resolve(read.result ?? generated);
      };
      tx.onabort = () => {
        db.close();
        reject(tx.error);
      };
    };
  });
}
export async function seal(slot: string, raw: string) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const cipher = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv, additionalData: encoder.encode(slot) },
    await key(),
    encoder.encode(raw),
  );
  return fromByteArray(iv) + "." + fromByteArray(new Uint8Array(cipher));
}
export async function unseal(slot: string, value: string) {
  const [iv, data] = value.split(".");
  const plain = await crypto.subtle.decrypt(
    {
      name: "AES-GCM",
      iv: Uint8Array.from(toByteArray(iv)),
      additionalData: encoder.encode(slot),
    },
    await key(),
    Uint8Array.from(toByteArray(data)),
  );
  return new TextDecoder().decode(plain);
}
