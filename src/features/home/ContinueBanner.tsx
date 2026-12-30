// Banner "Continuar assistindo" da Início: o anime de Assistindo que você mexeu por último,
// com o arco atual (quando o anime tem arcos) e o botão de +1 episódio.
import { Image } from "expo-image";
import { router } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";

import type { ArcSummary } from "@/features/arcs/useArcOverview";
import { entryTitle, type ListEntry } from "@/features/lists/api";
import { colors, fonts } from "@/theme/tokens";

type Props = { entry: ListEntry; summary: ArcSummary | null; wide: boolean; onPlus: (entry: ListEntry) => void };

function scoreText(score: number | null) {
  return score == null ? "Sem nota" : `Nota ${String(score).replace(".", ",")}`;
}

export function ContinueBanner({ entry, summary, wide, onPlus }: Props) {
  const title = entryTitle(entry.media);
  const total = entry.media.episodes;
  const next = entry.progress + 1;
  const canPlus = !total || entry.progress < total;
  const cover = entry.media.coverImage;
  const current = summary?.current ?? null;

  let line: string;
  if (current) {
    const of = current.total ? ` de ${current.total}` : "";
    line = `${current.sagaName ? `${current.sagaName} · ` : ""}Arco ${current.arc.name} · episódio ${current.watched}${of} do arco`;
  } else if (summary?.inFiller) {
    line = `Episódios fora dos arcos (filler) · ep ${entry.progress}${total ? ` de ${total}` : ""}`;
  } else {
    line = total ? `Episódio ${entry.progress} de ${total}` : `Episódio ${entry.progress}`;
  }

  const openAnime = () =>
    router.push({ pathname: "/anime/[id]", params: { id: String(entry.mediaId), ...(summary ? { tab: "arcs" } : {}) } });

  const pct = current?.total ? Math.min(100, Math.round((current.watched / current.total) * 100)) : 0;

  return (
    <View style={[styles.banner, { backgroundColor: colors.haki }]} accessibilityLabel={`Continuar assistindo ${title}`}>
      {cover?.large ? (
        <Image
          source={cover.large}
          style={[styles.coverBg, { width: wide ? "45%" : "60%" }]}
          contentFit="cover"
          accessibilityIgnoresInvertColors
        />
      ) : null}
      <View style={styles.shade} />
      <View style={[styles.inner, wide && styles.innerWide]}>
        <View style={{ flex: 1, minWidth: 0, gap: wide ? 12 : 8 }}>
          <Text style={styles.tag}>CONTINUAR ASSISTINDO</Text>
          <Text style={[styles.title, !wide && styles.titleNarrow]} numberOfLines={2} accessibilityRole="header">
            {title}
          </Text>
          <Text style={[styles.line, !wide && { fontSize: 14 }]}>{line}</Text>

          {!wide && current ? (
            <View style={styles.miniBar}>
              <View style={[styles.miniFill, { width: `${pct}%` }]} />
            </View>
          ) : null}

          <View style={styles.actions}>
            {canPlus ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Mais um episódio de ${title}, episódio ${next}`}
                onPress={() => onPlus(entry)}
                style={({ pressed }) => [styles.plus, !wide && { flex: 1 }, pressed && styles.plusPressed]}
              >
                <Text style={styles.plusText}>{wide ? `+1 episódio (${next})` : `+1 ep (${next})`}</Text>
              </Pressable>
            ) : null}
            <Pressable
              accessibilityRole="link"
              onPress={openAnime}
              style={({ pressed }) => [styles.ghost, pressed && { opacity: 0.7 }]}
            >
              <Text style={styles.ghostText}>{summary ? "Ver arcos" : "Abrir"}</Text>
            </Pressable>
          </View>
        </View>

        {wide && summary && (summary.previous || current || summary.next) ? (
          <View style={styles.chips} accessibilityLabel="Arcos">
            {summary.previous ? (
              <View style={[styles.chip, styles.chipPrev]}>
                <Text style={styles.chipKick}>{summary.previous.range}</Text>
                <Text style={styles.chipName} numberOfLines={1}>
                  {summary.previous.arc.name}
                </Text>
                <Text style={styles.chipSub}>{scoreText(summary.previous.score)}</Text>
              </View>
            ) : null}
            {current ? (
              <View style={[styles.chip, styles.chipNow]}>
                <Text style={styles.chipKick}>AGORA</Text>
                <Text style={styles.chipName} numberOfLines={1}>
                  {current.arc.name}
                </Text>
                <View style={styles.chipBar}>
                  <View style={[styles.chipFill, { width: `${pct}%` }]} />
                </View>
                <Text style={[styles.chipSub, { fontSize: 11, marginTop: 4 }]}>{current.range}</Text>
              </View>
            ) : null}
            {summary.next ? (
              <View style={[styles.chip, styles.chipNext]}>
                <Text style={[styles.chipKick, { color: colors.textSoft }]}>PRÓXIMO</Text>
                <Text style={[styles.chipName, { color: colors.text }]} numberOfLines={1}>
                  {summary.next.arc.name}
                </Text>
                <Text style={[styles.chipSub, { color: colors.textSoft }]}>{scoreText(summary.next.score)}</Text>
              </View>
            ) : null}
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    overflow: "hidden",
    borderWidth: 2,
    borderColor: colors.text,
    borderRadius: 14,
    boxShadow: `6px 6px 0 ${colors.crimson}`,
  },
  coverBg: { position: "absolute", top: 0, right: 0, bottom: 0, opacity: 0.45 },
  shade: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(10,7,8,0.35)" },
  inner: { padding: 16, gap: 20 },
  innerWide: { paddingHorizontal: 36, paddingVertical: 32, flexDirection: "row", alignItems: "flex-end", gap: 32 },
  tag: {
    alignSelf: "flex-start",
    backgroundColor: colors.accent,
    color: colors.accentText,
    fontFamily: fonts.bodyBold,
    fontSize: 11,
    letterSpacing: 1.5,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderWidth: 2,
    borderColor: colors.background,
    transform: [{ rotate: "-2deg" }],
  },
  title: {
    color: colors.text,
    fontFamily: fonts.display,
    fontSize: 80,
    lineHeight: 84,
    textTransform: "uppercase",
    textShadowColor: "rgba(10,7,8,0.6)",
    textShadowOffset: { width: 4, height: 4 },
    textShadowRadius: 0,
  },
  titleNarrow: { fontSize: 44, lineHeight: 48 },
  line: { color: colors.text, fontFamily: fonts.bodySemiBold, fontSize: 17 },
  miniBar: { height: 8, backgroundColor: "rgba(243,239,230,0.25)", transform: [{ skewX: "-12deg" }] },
  miniFill: { height: "100%", backgroundColor: colors.accent },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: 12, marginTop: 6 },
  plus: {
    minHeight: 50,
    paddingHorizontal: 22,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 10,
    borderWidth: 2,
    borderColor: colors.background,
    backgroundColor: colors.accent,
    boxShadow: `4px 4px 0 ${colors.background}`,
  },
  plusPressed: { transform: [{ translateX: 2 }, { translateY: 2 }], boxShadow: `2px 2px 0 ${colors.background}` },
  plusText: { color: colors.accentText, fontFamily: fonts.bodyBold, fontSize: 16 },
  ghost: {
    minHeight: 50,
    paddingHorizontal: 20,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.5)",
    backgroundColor: "rgba(10,7,8,0.55)",
  },
  ghostText: { color: colors.text, fontFamily: fonts.bodySemiBold, fontSize: 15 },
  chips: { flexBasis: 470, flexShrink: 1, flexDirection: "row", alignItems: "flex-end", gap: 10 },
  chip: { flex: 1, minWidth: 0, paddingHorizontal: 14, paddingVertical: 12, borderWidth: 2, transform: [{ skewX: "-6deg" }] },
  chipPrev: { backgroundColor: colors.text, borderColor: colors.background },
  chipNow: {
    flex: 1.3,
    backgroundColor: colors.accent,
    borderColor: colors.background,
    transform: [{ skewX: "-6deg" }, { translateY: -10 }],
    boxShadow: `4px 4px 0 ${colors.background}`,
  },
  chipNext: { backgroundColor: "rgba(10,7,8,0.6)", borderColor: "rgba(243,239,230,0.6)", borderStyle: "dashed" },
  chipKick: { color: "#3d3234", fontFamily: fonts.bodyBold, fontSize: 11, letterSpacing: 1 },
  chipName: { color: colors.background, fontFamily: fonts.display, fontSize: 20, textTransform: "uppercase" },
  chipSub: { color: colors.background, fontFamily: fonts.bodyBold, fontSize: 13 },
  chipBar: { height: 6, marginTop: 6, backgroundColor: "rgba(10,7,8,0.2)" },
  chipFill: { height: "100%", backgroundColor: colors.background },
});
