// Peças visuais compartilhadas pelas telas de arcos.
import { useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View, type StyleProp, type ViewStyle } from "react-native";

import { colors, fonts } from "@/theme/tokens";

import { MAX_SCORE, SCORE_STEP } from "../model";

/** Cor do filler (laranja da retícula do protótipo). */
export const FILLER = "#f0a35e";

export function formatScore(score: number | null | undefined): string {
  if (score == null) return "—";
  return Number.isInteger(score) ? String(score) : score.toFixed(1);
}

export function SolidButton({ label, onPress, disabled }: { label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [ui.solid, (pressed || disabled) && { opacity: 0.6 }]}
    >
      <Text style={ui.solidText}>{label}</Text>
    </Pressable>
  );
}

export function OutlineButton({
  label,
  onPress,
  dashed,
  danger,
  style,
}: {
  label: string;
  onPress: () => void;
  dashed?: boolean;
  danger?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        ui.outline,
        dashed && { borderStyle: "dashed", borderColor: "rgba(243,239,230,0.55)" },
        danger && { borderColor: colors.danger },
        pressed && { opacity: 0.7 },
        style,
      ]}
    >
      <Text style={[ui.outlineText, danger && { color: colors.danger }]}>{label}</Text>
    </Pressable>
  );
}

export function LinkButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [ui.link, pressed && { opacity: 0.7 }]}>
      <Text style={ui.linkText}>{label}</Text>
    </Pressable>
  );
}

/**
 * Nota de 0 a 10, de meio em meio ponto. O primeiro toque começa em 5; abaixo de 0 tira a nota.
 * Grava depois de uma pausa curta, para não mandar uma chamada a cada toque.
 */
export function ScoreStepper({
  label,
  value,
  onCommit,
}: {
  label: string;
  value: number | null;
  onCommit: (score: number | null) => void;
}) {
  const [local, setLocal] = useState(value);
  const [dirty, setDirty] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const shown = dirty ? local : value;

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const change = (delta: number) => {
    const base = shown;
    let next: number | null;
    if (base == null) next = 5;
    else if (base + delta < 0) next = null;
    else next = Math.min(MAX_SCORE, base + delta);
    setLocal(next);
    setDirty(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      setDirty(false);
      onCommit(next);
    }, 600);
  };

  return (
    <View style={ui.stepper} accessibilityLabel={`Nota de ${label}: ${formatScore(shown)}`}>
      <Pressable accessibilityRole="button" accessibilityLabel={`Diminuir nota de ${label}`} onPress={() => change(-SCORE_STEP)} style={ui.stepBtn}>
        <Text style={ui.stepGlyph}>−</Text>
      </Pressable>
      <Text style={[ui.stepValue, shown != null && { color: colors.accent }]}>{formatScore(shown)}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel={`Aumentar nota de ${label}`} onPress={() => change(SCORE_STEP)} style={ui.stepBtn}>
        <Text style={ui.stepGlyph}>+</Text>
      </Pressable>
    </View>
  );
}

/** Campo de episódio com − e + e digitação direta. value null = vazio (só se allowEmpty). */
export function EpisodeField({
  label,
  value,
  onChange,
  min = 1,
  allowEmpty,
  emptyLabel = "…",
}: {
  label: string;
  value: number | null;
  onChange: (v: number | null) => void;
  min?: number;
  allowEmpty?: boolean;
  emptyLabel?: string;
}) {
  const [text, setText] = useState(value == null ? "" : String(value));
  const [focused, setFocused] = useState(false);
  const shown = focused ? text : value == null ? "" : String(value);

  const commit = (raw: string) => {
    const n = parseInt(raw, 10);
    if (Number.isFinite(n)) onChange(Math.max(min, n));
    else if (allowEmpty) onChange(null);
  };

  return (
    <View style={{ flex: 1, gap: 6 }}>
      <Text style={ui.fieldLabel}>{label.toUpperCase()}</Text>
      <View style={ui.epBox}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Diminuir ${label}`}
          onPress={() => value != null && onChange(Math.max(min, value - 1))}
          style={ui.epBtn}
        >
          <Text style={ui.stepGlyph}>−</Text>
        </Pressable>
        <TextInput
          accessibilityLabel={label}
          value={shown}
          placeholder={allowEmpty ? emptyLabel : undefined}
          placeholderTextColor={colors.textMuted}
          keyboardType="number-pad"
          onFocus={() => {
            setText(value == null ? "" : String(value));
            setFocused(true);
          }}
          onChangeText={(t) => {
            const clean = t.replace(/[^0-9]/g, "");
            setText(clean);
            if (clean) commit(clean);
          }}
          onBlur={() => {
            setFocused(false);
            if (!text) commit("");
          }}
          style={ui.epInput}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Aumentar ${label}`}
          onPress={() => onChange(value == null ? min : value + 1)}
          style={ui.epBtn}
        >
          <Text style={ui.stepGlyph}>+</Text>
        </Pressable>
      </View>
    </View>
  );
}

export function Chip({ label, active, onPress }: { label: string; active?: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!active }}
      onPress={onPress}
      style={({ pressed }) => [ui.chip, active && ui.chipActive, pressed && { opacity: 0.7 }]}
    >
      <Text style={[ui.chipText, active && { color: colors.accentText }]} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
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
  link: { alignSelf: "flex-start", minHeight: 44, justifyContent: "center", paddingHorizontal: 2 },
  linkText: { color: colors.accent, fontFamily: fonts.bodyBold, fontSize: 13 },
  stepper: {
    flexDirection: "row",
    alignItems: "center",
    height: 40,
    borderWidth: 2,
    borderColor: "rgba(243,239,230,0.45)",
  },
  stepBtn: { width: 40, height: "100%", alignItems: "center", justifyContent: "center" },
  stepGlyph: { color: colors.text, fontFamily: fonts.bodyBold, fontSize: 20, lineHeight: 22 },
  stepValue: {
    minWidth: 42,
    textAlign: "center",
    color: colors.textMuted,
    fontFamily: fonts.display,
    fontSize: 18,
  },
  fieldLabel: { color: colors.textSoft, fontFamily: fonts.bodyBold, fontSize: 12, letterSpacing: 1 },
  epBox: { flexDirection: "row", height: 46, borderWidth: 2, borderColor: colors.text },
  epBtn: { width: 44, alignItems: "center", justifyContent: "center" },
  epInput: {
    flex: 1,
    minWidth: 0,
    textAlign: "center",
    color: colors.text,
    fontFamily: fonts.display,
    fontSize: 20,
    borderLeftWidth: 2,
    borderRightWidth: 2,
    borderColor: colors.text,
    paddingVertical: 0,
  },
  chip: {
    minHeight: 40,
    maxWidth: 220,
    paddingHorizontal: 12,
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "rgba(243,239,230,0.35)",
  },
  chipActive: { backgroundColor: colors.accent, borderColor: colors.background },
  chipText: { color: colors.text, fontFamily: fonts.bodySemiBold, fontSize: 13 },
});
