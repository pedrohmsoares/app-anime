// Tela Arcos (barra de navegação): todos os animes com arcos e em que arco você está em cada um.
import { router } from "expo-router";
import { useMemo } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useLists } from "@/features/lists/store";
import { colors, fonts } from "@/theme/tokens";

import { useArcOverview, type ArcSummary } from "../useArcOverview";

export function ArcsOverviewScreen() {
  const { entries } = useLists();
  const live = useMemo(() => {
    if (!entries.length) return undefined;
    const out: Record<number, number> = {};
    for (const e of entries) out[e.mediaId] = e.progress;
    return out;
  }, [entries]);
  const { loading, error, summaries, reload } = useArcOverview(live);

  // Em andamento primeiro, depois os que ainda não começaram, por último os terminados.
  const rank = (s: ArcSummary) => (s.current && s.current.watched > 0 ? 0 : s.finished ? 2 : 1);
  const sorted = [...summaries].sort((a, b) => rank(a) - rank(b) || a.map.title.localeCompare(b.map.title));

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={{ gap: 6 }}>
          <Text style={styles.title} accessibilityRole="header">
            Arcos
          </Text>
          <Text style={styles.sub}>Em que arco você está em cada anime. Os arcos são criados na página do anime.</Text>
        </View>

        {loading && !summaries.length ? <ActivityIndicator color={colors.accent} size="large" style={{ marginTop: 24 }} /> : null}

        {error && !summaries.length ? (
          <View style={styles.message}>
            <Text style={styles.messageTitle}>Não deu para carregar os arcos</Text>
            <Text style={styles.sub}>{error}</Text>
            <Pressable accessibilityRole="button" onPress={() => void reload()} style={styles.outline}>
              <Text style={styles.outlineText}>Tentar de novo</Text>
            </Pressable>
          </View>
        ) : null}

        {!loading && !error && !summaries.length ? (
          <View style={styles.message}>
            <Text style={styles.messageTitle}>Nenhum anime com arcos ainda</Text>
            <Text style={styles.sub}>
              Abra um anime, vá na aba Arcos e divida em sagas e arcos. Depois ele aparece aqui e no banner da Início.
            </Text>
            <Pressable accessibilityRole="link" onPress={() => router.navigate("/search")} style={styles.outline}>
              <Text style={styles.outlineText}>Buscar um anime</Text>
            </Pressable>
          </View>
        ) : null}

        <View style={styles.grid}>
          {sorted.map((s) => (
            <ArcCard key={s.map.id} summary={s} />
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function ArcCard({ summary }: { summary: ArcSummary }) {
  const { map, current } = summary;
  const cells = 10;
  const filled = current?.total ? Math.round((current.watched / current.total) * cells) : summary.finished ? cells : 0;
  const status = current
    ? `${current.watched}${current.total ? ` de ${current.total}` : ""} episódios do arco`
    : summary.finished
      ? "Você terminou todos os arcos"
      : summary.inFiller
        ? `Fora dos arcos (filler)${summary.next ? ` · próximo: ${summary.next.arc.name}` : ""}`
        : "Ainda não começou";

  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`${map.title}. ${current ? `Arco ${current.arc.name}. ` : ""}${status}`}
      onPress={() => router.push({ pathname: "/anime/[id]", params: { id: String(map.mediaId), tab: "arcs" } })}
      style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
    >
      <Text style={styles.kick} numberOfLines={1}>
        {map.title}
        {current?.sagaName ? ` · ${current.sagaName}` : ""}
      </Text>
      <Text style={styles.arc} numberOfLines={2}>
        {current ? current.arc.name : summary.finished ? "Tudo assistido" : (summary.next?.arc.name ?? "—")}
      </Text>
      <View style={styles.cells} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {Array.from({ length: cells }, (_, i) => (
          <View key={i} style={[styles.cell, i < filled ? styles.cellOn : styles.cellOff]} />
        ))}
      </View>
      <Text style={styles.status}>{status}</Text>
      {summary.previous ? (
        <Text style={styles.prev} numberOfLines={1}>
          Anterior: {summary.previous.arc.name}
          {summary.previous.score != null ? ` · nota ${String(summary.previous.score).replace(".", ",")}` : " · sem nota"}
        </Text>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { width: "100%", maxWidth: 1200, alignSelf: "center", paddingHorizontal: 18, paddingTop: 24, paddingBottom: 48, gap: 22 },
  title: { color: colors.text, fontFamily: fonts.display, fontSize: 40, lineHeight: 44, textTransform: "uppercase" },
  sub: { color: colors.textMuted, fontFamily: fonts.body, fontSize: 14, lineHeight: 20 },
  message: { paddingVertical: 24, gap: 10, alignItems: "flex-start" },
  messageTitle: { color: colors.text, fontFamily: fonts.bodySemiBold, fontSize: 16 },
  outline: {
    minHeight: 44,
    paddingHorizontal: 18,
    justifyContent: "center",
    borderRadius: 10,
    borderWidth: 2,
    borderColor: colors.accent,
  },
  outlineText: { color: colors.accent, fontFamily: fonts.bodyBold, fontSize: 14 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 18 },
  card: {
    flexGrow: 1,
    flexBasis: 320,
    padding: 16,
    gap: 6,
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.text,
    boxShadow: `5px 5px 0 ${colors.crimson}`,
  },
  cardPressed: { transform: [{ translateX: 2 }, { translateY: 2 }], boxShadow: `3px 3px 0 ${colors.crimson}` },
  kick: { color: colors.textMuted, fontFamily: fonts.bodyBold, fontSize: 11, letterSpacing: 1.5, textTransform: "uppercase" },
  arc: { color: colors.text, fontFamily: fonts.display, fontSize: 24, lineHeight: 28, textTransform: "uppercase" },
  cells: { flexDirection: "row", gap: 4, marginTop: 4 },
  cell: { flex: 1, height: 10, transform: [{ skewX: "-12deg" }] },
  cellOn: { backgroundColor: colors.accent },
  cellOff: { borderWidth: 1.5, borderColor: "rgba(243,239,230,0.5)" },
  status: { color: colors.textSoft, fontFamily: fonts.body, fontSize: 13 },
  prev: { color: colors.textMuted, fontFamily: fonts.body, fontSize: 12 },
});
