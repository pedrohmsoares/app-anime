// Para onde o AniList devolve o usuário depois do login.
// Web: https://pedro-anime-tracker.vercel.app/auth/callback#access_token=...
// Celular: animeapp://auth/callback#access_token=... (normalmente já tratado pelo
// openAuthSessionAsync; esta tela cobre o caso de o link abrir o app direto).
import { useLinkingURL } from "expo-linking";
import { Link, router } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Platform, StyleSheet, Text, View } from "react-native";

import { parseCallbackUrl } from "@/features/auth/oauth";
import { useSession } from "@/features/auth/session";
import { colors, fonts } from "@/theme/tokens";

export default function AuthCallback() {
  const { token, completeSignIn } = useSession();
  const linkingUrl = useLinkingURL();
  // Na web, a URL de retorno é lida uma vez, antes de limparmos a barra de endereço.
  const [webUrl] = useState(() => (Platform.OS === "web" ? window.location.href : null));
  const url = webUrl ?? linkingUrl;
  const session = url ? parseCallbackUrl(url) : null;
  const [failed, setFailed] = useState(false);
  const handled = useRef(false);

  useEffect(() => {
    if (token) {
      router.replace("/");
      return;
    }
    if (!session || handled.current) return;
    handled.current = true;
    if (Platform.OS === "web") {
      // Tira o token da barra de endereço e do histórico.
      window.history.replaceState(null, "", window.location.pathname);
    }
    completeSignIn(session).catch(() => setFailed(true));
  }, [token, session, completeSignIn]);

  const error = failed
    ? "Não foi possível confirmar o login com o AniList."
    : Platform.OS === "web" && !session
      ? "O AniList não enviou o acesso. Tente entrar de novo."
      : null;

  return (
    <View style={styles.container}>
      {error ? (
        <>
          <Text style={styles.error}>{error}</Text>
          <Link href="/sign-in" style={styles.link}>
            Voltar para o login
          </Link>
        </>
      ) : (
        <>
          <ActivityIndicator color={colors.accent} size="large" />
          <Text style={styles.text}>Entrando…</Text>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 16,
    padding: 24,
    backgroundColor: colors.background,
  },
  text: { color: colors.text, fontFamily: fonts.bodySemiBold, fontSize: 16 },
  error: { color: colors.danger, fontFamily: fonts.bodyMedium, fontSize: 15, textAlign: "center" },
  link: { color: colors.accent, fontFamily: fonts.bodyBold, fontSize: 15, padding: 12 },
});
