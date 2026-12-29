import { Image } from "expo-image";
import { Link } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { useSession } from "@/features/auth/session";
import { colors, fonts } from "@/theme/tokens";

// Início provisório: mostra quem está logado. As telas reais vêm nas próximas features.
export default function Home() {
  const { viewer, signOut } = useSession();
  const avatar = viewer?.avatar?.large ?? viewer?.avatar?.medium;

  return (
    <View style={styles.container}>
      {avatar ? <Image source={avatar} style={styles.avatar} accessibilityIgnoresInvertColors /> : null}
      <Text style={styles.title}>Olá, {viewer?.name ?? "otaku"}</Text>
      <Text style={styles.subtitle}>Login feito com o AniList. As telas vêm a seguir.</Text>
      <Link href="/search" asChild>
        <Pressable
          accessibilityRole="link"
          style={({ pressed }) => [styles.primary, pressed && { opacity: 0.7 }]}
        >
          <Text style={styles.primaryText}>Buscar animes</Text>
        </Pressable>
      </Link>
      <Link href="/lists" asChild>
        <Pressable
          accessibilityRole="link"
          style={({ pressed }) => [styles.primary, { marginTop: 0 }, pressed && { opacity: 0.7 }]}
        >
          <Text style={styles.primaryText}>Minhas listas</Text>
        </Pressable>
      </Link>
      <Link href="/custom-lists" asChild>
        <Pressable
          accessibilityRole="link"
          style={({ pressed }) => [styles.primary, { marginTop: 0 }, pressed && { opacity: 0.7 }]}
        >
          <Text style={styles.primaryText}>Listas personalizadas</Text>
        </Pressable>
      </Link>
      <Link href="/appearance" asChild>
        <Pressable
          accessibilityRole="link"
          style={({ pressed }) => [styles.button, pressed && { opacity: 0.7 }]}
        >
          <Text style={styles.buttonText}>Aparência</Text>
        </Pressable>
      </Link>
      <Pressable
        accessibilityRole="button"
        onPress={signOut}
        style={({ pressed }) => [styles.button, pressed && { opacity: 0.7 }]}
      >
        <Text style={styles.buttonText}>Sair</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.background,
    padding: 24,
    gap: 12,
  },
  avatar: {
    width: 96,
    height: 96,
    borderWidth: 2,
    borderColor: colors.text,
    boxShadow: `4px 4px 0 ${colors.accent}`,
  },
  title: {
    color: colors.text,
    fontFamily: fonts.display,
    fontSize: 36,
    textTransform: "uppercase",
    textAlign: "center",
  },
  subtitle: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 15,
    textAlign: "center",
  },
  primary: {
    marginTop: 12,
    minHeight: 48,
    paddingHorizontal: 24,
    justifyContent: "center",
    backgroundColor: colors.accent,
    borderWidth: 2,
    borderColor: colors.background,
    boxShadow: `3px 3px 0 ${colors.text}`,
  },
  primaryText: {
    color: colors.accentText,
    fontFamily: fonts.display,
    fontSize: 18,
    textTransform: "uppercase",
  },
  button: {
    marginTop: 4,
    minHeight: 48,
    paddingHorizontal: 24,
    justifyContent: "center",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.45)",
  },
  buttonText: {
    color: colors.text,
    fontFamily: fonts.bodySemiBold,
    fontSize: 15,
  },
});
