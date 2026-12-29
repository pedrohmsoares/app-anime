// Aba "Arcos" da página do anime: arco atual, linha do tempo, notas por arco e por saga.
import { router } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";

import { ReviewSection } from "@/features/reviews/components/ReviewSection";
import { colors, fonts } from "@/theme/tokens";

import {
  arcProgress,
  averageScore,
  buildTimeline,
  currentPosition,
  formatRange,
  sagaRange,
  type Arc,
  type ArcMap,
} from "../model";
import { useArcMap } from "../useArcMap";
import { ArcTimeline } from "./ArcTimeline";
import { FILLER, OutlineButton, ScoreStepper, SolidButton, formatScore } from "./ui";

export function ArcsSection({ mediaId }: { mediaId: number }) {
  const { loading, error, map, scores, media, progress, reload, setScore } = useArcMap(mediaId);
  const [selectedArcId, setSelectedArcId] = useState<string | null>(null);

  if (!map) {
    if (loading) return <ActivityIndicator color={colors.accent} style={{ marginVertical: 24 }} />;
    return (
      <View style={styles.message}>
        {error ? (
          <>
            <Text style={styles.messageTitle}>Não deu para carregar os arcos</Text>
            <Text style={styles.body}>{error}</Text>
            <View style={{ flexDirection: "row" }}>
              <SolidButton label="Tentar de novo" onPress={reload} />
            </View>
          </>
        ) : (
          <>
            <Text style={styles.messageTitle}>Sem arcos ainda</Text>
            <Text style={styles.body}>
              Divida este anime em sagas e arcos para dar notas separadas e saber em que arco você está. Os episódios que
              ficarem fora dos arcos contam como filler.
            </Text>
            <View style={{ flexDirection: "row" }}>
              <SolidButton label="Criar arcos" onPress={() => router.push({ pathname: "/arcs/[mediaId]", params: { mediaId: String(mediaId) } })} />
            </View>
          </>
        )}
      </View>
    );
  }

  const timeline = buildTimeline(map, media);
  const current = currentPosition(map, timeline, progress, media);
  const average = averageScore(map, scores);
  const groups = groupBySaga(map);
  const selected = map.arcs.find((a) => a.id === selectedArcId) ?? null;

  return (
    <View style={{ gap: 20 }}>
      {map.mediaId !== mediaId ? (
        <Text style={styles.muted}>Arcos do mapa “{map.title}”, que inclui este anime.</Text>
      ) : null}

      <CurrentCard current={current} />

      <ArcTimeline
        map={map}
        media={media}
        progress={progress}
        currentKey={current?.block.key ?? null}
        selectedArcId={selectedArcId}
        onSelectArc={(id) => setSelectedArcId((prev) => (prev === id ? null : id))}
      />

      {selected ? (
        <View style={styles.detail}>
          <Text style={styles.detailTitle}>{selected.name}</Text>
          <Text style={styles.muted}>{segmentsLabel(selected, map, media)}</Text>
          {selected.synopsis ? <Text style={styles.body}>{selected.synopsis}</Text> : null}
          <ReviewSection mediaId={map.mediaId} target={{ type: "arc", id: selected.id, name: selected.name }} />
        </View>
      ) : null}

      <View style={styles.averageRow}>
        <Text style={styles.label}>MÉDIA DOS ARCOS</Text>
        <Text style={styles.average}>{average == null ? "—" : formatScore(Math.round(average * 10) / 10)}</Text>
        <Text style={[styles.muted, { flex: 1 }]}>Só referência: não muda a sua nota no AniList.</Text>
      </View>

      <View style={{ gap: 16 }}>
        {groups.map((g) => {
          const range = g.saga ? sagaRange(map, g.saga.id) : null;
          return (
            <View key={g.key} style={{ gap: 8 }}>
              {g.saga ? (
                <View style={styles.sagaHeader}>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={styles.sagaName}>{g.saga.name}</Text>
                    {range ? <Text style={styles.muted}>Eps {formatRange(range.start, range.end)}</Text> : null}
                  </View>
                  <ScoreStepper
                    label={g.saga.name}
                    value={scores[g.saga.id] ?? null}
                    onCommit={(s) => setScore({ sagaId: g.saga!.id }, s)}
                  />
                </View>
              ) : null}
              {g.arcs.map((arc) => {
                const p = arcProgress(arc, progress, media);
                const isCurrent = current?.kind === "arc" && current.arc.id === arc.id;
                return (
                  <View key={arc.id} style={[styles.arcRow, isCurrent && styles.arcRowCurrent]}>
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => setSelectedArcId((prev) => (prev === arc.id ? null : arc.id))}
                      style={{ flex: 1, minWidth: 0, gap: 2 }}
                    >
                      <Text style={[styles.arcName, isCurrent && { color: colors.accent }]} numberOfLines={1}>
                        {arc.name}
                      </Text>
                      <Text style={styles.muted}>
                        {segmentsLabel(arc, map, media)} ·{" "}
                        {p.state === "done" ? "visto" : `${p.watched}/${p.total ?? "…"}`}
                      </Text>
                    </Pressable>
                    <ScoreStepper label={arc.name} value={scores[arc.id] ?? null} onCommit={(s) => setScore({ arcId: arc.id }, s)} />
                  </View>
                );
              })}
            </View>
          );
        })}
      </View>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <View style={{ flexDirection: "row" }}>
        <OutlineButton label="Editar arcos" onPress={() => router.push({ pathname: "/arcs/[mediaId]", params: { mediaId: String(map.mediaId) } })} />
      </View>
    </View>
  );
}

