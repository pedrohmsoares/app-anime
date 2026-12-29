// Tela de login no visual Híbrido: fundo cinemático + detalhes de mangá.
import { Image } from "expo-image";
import { useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { APP_NAME } from "@/constants/app";
import { colors, fonts } from "@/theme/tokens";

import { useSession } from "../session";

export function LoginScreen() {
  const { signIn } = useSession();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handlePress() {
    setError(null);
    setBusy(true);
    try {
      const ok = await signIn();
      if (!ok) setError("Login cancelado. Tente de novo quando quiser.");
    } catch {
      setError("Não deu para entrar agora. Confira a internet e tente de novo.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={styles.root}>
      {/* Fundo: brilhos de cor + linhas de velocidade, como na capa do Início. */}
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.wall]} />
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.speed]} />

      <SafeAreaView style={styles.safe}>
        <View style={styles.brand}>
          <Image
            source={require("@/assets/images/logo-mark.png")}
            style={styles.brandMark}
            contentFit="contain"
            accessible={false}
          />
          <Text style={styles.brandJp}>アニメ記録</Text>
        </View>

        <View style={styles.hero}>
          <Image
            source={require("@/assets/images/logo-mark.png")}
            style={styles.mark}
            contentFit="contain"
            accessible={false}
          />
          <Text style={styles.logo} accessibilityRole="header">
            {APP_NAME.toUpperCase()}
          </Text>
        </View>

        <View style={styles.actions}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Entrar com AniList"
            accessibilityState={{ busy, disabled: busy }}
            disabled={busy}
            onPress={handlePress}
            style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}
          >
            {busy ? (
              <ActivityIndicator color={colors.accentText} />
            ) : (
              <Text style={styles.buttonText}>Entrar com AniList</Text>
            )}
          </Pressable>
          {error ? (
            <Text accessibilityRole="alert" style={styles.error}>
              {error}
            </Text>
          ) : null}
          <Text style={styles.footnote}>Não tem conta? Ela é criada na própria página do AniList.</Text>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background, overflow: "hidden" },
  wall: {
    backgroundImage: [
      "radial-gradient(80% 60% at 85% 15%, rgba(200,16,46,0.85), transparent 70%)",
      "radial-gradient(70% 60% at 10% 100%, rgba(92,10,18,0.6), transparent 70%)",
      "linear-gradient(160deg, #120607, #2a080c 55%, #0a0708)",
    ].join(", "),
  },
  speed: {
    backgroundImage:
      "repeating-linear-gradient(115deg, rgba(255,255,255,0.06) 0px, rgba(255,255,255,0.06) 2px, transparent 2px, transparent 22px)",
  },
  safe: { flex: 1, paddingHorizontal: 24, paddingVertical: 16, maxWidth: 520, width: "100%", alignSelf: "center" },
  brand: { flexDirection: "row", alignItems: "center", gap: 8 },
  brandMark: { width: 40, height: 40 },
  brandJp: { fontSize: 14, fontWeight: "700", color: colors.accent },
  hero: { flex: 1, alignItems: "center", justifyContent: "center", gap: 16 },
  mark: { width: 220, height: 220 },
  logo: {
    fontFamily: fonts.display,
    fontSize: 48,
    lineHeight: 52,
    letterSpacing: 2,
    color: colors.text,
    textAlign: "center",
    textShadowColor: "rgba(10,7,8,0.55)",
    textShadowOffset: { width: 3, height: 3 },
    textShadowRadius: 0,
  },
  actions: { gap: 12, paddingBottom: 8 },
  button: {
    minHeight: 52,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: colors.accentText,
    backgroundColor: colors.accent,
    alignItems: "center",
    justifyContent: "center",
    boxShadow: `3px 3px 0 ${colors.accentText}`,
  },
  buttonPressed: { transform: [{ translateX: 2 }, { translateY: 2 }], boxShadow: `1px 1px 0 ${colors.accentText}` },
  buttonText: { fontFamily: fonts.bodyBold, fontSize: 16, color: colors.accentText },
  error: { fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.danger },
  footnote: { fontFamily: fonts.body, fontSize: 13, color: colors.textMuted, textAlign: "center" },
});
