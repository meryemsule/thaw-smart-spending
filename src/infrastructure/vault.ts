import * as Store from "expo-secure-store";
import { getRandomBytesAsync } from "expo-crypto";
import { gcm } from "@noble/ciphers/aes";
import { fromByteArray, toByteArray } from "base64-js";
import { utf8ToBytes, bytesToUtf8 } from "@noble/ciphers/utils";

const id = "thaw.records.v1";
let loading: Promise<Uint8Array> | undefined;
function key() {
  return (loading ??= (async () => {
    const value = await Store.getItemAsync(id);
    if (value) return toByteArray(value);
    const bytes = await getRandomBytesAsync(32);
    await Store.setItemAsync(id, fromByteArray(bytes), {
      keychainAccessible: Store.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
    });
    return bytes;
  })().catch((err) => {
    loading = undefined;
    throw err;
  }));
}
export async function seal(slot: string, raw: string) {
  const nonce = await getRandomBytesAsync(12);
  const encrypted = gcm(await key(), nonce, utf8ToBytes(slot)).encrypt(
    utf8ToBytes(raw),
  );
  return fromByteArray(nonce) + "." + fromByteArray(encrypted);
}
export async function unseal(slot: string, value: string) {
  const [iv, data] = value.split(".");
  return bytesToUtf8(
    gcm(await key(), toByteArray(iv), utf8ToBytes(slot)).decrypt(
      toByteArray(data),
    ),
  );
}
