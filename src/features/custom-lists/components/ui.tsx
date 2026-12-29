// Peças visuais das telas de listas personalizadas (paleta Haki: preto, vermelho e dourado).
import { Image } from "expo-image";
import { router } from "expo-router";
import { useState, type ReactNode } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Switch, Text, TextInput, View } from "react-native";

import { colors, fonts } from "@/theme/tokens";

import { LIMITS, type CustomListSummary, type ListInput } from "../model";

export function goBack(fallback: "/" | "/custom-lists" = "/") {
  if (router.canGoBack()) router.back();
  else router.replace(fallback);
}

export function ScreenHeader({ title, onBack, right }: { title: string; onBack: () => void; right?: ReactNode }) {
  return (
    <View style={ui.titleRow}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Voltar"
        onPress={onBack}
        style={({ pressed }) => [ui.back, pressed && { opacity: 0.7 }]}
      >
        <Text style={ui.backText}>‹</Text>
      </Pressable>
      <Text style={ui.title} accessibilityRole="header" numberOfLines={2}>
        {title}
      </Text>
      {right}
    </View>
  );
}

export function Button({
  label,
  onPress,
  variant = "solid",
  disabled,
  busy,
  accessibilityLabel,
}: {
  label: string;
  onPress: () => void;
  variant?: "solid" | "outline" | "danger" | "ghost";
  disabled?: boolean;
  busy?: boolean;
  accessibilityLabel?: string;
}) {
  const off = disabled || busy;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: !!off, busy: !!busy }}
      disabled={off}
      onPress={onPress}
      style={({ pressed }) => [
        ui.btn,
        variant === "solid" && ui.btnSolid,
        variant === "outline" && ui.btnOutline,
        variant === "danger" && ui.btnDanger,
        variant === "ghost" && ui.btnGhost,
        (pressed || off) && { opacity: 0.6 },
      ]}
    >
      {busy ? (
        <ActivityIndicator color={variant === "solid" ? colors.accentText : colors.text} />
      ) : (
        <Text
          style={[
            ui.btnText,
            variant === "solid" && { color: colors.accentText },
            variant === "danger" && { color: colors.danger },
            variant === "ghost" && { color: colors.accent },
          ]}
        >
          {label}
        </Text>
      )}
    </Pressable>
  );
}

export function ErrorBox({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <View style={ui.errorBox} accessibilityRole="alert">
      <Text style={ui.errorText}>{message}</Text>
      {onRetry ? <Button label="Tentar de novo" variant="outline" onPress={onRetry} /> : null}
    </View>
  );
}

