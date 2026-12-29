// Peças visuais das telas de resenha (visual Híbrido: bordas de painel, sombra vermelha, destaque dourado).
import { router, type Href } from "expo-router";
import type { ReactNode } from "react";
import { Alert, Platform, Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { colors, fonts } from "@/theme/tokens";

import { MAX_SCORE, SCORE_STEP, formatScore } from "../model";

export function Button({
  label,
  onPress,
  variant = "solid",
  disabled,
  style,
}: {
  label: string;
  onPress: () => void;
  variant?: "solid" | "outline" | "danger" | "link";
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const v = variant === "solid" ? ui.solid : variant === "link" ? ui.link : ui.outline;
  const t =
    variant === "solid" ? ui.solidText : variant === "link" ? ui.linkText : variant === "danger" ? ui.dangerText : ui.outlineText;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [v, variant === "danger" && { borderColor: colors.danger }, (pressed || disabled) && { opacity: 0.6 }, style]}
    >
      <Text style={t}>{label}</Text>
    </Pressable>
  );
}

/** Selo dourado com a nota, como um carimbo na página. */
export function ScoreStamp({ score, size = 64 }: { score: number | null; size?: number }) {
  return (
    <View
      accessibilityLabel={score == null ? "Sem nota" : `Nota ${formatScore(score)} de 10`}
      style={[ui.stamp, { width: size, height: size }, score == null && { backgroundColor: colors.surface2 }]}
    >
      <Text style={[ui.stampValue, { fontSize: size * 0.42 }, score == null && { color: colors.textMuted }]}>
        {formatScore(score)}
      </Text>
      <Text style={[ui.stampOf, score == null && { color: colors.textMuted }]}>/10</Text>
    </View>
  );
}

/** Nota de 0 a 10 de meio em meio ponto. O primeiro toque começa em 5; abaixo de 0 tira a nota. */
export function ScorePicker({
  label,
  value,
  onChange,
  compact,
}: {
  label: string;
  value: number | null;
  onChange: (v: number | null) => void;
  compact?: boolean;
}) {
  const change = (delta: number) => {
    if (value == null) return onChange(5);
    const next = value + delta;
    onChange(next < 0 ? null : Math.min(MAX_SCORE, next));
  };
  return (
    <View style={[ui.picker, compact && { height: 40 }]} accessibilityLabel={`${label}: ${formatScore(value)}`}>
      <Pressable accessibilityRole="button" accessibilityLabel={`Diminuir ${label}`} onPress={() => change(-SCORE_STEP)} style={ui.pickBtn}>
        <Text style={ui.glyph}>−</Text>
      </Pressable>
      <Text style={[ui.pickValue, compact && { fontSize: 18 }, value != null && { color: colors.accent }]}>{formatScore(value)}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel={`Aumentar ${label}`} onPress={() => change(SCORE_STEP)} style={ui.pickBtn}>
        <Text style={ui.glyph}>+</Text>
      </Pressable>
    </View>
  );
}

export function Toggle({ label, value, onChange, hint }: { label: string; value: boolean; onChange: (v: boolean) => void; hint?: string }) {
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      onPress={() => onChange(!value)}
      style={({ pressed }) => [ui.toggleRow, pressed && { opacity: 0.7 }]}
    >
      <View style={[ui.box, value && ui.boxOn]}>{value ? <Text style={ui.check}>✓</Text> : null}</View>
      <View style={{ flex: 1 }}>
        <Text style={ui.toggleLabel}>{label}</Text>
        {hint ? <Text style={ui.muted}>{hint}</Text> : null}
      </View>
    </Pressable>
  );
}

export function Tag({ label, tone = "muted" }: { label: string; tone?: "muted" | "accent" | "crimson" }) {
  const color = tone === "accent" ? colors.accent : tone === "crimson" ? colors.crimson : "rgba(243,239,230,0.45)";
  return (
    <View style={[ui.tag, { borderColor: color }]}>
      <Text style={[ui.tagText, { color: tone === "muted" ? colors.textMuted : color }]}>{label.toUpperCase()}</Text>
    </View>
  );
}

