import type { Auth, User } from "firebase/auth";
import type { Firestore } from "firebase/firestore";
import type { Records, Entry } from "./models";
import { initializeApp, getApps, getApp } from "firebase/app";
import {
  reauthenticateWithCredential,
  EmailAuthProvider,
  deleteUser,
  sendPasswordResetEmail,
  sendEmailVerification,
  reload,
  initializeAuth,
  getAuth,
  getReactNativePersistence,
  connectAuthEmulator,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
} from "firebase/auth";
import {
  getDocsFromServer,
  writeBatch,
  limit,
  query,
  waitForPendingWrites,
  initializeFirestore,
  getFirestore,
  connectFirestoreEmulator,
  collection,
  onSnapshot,
  doc,
  runTransaction,
} from "firebase/firestore";
import { sessionStorage } from "./infrastructure/sessionStorage";
import { recordsSchema } from "./domain/validation";
import { Platform } from "react-native";
import { blank } from "./domain";

export const mode = process.env.EXPO_PUBLIC_FIREBASE_MODE || "off";
export const emulator = mode === "emulator";
export const config = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};
export const configured =
  (emulator || mode === "live") &&
  Object.values(config).every(Boolean) &&
  (emulator || !config.projectId?.startsWith("demo-"));

let auth: Auth, db: Firestore;
if (configured) {
  const fresh = !getApps().length;
  const app = fresh
    ? initializeApp({
        ...config,
        authDomain: config.projectId + ".firebaseapp.com",
      })
    : getApp();
  auth =
    fresh && Platform.OS !== "web"
      ? initializeAuth(app, {
          persistence: getReactNativePersistence(sessionStorage),
        })
      : getAuth(app);
  db = fresh
    ? initializeFirestore(app, { experimentalAutoDetectLongPolling: true })
    : getFirestore(app);
  if (emulator && fresh) {
    const host = process.env.EXPO_PUBLIC_FIREBASE_HOST || "127.0.0.1";
    connectAuthEmulator(auth, "http://" + host + ":9099", {
      disableWarnings: true,
    });
    connectFirestoreEmulator(db, host, 8088);
  }
}
export const watch = (cb: (user: User | null) => void) =>
  configured ? onAuthStateChanged(auth, cb) : undefined;
export const login = (email: string, password: string, create: boolean) =>
  (create ? createUserWithEmailAndPassword : signInWithEmailAndPassword)(
    auth,
    email.trim(),
    password,
  );
export async function resetPassword(email: string, en: boolean) {
  auth.languageCode = en ? "en" : "tr";
  await sendPasswordResetEmail(auth, email);
}
export async function verifyEmail(user: User, en: boolean) {
  auth.languageCode = en ? "en" : "tr";
  await sendEmailVerification(user);
}
export async function refreshAccount(user: User) {
  await reload(user);
  if (user.emailVerified) await user.getIdToken(true);
}
export async function deleteAccount(
  user: User,
  password: string,
  beforeDelete: () => Promise<void>,
) {
  if (!user.email || auth.currentUser?.uid !== user.uid) throw Error();
  await reauthenticateWithCredential(
    user,
    EmailAuthProvider.credential(user.email, password),
  );
  await waitForPendingWrites(db);
  const q = query(collection(db, "users", user.uid, "records"), limit(300));
  while (true) {
    const rows = await getDocsFromServer(q);
    if (rows.empty) break;
    const batch = writeBatch(db);
    rows.docs.forEach((row) => batch.delete(row.ref));
    await batch.commit();
  }
  await beforeDelete();
  await deleteUser(user);
}
export const logout = () => signOut(auth);
export function sync(
  uid: string,
  receive: (data: Records, removed: string[]) => void,
  failure: () => void,
) {
  return onSnapshot(
    collection(db, "users", uid, "records"),
    { includeMetadataChanges: true },
    (snap) => {
      if (snap.metadata.fromCache || snap.metadata.hasPendingWrites) return;
      const data = blank();
      try {
        for (const row of snap.docs) {
          const obj = JSON.parse(row.data().payload);
          if (row.id === "settings") data.settings = obj;
          else if (obj.id === row.id && row.id.startsWith("goal-"))
            data.goals[row.id] = obj;
          else if (obj.id === row.id) data.products[row.id] = obj;
        }
        receive(
          recordsSchema.parse(data),
          snap
            .docChanges()
            .filter((d) => d.type === "removed")
            .map((d) => d.doc.id),
        );
      } catch {
        failure();
      }
    },
    failure,
  );
}
export function send(uid: string, key: string, record: Entry) {
  const target = doc(db, "users", uid, "records", key);
  return runTransaction(db, async (tx) => {
    if (auth.currentUser?.uid !== uid) throw Error("Account changed");
    const previous = await tx.get(target);
    if (!previous.exists() || previous.data().updated < record.updated) {
      tx.set(target, {
        payload: JSON.stringify(record),
        updated: record.updated,
      });
    }
  });
}
