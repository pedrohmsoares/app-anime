// Guarda a cor de destaque escolhida no aparelho: SecureStore no celular, localStorage na web.
// A leitura é síncrona de propósito: os tokens do tema leem a escolha antes das telas montarem
// os estilos, então o app já abre com a cor certa.
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

const KEY = "appearance.accent";

export function readAccentId(): string | null {
  try {
    if (Platform.OS === "web") {
      return typeof localStorage === "undefined" ? null : localStorage.getItem(KEY);
    }
    return SecureStore.getItem(KEY);
  } catch {
    return null;
  }
}

export function saveAccentId(id: string) {
  if (Platform.OS === "web") {
    localStorage.setItem(KEY, id);
  } else {
    SecureStore.setItem(KEY, id);
  }
}
