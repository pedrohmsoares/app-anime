import { StyleSheet, Text, View } from "react-native";

import { colors } from "@/theme/tokens";

export default function Home() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>App Anime</Text>
      <Text style={styles.subtitle}>Fundação pronta. As telas vêm a seguir.</Text>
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
  },
  title: {
    color: colors.text,
    fontSize: 32,
    fontWeight: "800",
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: 16,
    marginTop: 8,
    textAlign: "center",
  },
});
