import type { Persistence } from "firebase/auth";
import type AsyncStorage from "@react-native-async-storage/async-storage";

// Metro resolves Firebase's native export, absent from the browser declarations.
declare module "firebase/auth" {
  function getReactNativePersistence(
    storage: Pick<typeof AsyncStorage, "getItem" | "setItem" | "removeItem">,
  ): Persistence;
}
