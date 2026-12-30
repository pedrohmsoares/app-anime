// Perfil: quem está logado e o resto das features (listas personalizadas, resenhas, aparência, sair).
// No celular abre pela barra de baixo; no site o mesmo conteúdo fica no menu do avatar.
import { Image } from "expo-image";
import { router, type Href } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useSession } from "@/features/auth/session";
import { colors, fonts } from "@/theme/tokens";

const LINKS: { href: Href; title: string; hint: string; kanji: string }[] = [
  { href: "/custom-lists", title: "Listas personalizadas", hint: "Rankings e coleções do seu jeito", kanji: "選" },
  { href: "/reviews", title: "Minhas resenhas", hint: "Críticas, notas por critério e spoilers", kanji: "評" },
  { href: "/appearance", title: "Aparência", hint: "Cor de destaque do app", kanji: "色" },
];

export function ProfileScreen() {
  const { viewer, signOut } = useSession();
  const insets = useSafeAreaInsets();
  const avatar = viewer?.avatar?.large ?? viewer?.avatar?.medium;

  return (
    <ScrollView style={styles.screen} contentContainerStyle={[styles.content, { paddingTop: insets.top + 24 }]}>
      <View style={styles.header}>
        <View style={styles.avatar}>
          {avatar ? (
            <Image source={avatar} style={StyleSheet.absoluteFill} accessibilityIgnoresInvertColors />
          ) : (
            <Text style={styles.avatarLetter}>{(viewer?.name ?? "?").charAt(0).toUpperCase()}</Text>
          )}
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={styles.kicker}>CONTA DO ANILIST</Text>
          <Text style={styles.name} numberOfLines={2} accessibilityRole="header">
            {viewer?.name ?? "Perfil"}
          </Text>
        </View>
      </View>

      <View style={{ gap: 14 }}>
        {LINKS.map((l) => (
          <Pressable
            key={l.title}
            accessibilityRole="link"
            accessibilityLabel={l.title}
            onPress={() => router.push(l.href)}
            style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
          >
            <Text style={styles.cardKanji}>{l.kanji}</Text>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={styles.cardTitle}>{l.title}</Text>
              <Text style={styles.cardHint}>{l.hint}</Text>
            </View>
            <Text style={styles.cardArrow}>›</Text>
          </Pressable>
        ))}
      </View>

      <Pressable
        accessibilityRole="button"
        onPress={signOut}
        style={({ pressed }) => [styles.signOut, pressed && { opacity: 0.7 }]}
      >
        <Text style={styles.signOutText}>Sair</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { width: "100%", maxWidth: 560, alignSelf: "center", paddingHorizontal: 18, paddingBottom: 32, gap: 28 },
  header: { flexDirection: "row", alignItems: "center", gap: 16 },
  avatar: {
    width: 72,
    height: 72,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: colors.text,
    backgroundColor: colors.haki,
    boxShadow: `4px 4px 0 ${colors.accent}`,
  },
  avatarLetter: { color: colors.text, fontFamily: fonts.display, fontSize: 30 },
  kicker: { color: colors.crimson, fontFamily: fonts.bodyBold, fontSize: 11, letterSpacing: 1.5 },
  name: { color: colors.text, fontFamily: fonts.display, fontSize: 30, lineHeight: 36, textTransform: "uppercase" },
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    minHeight: 76,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.text,
    boxShadow: `4px 4px 0 ${colors.crimson}`,
  },
  cardPressed: { transform: [{ translateX: 2 }, { translateY: 2 }], boxShadow: `2px 2px 0 ${colors.crimson}` },
  cardKanji: { color: colors.accent, fontFamily: fonts.bodyBold, fontSize: 26, width: 34, textAlign: "center" },
  cardTitle: { color: colors.text, fontFamily: fonts.display, fontSize: 18, textTransform: "uppercase" },
  cardHint: { color: colors.textMuted, fontFamily: fonts.body, fontSize: 13 },
  cardArrow: { color: colors.accent, fontFamily: fonts.bodyBold, fontSize: 26 },
  signOut: {
    alignSelf: "center",
    minHeight: 48,
    paddingHorizontal: 28,
    justifyContent: "center",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.45)",
  },
  signOutText: { color: colors.danger, fontFamily: fonts.bodySemiBold, fontSize: 15 },
});
