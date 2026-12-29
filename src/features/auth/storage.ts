// Guarda o token: SecureStore (criptografado) no celular, localStorage na web.
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

const KEY = "anilist.session";

export type StoredSession = {
  accessToken: string;
  /** Momento (ms desde 1970) em que o token deixa de valer. */
  expiresAt: number;
};

export async function loadSession(): Promise<StoredSession | null> {
  const raw = await readRaw();
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as StoredSession;
    if (!parsed.accessToken || parsed.expiresAt <= Date.now()) {
      await clearSession();
      return null;
    }
    return parsed;
  } catch {
    await clearSession();
    return null;
  }
}

export async function saveSession(session: StoredSession) {
  const raw = JSON.stringify(session);
  if (Platform.OS === "web") {
    localStorage.setItem(KEY, raw);
  } else {
    await SecureStore.setItemAsync(KEY, raw);
  }
}

export async function clearSession() {
  if (Platform.OS === "web") {
    localStorage.removeItem(KEY);
  } else {
    await SecureStore.deleteItemAsync(KEY);
  }
}

async function readRaw() {
  if (Platform.OS === "web") {
    return typeof localStorage === "undefined" ? null : localStorage.getItem(KEY);
  }
  return SecureStore.getItemAsync(KEY);
}
