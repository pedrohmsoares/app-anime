// Fluxo OAuth do AniList (Implicit Grant).
// O AniList devolve o token no fragmento da URL de retorno:
//   <redirect>#access_token=...&token_type=Bearer&expires_in=31536000
import * as WebBrowser from "expo-web-browser";
import { Platform } from "react-native";

import { ANILIST_AUTHORIZE_URL, getAniListClient } from "./config";
import type { StoredSession } from "./storage";

export function buildAuthorizeUrl() {
  const { id } = getAniListClient();
  const params = new URLSearchParams({ client_id: id, response_type: "token" });
  return `${ANILIST_AUTHORIZE_URL}?${params.toString()}`;
}

/** Lê o token de uma URL de retorno. Devolve null se ela não tiver token. */
export function parseCallbackUrl(url: string): StoredSession | null {
  const hashIndex = url.indexOf("#");
  if (hashIndex === -1) return null;
  const params = new URLSearchParams(url.slice(hashIndex + 1));
  const accessToken = params.get("access_token");
  if (!accessToken) return null;
  // Sem expires_in, assume 1 ano (validade padrão dos tokens do AniList).
  const expiresIn = Number(params.get("expires_in")) || 365 * 24 * 60 * 60;
  return { accessToken, expiresAt: Date.now() + expiresIn * 1000 };
}

export type SignInResult =
  | { type: "success"; session: StoredSession }
  | { type: "redirecting" }
  | { type: "cancel" };

/**
 * Web: sai do site e vai para o AniList; a volta cai em /auth/callback.
 * Celular: abre o navegador do sistema e espera o retorno em animeapp://auth/callback.
 */
export async function startSignIn(): Promise<SignInResult> {
  const url = buildAuthorizeUrl();

  if (Platform.OS === "web") {
    window.location.assign(url);
    return { type: "redirecting" };
  }

  const result = await WebBrowser.openAuthSessionAsync(url, getAniListClient().redirectUri);
  if (result.type !== "success") return { type: "cancel" };
  const session = parseCallbackUrl(result.url);
  return session ? { type: "success", session } : { type: "cancel" };
}
