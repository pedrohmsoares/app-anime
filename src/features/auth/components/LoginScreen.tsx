// Tela de login no visual Híbrido: fundo cinemático + detalhes de mangá.
import { useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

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
      <Text aria-hidden style={styles.kanji}>
        アニメ
      </Text>

      <SafeAreaView style={styles.safe}>
        <View style={styles.brand}>
          <Text style={styles.logo}>ARCO</Text>
          <Text style={styles.logoJp}>アニメ記録</Text>
        </View>

        <View style={styles.hero}>
          <Text style={styles.tag}>Seu diário de anime</Text>
          <Text style={styles.title} accessibilityRole="header">
            Cada arco,{"\n"}cada episódio.
          </Text>
          <Text style={styles.lead}>
            Entre com sua conta do AniList. Suas listas e seu progresso vêm junto.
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
      "radial-gradient(80% 60% at 85% 15%, rgba(232,93,58,0.85), transparent 70%)",
      "radial-gradient(70% 60% at 10% 100%, rgba(90,70,200,0.6), transparent 70%)",
      "linear-gradient(160deg, #1a1030, #2a1526 55%, #0b0d18)",
    ].join(", "),
  },
  speed: {
    backgroundImage:
      "repeating-linear-gradient(115deg, rgba(255,255,255,0.06) 0px, rgba(255,255,255,0.06) 2px, transparent 2px, transparent 22px)",
  },
  kanji: {
    position: "absolute",
    right: -20,
    width: 520,
    textAlign: "right",
    top: 120,
    fontSize: 140,
    lineHeight: 150,
    fontWeight: "700",
    color: "rgba(255,255,255,0.08)",
  },
  safe: { flex: 1, paddingHorizontal: 24, paddingVertical: 16, maxWidth: 520, width: "100%", alignSelf: "center" },
  brand: { flexDirection: "row", alignItems: "baseline", gap: 8 },
  logo: { fontFamily: fonts.display, fontSize: 26, letterSpacing: 1, color: colors.text },
  logoJp: { fontSize: 12, fontWeight: "700", color: colors.accent },
  hero: { flex: 1, justifyContent: "center", gap: 12 },
  tag: {
    alignSelf: "flex-start",
    fontFamily: fonts.bodyBold,
    fontSize: 11,
    letterSpacing: 1.5,
    textTransform: "uppercase",
    backgroundColor: colors.accent,
    color: colors.accentText,
    paddingHorizontal: 8,
    paddingVertical: 3,
    transform: [{ rotate: "-2deg" }],
  },
  title: {
    fontFamily: fonts.display,
    fontSize: 56,
    lineHeight: 56,
    textTransform: "uppercase",
    color: colors.text,
    textShadowColor: "rgba(11,13,24,0.55)",
    textShadowOffset: { width: 3, height: 3 },
    textShadowRadius: 0,
  },
  lead: { fontFamily: fonts.body, fontSize: 16, lineHeight: 23, color: "#e6e1f0", maxWidth: 360 },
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
