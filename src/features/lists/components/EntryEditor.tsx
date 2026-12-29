import { Modal, Pressable, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { colors, fonts } from "@/theme/tokens";

import { entryTitle, type EntryPatch, type ListEntry, type ListStatus, type ScoreFormat } from "../api";
import { formatScore, scoreScale, statusLabel, stepScore } from "../format";
import type { ListsState } from "../store";
import { Toast } from "./Toast";

const STATUSES: ListStatus[] = ["CURRENT", "PLANNING", "COMPLETED", "PAUSED", "DROPPED", "REPEATING"];

type Props = {
  entry: ListEntry | null;
  scoreFormat: ScoreFormat;
  notice: ListsState["notice"];
  onChange: (entry: ListEntry, patch: EntryPatch, message?: string) => void;
  onProgress: (entry: ListEntry, progress: number) => void;
  onClose: () => void;
};

/** Painel para mudar status, episódios e nota. No celular sobe de baixo; na web fica no centro. */
export function EntryEditor({ entry, scoreFormat, notice, onChange, onProgress, onClose }: Props) {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const wide = width >= 720;
  const scale = scoreScale(scoreFormat);

  return (
    <Modal visible={!!entry} transparent animationType={wide ? "fade" : "slide"} onRequestClose={onClose}>
      <View style={[styles.backdrop, wide ? styles.center : styles.bottom]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Fechar" />
        {entry ? (
          <View
            accessibilityViewIsModal
            style={[styles.sheet, wide ? styles.sheetWide : { paddingBottom: 22 + insets.bottom }]}
          >
            <View style={styles.head}>
              <Text style={styles.title} numberOfLines={2} accessibilityRole="header">
                {entryTitle(entry.media)}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Fechar"
                onPress={onClose}
                style={({ pressed }) => [styles.close, pressed && { opacity: 0.7 }]}
              >
                <Text style={styles.closeText}>×</Text>
              </Pressable>
            </View>

            <View style={styles.group}>
              <Text style={styles.label}>STATUS</Text>
              <View style={styles.grid}>
                {STATUSES.map((s) => {
                  const on = entry.status === s;
                  return (
                    <Pressable
                      key={s}
                      accessibilityRole="button"
                      accessibilityState={{ selected: on }}
                      onPress={() => !on && onChange(entry, { status: s }, `Movido para ${statusLabel(s)}`)}
                      style={({ pressed }) => [styles.statusBtn, on && styles.statusOn, pressed && { opacity: 0.75 }]}
                    >
                      <Text style={[styles.statusText, on && { color: colors.accentText }]}>{statusLabel(s)}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={styles.row}>
              <View style={[styles.group, { flex: 1 }]}>
                <Text style={styles.label}>EPISÓDIOS</Text>
                <Stepper
                  value={entry.media.episodes ? `${entry.progress} de ${entry.media.episodes}` : String(entry.progress)}
                  onDown={() => entry.progress > 0 && onProgress(entry, entry.progress - 1)}
                  onUp={() =>
                    (!entry.media.episodes || entry.progress < entry.media.episodes) &&
                    onProgress(entry, entry.progress + 1)
                  }
                  downLabel="Menos um episódio"
                  upLabel="Mais um episódio"
                />
              </View>
              <View style={[styles.group, { flex: 1 }]}>
                <Text style={styles.label}>NOTA ({scale.label.toUpperCase()})</Text>
                <Stepper
                  value={formatScore(entry.score, scoreFormat)}
                  accent
                  onDown={() => onChange(entry, { score: stepScore(entry.score, scoreFormat, -1) })}
                  onUp={() => onChange(entry, { score: stepScore(entry.score, scoreFormat, 1) })}
                  downLabel="Diminuir nota"
                  upLabel="Aumentar nota"
                />
              </View>
            </View>

            <Text style={styles.hint}>Cada mudança vai para o AniList na hora.</Text>
            <Pressable
              accessibilityRole="button"
              onPress={onClose}
              style={({ pressed }) => [styles.done, pressed && { opacity: 0.8 }]}
            >
              <Text style={styles.doneText}>Pronto</Text>
            </Pressable>
          </View>
        ) : null}
        <Toast notice={notice} />
      </View>
    </Modal>
  );
}

function Stepper({
  value,
  onDown,
  onUp,
  downLabel,
  upLabel,
  accent,
}: {
  value: string;
  onDown: () => void;
  onUp: () => void;
  downLabel: string;
  upLabel: string;
  accent?: boolean;
}) {
  return (
    <View style={styles.stepper}>
      <Pressable accessibilityRole="button" accessibilityLabel={downLabel} onPress={onDown} style={styles.stepBtn}>
        <Text style={styles.stepSign}>−</Text>
      </Pressable>
      <Text style={[styles.stepValue, accent && { color: colors.accent }]} numberOfLines={1}>
        {value}
      </Text>
      <Pressable accessibilityRole="button" accessibilityLabel={upLabel} onPress={onUp} style={styles.stepBtn}>
        <Text style={[styles.stepSign, { color: colors.accent }]}>+</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(10,7,8,0.72)",
  },
  bottom: { justifyContent: "flex-end" },
  center: { justifyContent: "center", alignItems: "center", padding: 24 },
  sheet: {
    backgroundColor: colors.surface,
    borderTopWidth: 2,
    borderColor: colors.text,
    boxShadow: `0 -6px 0 ${colors.crimson}`,
    paddingHorizontal: 18,
    paddingTop: 18,
    gap: 16,
  },
  sheetWide: {
    width: "100%",
    maxWidth: 520,
    borderWidth: 2,
    padding: 22,
    paddingBottom: 22,
    boxShadow: `6px 6px 0 ${colors.crimson}`,
  },
  head: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 12,
  },
  title: {
    flex: 1,
    color: colors.text,
    fontFamily: fonts.display,
    fontSize: 24,
    lineHeight: 28,
    textTransform: "uppercase",
  },
  close: {
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: colors.surface2,
    alignItems: "center",
    justifyContent: "center",
  },
  closeText: { color: colors.text, fontSize: 24, lineHeight: 26 },
  group: { gap: 8 },
  label: {
    color: colors.textMuted,
    fontFamily: fonts.bodyBold,
    fontSize: 11,
    letterSpacing: 1,
  },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  statusBtn: {
    flexBasis: "30%",
    flexGrow: 1,
    minHeight: 44,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: "rgba(243,239,230,0.45)",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 6,
  },
  statusOn: { backgroundColor: colors.accent, borderColor: colors.accent },
  statusText: { color: colors.text, fontFamily: fonts.bodySemiBold, fontSize: 13 },
  row: { flexDirection: "row", gap: 12 },
  stepper: {
    height: 52,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 2,
    borderColor: colors.text,
    borderRadius: 10,
    backgroundColor: colors.background,
  },
  stepBtn: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  stepSign: { color: colors.text, fontSize: 22 },
  stepValue: { flexShrink: 1, color: colors.text, fontFamily: fonts.bodyBold, fontSize: 15 },
  hint: { color: colors.textMuted, fontFamily: fonts.body, fontSize: 12 },
  done: {
    minHeight: 52,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: colors.background,
    backgroundColor: colors.accent,
    alignItems: "center",
    justifyContent: "center",
    boxShadow: `4px 4px 0 ${colors.text}`,
  },
  doneText: { color: colors.accentText, fontFamily: fonts.bodyBold, fontSize: 15 },
});
