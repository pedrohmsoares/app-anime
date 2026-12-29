import { Image } from "expo-image";
import { router, type Href } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useSession } from "@/features/auth/session";
import { colors, fonts } from "@/theme/tokens";

type Shortcut = { href: Href; title: string; hint: string; kanji: string };

// Atalhos para as features. Arcos e resenhas de cada anime ficam na página do anime.
const SHORTCUTS: Shortcut[] = [
  { href: "/search", title: "Buscar animes", hint: "Em alta agora, busca e página do anime com os arcos", kanji: "探" },
  { href: "/lists", title: "Minhas listas", hint: "Assistindo, completos, planejados e mais", kanji: "録" },
  { href: "/custom-lists", title: "Listas personalizadas", hint: "Rankings e coleções do seu jeito", kanji: "選" },
  { href: "/reviews", title: "Minhas resenhas", hint: "Críticas, notas por critério e spoilers", kanji: "評" },
];

// Obs.: não usar <Link asChild> com style em função no Pressable: no web o style some.
export default function Home() {
  const { viewer, signOut } = useSession();
  const insets = useSafeAreaInsets();
  const avatar = viewer?.avatar?.large ?? viewer?.avatar?.medium;

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + 32, paddingBottom: insets.bottom + 32 }]}
    >
      <View style={styles.header}>
        {avatar ? <Image source={avatar} style={styles.avatar} accessibilityIgnoresInvertColors /> : null}
        <View style={styles.headerText}>
          <Text style={styles.kicker}>アニメ記録</Text>
          <Text style={styles.title} numberOfLines={2}>
            Olá, {viewer?.name ?? "otaku"}
          </Text>
        </View>
      </View>

      <View style={styles.grid}>
        {SHORTCUTS.map((s) => (
          <Pressable
            key={s.title}
            accessibilityRole="link"
            accessibilityLabel={s.title}
            onPress={() => router.push(s.href)}
            style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
          >
            <Text style={styles.cardKanji}>{s.kanji}</Text>
            <View style={styles.cardBody}>
              <Text style={styles.cardTitle}>{s.title}</Text>
              <Text style={styles.cardHint}>{s.hint}</Text>
            </View>
            <Text style={styles.cardArrow}>›</Text>
          </Pressable>
        ))}
      </View>

      <View style={styles.footer}>
        <Pressable
          accessibilityRole="link"
          onPress={() => router.push("/appearance")}
          style={({ pressed }) => [styles.button, pressed && { opacity: 0.7 }]}
        >
          <Text style={styles.buttonText}>Aparência</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={signOut}
          style={({ pressed }) => [styles.button, pressed && { opacity: 0.7 }]}
        >
          <Text style={styles.buttonText}>Sair</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: {
    flexGrow: 1,
    width: "100%",
    maxWidth: 560,
    alignSelf: "center",
    paddingHorizontal: 20,
    gap: 28,
  },
  header: { flexDirection: "row", alignItems: "center", gap: 16 },
  headerText: { flex: 1 },
  avatar: {
    width: 72,
    height: 72,
    borderWidth: 2,
    borderColor: colors.text,
    boxShadow: `4px 4px 0 ${colors.accent}`,
  },
  kicker: { color: colors.crimson, fontFamily: fonts.bodyBold, fontSize: 13, letterSpacing: 2 },
  title: {
    color: colors.text,
    fontFamily: fonts.display,
    fontSize: 32,
    lineHeight: 38,
    textTransform: "uppercase",
  },
  grid: { gap: 14 },
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    minHeight: 84,
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.text,
    borderLeftWidth: 6,
    borderLeftColor: colors.crimson,
    boxShadow: `4px 4px 0 ${colors.accent}`,
  },
  cardPressed: { transform: [{ translateX: 2 }, { translateY: 2 }], boxShadow: `2px 2px 0 ${colors.accent}` },
  cardKanji: { color: colors.accent, fontFamily: fonts.bodyBold, fontSize: 30, width: 38, textAlign: "center" },
  cardBody: { flex: 1, gap: 2 },
  cardTitle: { color: colors.text, fontFamily: fonts.display, fontSize: 20, textTransform: "uppercase" },
  cardHint: { color: colors.textMuted, fontFamily: fonts.body, fontSize: 13 },
  cardArrow: { color: colors.accent, fontFamily: fonts.bodyBold, fontSize: 28 },
  footer: { flexDirection: "row", justifyContent: "center", gap: 12, marginTop: "auto" },
  button: {
    minHeight: 48,
    paddingHorizontal: 24,
    justifyContent: "center",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.45)",
  },
  buttonText: { color: colors.text, fontFamily: fonts.bodySemiBold, fontSize: 15 },
});
