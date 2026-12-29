import { reloadAppAsync } from "expo";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { accentId, colors, fonts } from "@/theme/tokens";

import { ACCENTS, findAccent } from "../accents";
import { saveAccentId } from "../storage";

// Tela Aparência: escolher a cor de destaque do app.
// Os estilos das telas são montados quando o app abre, então aplicar a cor recarrega o app.
export function AppearanceScreen() {
  const [selected, setSelected] = useState(accentId);
  const [applying, setApplying] = useState(false);
  const pick = findAccent(selected);
  const changed = selected !== accentId;

  async function apply() {
    setApplying(true);
    try {
      saveAccentId(selected);
      await reloadAppAsync("Cor de destaque alterada");
    } catch {
      setApplying(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.titleRow}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Voltar"
            onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))}
            style={({ pressed }) => [styles.iconBtn, pressed && { opacity: 0.7 }]}
          >
            <Text style={styles.backText}>‹</Text>
          </Pressable>
          <Text style={styles.title} accessibilityRole="header">
            Aparência
          </Text>
        </View>

        <Text style={styles.section}>Cor de destaque</Text>
        <View style={styles.swatches} accessibilityRole="radiogroup">
          {ACCENTS.map((a) => {
            const active = a.id === selected;
            return (
              <Pressable
                key={a.id}
                accessibilityRole="radio"
                accessibilityLabel={a.name}
                accessibilityState={{ checked: active }}
                onPress={() => setSelected(a.id)}
                style={({ pressed }) => [styles.swatch, active && styles.swatchActive, pressed && { opacity: 0.8 }]}
              >
                <View style={[styles.dot, { backgroundColor: a.color }]}>
                  {active ? <Text style={[styles.check, { color: a.text }]}>✓</Text> : null}
                </View>
                <Text style={[styles.swatchName, active && { color: colors.text }]}>{a.name}</Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={styles.section}>Prévia</Text>
        <View style={[styles.preview, { boxShadow: `4px 4px 0 ${pick.color}` }]}>
          <Text style={[styles.previewKicker, { color: pick.color }]}>Assistindo · Ep. 45</Text>
          <Text style={styles.previewTitle}>Arco de Marineford</Text>
          <View style={styles.bar}>
            <View style={[styles.barFill, { backgroundColor: pick.color }]} />
          </View>
          <View style={[styles.previewButton, { backgroundColor: pick.color }]}>
            <Text style={[styles.previewButtonText, { color: pick.text }]}>+1 episódio</Text>
          </View>
        </View>

        <Pressable
          accessibilityRole="button"
          disabled={!changed || applying}
          onPress={apply}
          style={({ pressed }) => [
            styles.apply,
            { backgroundColor: pick.color },
            (!changed || applying) && { opacity: 0.45 },
            pressed && { transform: [{ translateX: 2 }, { translateY: 2 }] },
          ]}
        >
          <Text style={[styles.applyText, { color: pick.text }]}>
            {applying ? "Aplicando…" : changed ? "Aplicar cor" : "Cor em uso"}
          </Text>
        </Pressable>
        <Text style={styles.note}>A cor fica salva neste aparelho. Ao aplicar, o app recarrega.</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { width: "100%", maxWidth: 640, alignSelf: "center", padding: 20, paddingBottom: 48, gap: 14 },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 8 },
  iconBtn: { width: 44, height: 44, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  backText: { color: colors.text, fontSize: 34, lineHeight: 36, marginTop: -4 },
  title: { color: colors.text, fontFamily: fonts.display, fontSize: 40, lineHeight: 44, textTransform: "uppercase" },
  section: {
    color: colors.textMuted,
    fontFamily: fonts.bodySemiBold,
    fontSize: 13,
    letterSpacing: 1,
    textTransform: "uppercase",
    marginTop: 8,
  },
  swatches: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  swatch: {
    width: 84,
    paddingVertical: 10,
    alignItems: "center",
    gap: 8,
    borderWidth: 2,
    borderColor: "transparent",
    backgroundColor: colors.surface,
  },
  swatchActive: { borderColor: colors.text },
  dot: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  check: { fontFamily: fonts.bodyBold, fontSize: 20 },
  swatchName: { color: colors.textMuted, fontFamily: fonts.bodyMedium, fontSize: 13 },
  preview: { backgroundColor: colors.surface, borderWidth: 2, borderColor: colors.text, padding: 16, gap: 10 },
  previewKicker: { fontFamily: fonts.bodyBold, fontSize: 12, textTransform: "uppercase", letterSpacing: 1 },
  previewTitle: { color: colors.text, fontFamily: fonts.display, fontSize: 26, textTransform: "uppercase" },
  bar: { height: 6, backgroundColor: colors.surface2 },
  barFill: { width: "40%", height: 6 },
  previewButton: { alignSelf: "flex-start", paddingHorizontal: 16, paddingVertical: 10 },
  previewButtonText: { fontFamily: fonts.bodyBold, fontSize: 15 },
  apply: {
    marginTop: 12,
    minHeight: 52,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: colors.background,
    boxShadow: `3px 3px 0 ${colors.text}`,
  },
  applyText: { fontFamily: fonts.display, fontSize: 18, textTransform: "uppercase" },
  note: { color: colors.textMuted, fontFamily: fonts.body, fontSize: 13, textAlign: "center" },
});