/** Formulário de criar ou editar lista. */
export function ListForm({
  initial,
  submitLabel,
  onSubmit,
  onCancel,
}: {
  initial?: ListInput;
  submitLabel: string;
  onSubmit: (input: ListInput) => Promise<void>;
  onCancel: () => void;
}) {
  const [name, setName] = useState(initial?.name ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [isRanked, setIsRanked] = useState(initial?.isRanked ?? false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    if (!name.trim()) {
      setError("Dê um nome para a lista.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await onSubmit({ name: name.trim(), description: description.trim() || null, isRanked });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não deu para salvar.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={ui.form}>
      <Text style={ui.label}>NOME</Text>
      <TextInput
        value={name}
        onChangeText={setName}
        maxLength={LIMITS.name}
        placeholder="Ex.: Top 10 de todos os tempos"
        placeholderTextColor={colors.textMuted}
        accessibilityLabel="Nome da lista"
        autoFocus={!initial}
        style={ui.input}
      />
      <Text style={ui.label}>DESCRIÇÃO (OPCIONAL)</Text>
      <TextInput
        value={description}
        onChangeText={setDescription}
        maxLength={LIMITS.description}
        placeholder="Do que é essa lista?"
        placeholderTextColor={colors.textMuted}
        accessibilityLabel="Descrição da lista"
        multiline
        style={[ui.input, ui.inputMulti]}
      />
      <View style={ui.switchRow}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={ui.switchTitle}>Ranqueada</Text>
          <Text style={ui.switchHint}>A ordem importa e cada anime mostra a posição: #1, #2…</Text>
        </View>
        <Switch
          value={isRanked}
          onValueChange={setIsRanked}
          accessibilityLabel="Lista ranqueada"
          trackColor={{ false: colors.surface2, true: colors.crimson }}
          thumbColor={isRanked ? colors.accent : colors.textMuted}
          // Na web o react-native-web usa activeThumbColor para a bolinha ligada.
          {...({ activeThumbColor: colors.accent } as object)}
        />
      </View>
      {error ? <Text style={ui.formError}>{error}</Text> : null}
      <View style={ui.formActions}>
        <Button label="Cancelar" variant="outline" onPress={onCancel} disabled={busy} />
        <Button label={submitLabel} onPress={submit} busy={busy} />
      </View>
    </View>
  );
}

/** Capa pequena no estilo Haki. Sem imagem, mostra a inicial sobre a cor da capa. */
export function Cover({
  uri,
  title,
  color,
  width,
}: {
  uri: string | null;
  title: string;
  color: string | null;
  width: number;
}) {
  return (
    <View style={[ui.cover, { width, backgroundColor: color ?? colors.haki }]}>
      {uri ? (
        <Image source={uri} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} accessibilityIgnoresInvertColors />
      ) : (
        <Text style={ui.coverInitial}>{title.charAt(0)}</Text>
      )}
    </View>
  );
}

/** Mosaico 2×2 com as primeiras capas da lista. */
export function Mosaic({ covers }: { covers: CustomListSummary["covers"] }) {
  const cells = Array.from({ length: 4 }, (_, i) => covers[i] ?? null);
  return (
    <View style={ui.mosaic}>
      {cells.map((c, i) => (
        <View key={i} style={[ui.mosaicCell, { backgroundColor: c?.color ?? (i % 2 ? colors.surface2 : colors.haki) }]}>
          {c?.url ? (
            <Image source={c.url} style={StyleSheet.absoluteFill} contentFit="cover" accessibilityIgnoresInvertColors />
          ) : null}
        </View>
      ))}
    </View>
  );
}

export const ui = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: {
    width: "100%",
    maxWidth: 900,
    alignSelf: "center",
    paddingHorizontal: 18,
    paddingBottom: 40,
  },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingTop: 18 },
  back: {
    width: 44,
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.3)",
    alignItems: "center",
    justifyContent: "center",
  },
  backText: { color: colors.text, fontSize: 28, lineHeight: 30 },
  title: {
    flex: 1,
    color: colors.text,
    fontFamily: fonts.display,
    fontSize: 34,
    lineHeight: 40,
    textTransform: "uppercase",
  },
  btn: {
    minHeight: 44,
    paddingHorizontal: 16,
    justifyContent: "center",
    alignItems: "center",
  },
  btnSolid: {
    backgroundColor: colors.accent,
    borderWidth: 2,
    borderColor: colors.background,
    boxShadow: `3px 3px 0 ${colors.text}`,
  },
  btnOutline: { borderWidth: 2, borderColor: colors.text },
  btnDanger: { borderWidth: 2, borderColor: colors.danger },
  btnGhost: { paddingHorizontal: 8 },
  btnText: { color: colors.text, fontFamily: fonts.bodyBold, fontSize: 14 },
  errorBox: {
    gap: 10,
    padding: 14,
    borderWidth: 2,
    borderColor: colors.danger,
    backgroundColor: colors.surface,
    alignItems: "flex-start",
  },
  errorText: { color: colors.text, fontFamily: fonts.bodyMedium, fontSize: 14 },
  form: {
    gap: 8,
    padding: 16,
    borderWidth: 2,
    borderColor: colors.text,
    backgroundColor: colors.surface,
    boxShadow: `4px 4px 0 ${colors.crimson}`,
  },
  label: { color: colors.textSoft, fontFamily: fonts.bodyBold, fontSize: 12, letterSpacing: 1, marginTop: 4 },
  input: {
    minHeight: 48,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 2,
    borderColor: "rgba(243,239,230,0.45)",
    color: colors.text,
    fontFamily: fonts.bodyMedium,
    fontSize: 16,
    backgroundColor: colors.background,
  },
  inputMulti: { minHeight: 80, textAlignVertical: "top" },
  switchRow: { flexDirection: "row", alignItems: "center", gap: 12, marginTop: 8 },
  switchTitle: { color: colors.text, fontFamily: fonts.bodySemiBold, fontSize: 15 },
  switchHint: { color: colors.textMuted, fontFamily: fonts.body, fontSize: 13 },
  formError: { color: colors.danger, fontFamily: fonts.bodyMedium, fontSize: 14 },
  formActions: { flexDirection: "row", justifyContent: "flex-end", gap: 10, marginTop: 8 },
  cover: {
    aspectRatio: 2 / 3,
    borderWidth: 2,
    borderColor: colors.text,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
    boxShadow: `3px 3px 0 ${colors.crimson}`,
  },
  coverInitial: { color: colors.text, fontFamily: fonts.display, fontSize: 24 },
  mosaic: {
    width: 88,
    aspectRatio: 1,
    flexDirection: "row",
    flexWrap: "wrap",
    borderWidth: 2,
    borderColor: colors.text,
    overflow: "hidden",
    boxShadow: `3px 3px 0 ${colors.crimson}`,
  },
  mosaicCell: { width: "50%", height: "50%", overflow: "hidden" },
});
