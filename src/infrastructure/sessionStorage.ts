import Storage from "@react-native-async-storage/async-storage";
import { seal, unseal } from "./vault";
// The native Firebase adapter stores a refresh token, not just the public profile.
export const sessionStorage = {
  async getItem(key: string) {
    const raw = await Storage.getItem(key);
    if (raw === null) return null;
    if (raw.startsWith("enc1:")) return unseal(key, raw.slice(5));
    await sessionStorage.setItem(key, raw);
    return raw;
  },
  async setItem(key: string, raw: string) {
    await Storage.setItem(key, "enc1:" + (await seal(key, raw)));
  },
  removeItem: (key: string) => Storage.removeItem(key),
};