function CurrentCard({ current }: { current: ReturnType<typeof currentPosition> }) {
  if (!current) {
    return (
      <View style={styles.current}>
        <Text style={styles.currentLabel}>TUDO VISTO</Text>
        <Text style={styles.currentName}>Você terminou todos os arcos</Text>
      </View>
    );
  }
  const filler = current.kind === "filler";
  const name = filler ? "Filler" : current.arc.name;
  const next = current.watched === 0;
  const total = current.total ?? "…";
  return (
    <View style={[styles.current, filler && { borderColor: FILLER }]}>
      <Text style={[styles.currentLabel, filler && { color: FILLER }]}>{next ? "PRÓXIMO" : "VOCÊ ESTÁ EM"}</Text>
      <Text style={styles.currentName}>{name}</Text>
      <Text style={styles.body}>
        {filler
          ? `Episódios ${formatRange(current.block.start, current.block.end)} fora dos arcos · ${current.watched} de ${total}`
          : next
            ? `${total} episódios`
            : `Episódio ${current.watched} de ${total}`}
      </Text>
      {current.total ? (
        <View style={styles.bar}>
          <View
            style={[
              styles.barFill,
              { width: `${Math.min(100, (current.watched / current.total) * 100)}%` },
              filler && { backgroundColor: FILLER },
            ]}
          />
        </View>
      ) : null}
    </View>
  );
}

type Group = { key: string; saga: ArcMap["sagas"][number] | null; arcs: Arc[] };

/** Arcos em ordem, agrupados em sequência pela saga. */
function groupBySaga(map: ArcMap): Group[] {
  const groups: Group[] = [];
  for (const arc of map.arcs) {
    const last = groups[groups.length - 1];
    if (last && (last.saga?.id ?? null) === arc.sagaId) {
      last.arcs.push(arc);
      continue;
    }
    const saga = map.sagas.find((s) => s.id === arc.sagaId) ?? null;
    groups.push({ key: `${saga?.id ?? "none"}-${arc.id}`, saga, arcs: [arc] });
  }
  return groups;
}

function segmentsLabel(arc: Arc, map: ArcMap, media: Record<number, { title: string } | undefined>) {
  return arc.segments
    .map((s) => {
      const range = `Eps ${formatRange(s.start, s.end)}`;
      return s.mediaId === map.mediaId ? range : `${media[s.mediaId]?.title ?? "Outra temporada"} ${range}`;
    })
    .join(" + ");
}

const styles = StyleSheet.create({
  message: {
    padding: 16,
    gap: 10,
    borderWidth: 2,
    borderStyle: "dashed",
    borderColor: "rgba(243,239,230,0.45)",
  },
  messageTitle: { color: colors.text, fontFamily: fonts.display, fontSize: 20, textTransform: "uppercase" },
  body: { color: colors.textSoft, fontFamily: fonts.body, fontSize: 14, lineHeight: 21 },
  muted: { color: colors.textMuted, fontFamily: fonts.body, fontSize: 12 },
  label: { color: colors.textSoft, fontFamily: fonts.bodyBold, fontSize: 11, letterSpacing: 1 },
  error: { color: colors.danger, fontFamily: fonts.bodySemiBold, fontSize: 13 },
  current: {
    padding: 14,
    gap: 4,
    borderWidth: 2,
    borderColor: colors.accent,
    backgroundColor: colors.surface,
    boxShadow: `4px 4px 0 ${colors.crimson}`,
  },
  currentLabel: { color: colors.accent, fontFamily: fonts.bodyBold, fontSize: 11, letterSpacing: 1.5 },
  currentName: { color: colors.text, fontFamily: fonts.display, fontSize: 28, textTransform: "uppercase" },
  bar: { height: 8, marginTop: 6, borderWidth: 1, borderColor: colors.text },
  barFill: { height: "100%", backgroundColor: colors.accent },
  detail: { padding: 14, gap: 6, borderWidth: 2, borderColor: colors.text, backgroundColor: colors.surface2 },
  detailTitle: { color: colors.text, fontFamily: fonts.display, fontSize: 22, textTransform: "uppercase" },
  averageRow: { flexDirection: "row", alignItems: "center", gap: 10, flexWrap: "wrap" },
  average: { color: colors.accent, fontFamily: fonts.display, fontSize: 26 },
  sagaHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingBottom: 6,
    borderBottomWidth: 2,
    borderBottomColor: colors.crimson,
  },
  sagaName: { color: colors.text, fontFamily: fonts.display, fontSize: 18, textTransform: "uppercase" },
  arcRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: 56,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: "rgba(243,239,230,0.3)",
  },
  arcRowCurrent: { borderColor: colors.accent, borderWidth: 2 },
  arcName: { color: colors.text, fontFamily: fonts.bodyBold, fontSize: 15 },
});
