import Storage from "@react-native-async-storage/async-storage";
import { recordsSchema } from "../domain/validation";
import { blank } from "../domain";
import type { Records } from "../models";
import { seal, unseal } from "./vault";
const prefix = "enc1:";
export async function storeRecords(slot: string, records: Records) {
  const text = JSON.stringify(recordsSchema.parse(records));
  await Storage.setItem(slot, prefix + (await seal(slot, text)));
}
export async function loadRecords(slot: string): Promise<Records> {
  const value = await Storage.getItem(slot);
  if (value === null) return blank();
  const encrypted = value.startsWith(prefix);
  const raw = encrypted
    ? await unseal(slot, value.slice(prefix.length))
    : value;
  const parsed = recordsSchema.parse(JSON.parse(raw));
  if (!encrypted) await storeRecords(slot, parsed);
  return parsed;
}
