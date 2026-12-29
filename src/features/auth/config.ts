// Configuração do login com AniList.
// Os Client IDs são públicos (aparecem na URL de login), então podem ficar no código.
// O Client Secret NÃO é usado: o fluxo é o Implicit Grant, feito para apps que
// não conseguem guardar segredos.
import { Platform } from "react-native";

export const ANILIST_AUTHORIZE_URL = "https://anilist.co/api/v2/oauth/authorize";

// Cada client do AniList aceita uma única URL de retorno, por isso há dois.
const clients = {
  web: {
    id: process.env.EXPO_PUBLIC_ANILIST_CLIENT_ID_WEB ?? "62237",
    redirectUri: "https://pedro-anime-tracker.vercel.app/auth/callback",
  },
  native: {
    id: process.env.EXPO_PUBLIC_ANILIST_CLIENT_ID_NATIVE ?? "62238",
    redirectUri: "animeapp://auth/callback",
  },
} as const;

export function getAniListClient() {
  return Platform.OS === "web" ? clients.web : clients.native;
}