/** Barra de topo com botão de voltar. */
export function TopBar({ title, fallback, right }: { title: string; fallback: Href; right?: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[ui.topBar, { paddingTop: insets.top + 8 }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Voltar"
        onPress={() => (router.canGoBack() ? router.back() : router.replace(fallback))}
        style={({ pressed }) => [ui.back, pressed && { opacity: 0.6 }]}
      >
        <Text style={ui.backGlyph}>‹</Text>
      </Pressable>
      <Text style={ui.topTitle} numberOfLines={1}>
        {title}
      </Text>
      {right}
    </View>
  );
}

/** Pergunta antes de uma ação destrutiva. Na web usa o confirm do navegador. */
export function confirmAction(title: string, message: string, confirmLabel: string): Promise<boolean> {
  if (Platform.OS === "web") return Promise.resolve(globalThis.confirm?.(`${title}\n\n${message}`) ?? false);
  return new Promise((resolve) =>
    Alert.alert(title, message, [
      { text: "Cancelar", style: "cancel", onPress: () => resolve(false) },
      { text: confirmLabel, style: "destructive", onPress: () => resolve(true) },
    ]),
  );
}

export const ui = StyleSheet.create({
  solid: {
    minHeight: 44,
    paddingHorizontal: 16,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: colors.accent,
    borderWidth: 2,
    borderColor: colors.background,
    boxShadow: `2px 2px 0 ${colors.text}`,
  },
  solidText: { color: colors.accentText, fontFamily: fonts.bodyBold, fontSize: 14 },
  outline: {
    minHeight: 44,
    paddingHorizontal: 14,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: colors.text,
  },
  outlineText: { color: colors.text, fontFamily: fonts.bodyBold, fontSize: 13 },
  dangerText: { color: colors.danger, fontFamily: fonts.bodyBold, fontSize: 13 },
  link: { minHeight: 44, justifyContent: "center", paddingHorizontal: 4 },
  linkText: { color: colors.accent, fontFamily: fonts.bodyBold, fontSize: 13 },
  stamp: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.accent,
    borderWidth: 2,
    borderColor: colors.background,
    boxShadow: `3px 3px 0 ${colors.crimson}`,
    transform: [{ rotate: "-4deg" }],
  },
  stampValue: { color: colors.accentText, fontFamily: fonts.display, lineHeight: undefined },
  stampOf: { color: colors.accentText, fontFamily: fonts.bodyBold, fontSize: 10, marginTop: -4 },
  picker: { flexDirection: "row", alignItems: "center", height: 46, borderWidth: 2, borderColor: "rgba(243,239,230,0.45)" },
  pickBtn: { width: 44, height: "100%", alignItems: "center", justifyContent: "center" },
  glyph: { color: colors.text, fontFamily: fonts.bodyBold, fontSize: 20, lineHeight: 22 },
  pickValue: { minWidth: 48, textAlign: "center", color: colors.textMuted, fontFamily: fonts.display, fontSize: 22 },
  toggleRow: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 48 },
  box: { width: 24, height: 24, borderWidth: 2, borderColor: colors.text, alignItems: "center", justifyContent: "center" },
  boxOn: { backgroundColor: colors.accent, borderColor: colors.accent },
  check: { color: colors.accentText, fontFamily: fonts.bodyBold, fontSize: 14, lineHeight: 16 },
  toggleLabel: { color: colors.text, fontFamily: fonts.bodySemiBold, fontSize: 15 },
  muted: { color: colors.textMuted, fontFamily: fonts.body, fontSize: 12 },
  tag: { borderWidth: 1, paddingHorizontal: 6, paddingVertical: 2, alignSelf: "flex-start" },
  tagText: { fontFamily: fonts.bodyBold, fontSize: 10, letterSpacing: 1 },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    paddingBottom: 8,
    backgroundColor: colors.background,
    borderBottomWidth: 2,
    borderBottomColor: colors.crimson,
  },
  back: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  backGlyph: { color: colors.text, fontSize: 34, lineHeight: 36, fontFamily: fonts.body },
  topTitle: { flex: 1, color: colors.text, fontFamily: fonts.display, fontSize: 20, textTransform: "uppercase" },
});
