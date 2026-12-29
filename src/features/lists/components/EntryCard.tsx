import { Image } from "expo-image";
import { memo } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { colors, fonts } from "@/theme/tokens";

import { entryTitle, type ListEntry, type ScoreFormat } from "../api";
import { entryMeta, formatScore } from "../format";

type Props = {
  entry: ListEntry;
  scoreFormat: ScoreFormat;
  onOpen: (entry: ListEntry) => void;
  onPlus: (entry: ListEntry) => void;
  onStart: (entry: ListEntry) => void;
};

export const EntryCard = memo(function EntryCard({ entry, scoreFormat, onOpen, onPlus, onStart }: Props) {
  const title = entryTitle(entry.media);
  const total = entry.media.episodes;
  const meta = entryMeta(entry);
  const score = formatScore(entry.score, scoreFormat);
  const showBar = entry.status !== "PLANNING" && !!total;
  const pct = total ? Math.min(100, Math.round((entry.progress / total) * 100)) : 0;
  const canPlus =
    (entry.status === "CURRENT" || entry.status === "REPEATING" || entry.status === "PAUSED") &&
    (!total || entry.progress < total);
  const cover = entry.media.coverImage;

  return (
    <View style={styles.card}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Editar ${title}. ${meta}. Nota ${score}`}
        onPress={() => onOpen(entry)}
        style={({ pressed }) => [styles.main, pressed && { opacity: 0.75 }]}
      >
        <View style={[styles.cover, { backgroundColor: cover?.color ?? colors.haki }]}>
          {cover?.large || cover?.medium ? (
            <Image
              source={cover.large ?? cover.medium}
              style={StyleSheet.absoluteFill}
              contentFit="cover"
              transition={150}
              accessibilityIgnoresInvertColors
            />
          ) : (
            <Text style={styles.initial}>{title.charAt(0)}</Text>
          )}
        </View>
        <View style={styles.info}>
          {entry.status === "REPEATING" ? <Text style={styles.tag}>REASSISTINDO</Text> : null}
          <Text style={styles.title} numberOfLines={2}>
            {title}
          </Text>
          <Text style={styles.meta}>{meta}</Text>
          {showBar ? (
            <View style={styles.bar}>
              <View style={[styles.barFill, { width: `${pct}%` }]} />
            </View>
          ) : null}
          <Text style={styles.score}>
            Nota <Text style={styles.scoreValue}>{score}</Text>
          </Text>
        </View>
      </Pressable>

      {canPlus ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Mais um episódio de ${title}`}
          onPress={() => onPlus(entry)}
          hitSlop={6}
          style={({ pressed }) => [styles.plus, pressed && { transform: [{ translateX: 2 }, { translateY: 2 }], boxShadow: "1px 1px 0 #f3efe6" }]}
        >
          <Text style={styles.plusText}>+1</Text>
        </Pressable>
      ) : null}
      {entry.status === "PLANNING" ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Começar ${title}`}
          onPress={() => onStart(entry)}
          style={({ pressed }) => [styles.start, pressed && { opacity: 0.7 }]}
        >
          <Text style={styles.startText}>Começar</Text>
        </Pressable>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  card: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 10,
    borderWidth: 2,
    borderColor: colors.text,
    backgroundColor: colors.surface,
    boxShadow: `4px 4px 0 ${colors.haki}`,
  },
  main: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    gap: 12,
  },
  cover: {
    width: 62,
    height: 90,
    borderWidth: 2,
    borderColor: colors.text,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  initial: {
    color: colors.text,
    fontFamily: fonts.display,
    fontSize: 30,
  },
  info: {
    flex: 1,
    minWidth: 0,
    gap: 5,
    paddingTop: 2,
  },
  tag: {
    alignSelf: "flex-start",
    paddingHorizontal: 6,
    paddingVertical: 1,
    backgroundColor: colors.crimson,
    color: colors.text,
    fontFamily: fonts.bodyBold,
    fontSize: 10,
    letterSpacing: 0.8,
  },
  title: {
    color: colors.text,
    fontFamily: fonts.bodySemiBold,
    fontSize: 15,
    lineHeight: 19,
  },
  meta: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 12,
  },
  bar: {
    height: 6,
    backgroundColor: colors.surface2,
    borderWidth: 1,
    borderColor: "rgba(243,239,230,0.35)",
  },
  barFill: {
    height: "100%",
    backgroundColor: colors.crimson,
  },
  score: {
    color: colors.textSoft,
    fontFamily: fonts.body,
    fontSize: 12,
  },
  scoreValue: {
    color: colors.accent,
    fontFamily: fonts.bodyBold,
  },
  plus: {
    width: 52,
    height: 52,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: colors.background,
    backgroundColor: colors.accent,
    alignItems: "center",
    justifyContent: "center",
    boxShadow: `3px 3px 0 ${colors.text}`,
  },
  plusText: {
    color: colors.accentText,
    fontFamily: fonts.display,
    fontSize: 20,
  },
  start: {
    minHeight: 44,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: colors.accent,
    justifyContent: "center",
  },
  startText: {
    color: colors.accent,
    fontFamily: fonts.bodyBold,
    fontSize: 13,
  },
});
