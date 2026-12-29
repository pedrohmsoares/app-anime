// Linha do tempo em tira de painéis: um painel por trecho de arco e um painel hachurado para cada filler.
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { colors, fonts } from "@/theme/tokens";

import {
  blockLength,
  buildTimeline,
  formatRange,
  mediaOrder,
  type ArcMap,
  type MediaInfo,
  type TimelineBlock,
} from "../model";
import { FILLER } from "./ui";

type Props = {
  map: ArcMap;
  media: Record<number, MediaInfo | undefined>;
  progress?: Record<number, number | undefined>;
  /** Bloco atual (arco ou filler) ganha o destaque dourado. */
  currentKey?: string | null;
  selectedArcId?: string | null;
  onSelectArc?: (arcId: string) => void;
};

const PX_PER_EP = 3;

export function ArcTimeline({ map, media, progress = {}, currentKey, selectedArcId, onSelectArc }: Props) {
  const timeline = buildTimeline(map, media);
  const order = mediaOrder(map);
  const multi = order.length > 1;
  const arcName = (id?: string) => map.arcs.find((a) => a.id === id)?.name ?? "";

  if (!timeline.length) return null;

  return (
    <View style={{ gap: 10 }}>
      {order.map((mediaId) => {
        const blocks = timeline.filter((b) => b.mediaId === mediaId);
        if (!blocks.length) return null;
        return (
          <View key={mediaId} style={{ gap: 6 }}>
            {multi ? <Text style={styles.mediaTitle}>{media[mediaId]?.title ?? `Anime ${mediaId}`}</Text> : null}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.strip}>
              {blocks.map((b) => (
                <Panel
                  key={b.key}
                  block={b}
                  name={b.kind === "filler" ? "Filler" : arcName(b.arcId)}
                  seen={progress[b.mediaId] ?? 0}
                  current={b.key === currentKey}
                  selected={!!b.arcId && b.arcId === selectedArcId}
                  onPress={b.arcId && onSelectArc ? () => onSelectArc(b.arcId!) : undefined}
                />
              ))}
            </ScrollView>
          </View>
        );
      })}
    </View>
  );
}

function Panel({
  block,
  name,
  seen,
  current,
  selected,
  onPress,
}: {
  block: TimelineBlock;
  name: string;
  seen: number;
  current: boolean;
  selected: boolean;
  onPress?: () => void;
}) {
  const len = blockLength(block);
  const width = Math.max(56, Math.min(240, (len ?? 40) * PX_PER_EP));
  const filler = block.kind === "filler";
  const done = len != null && seen >= (block.end ?? Number.POSITIVE_INFINITY);
  const range = formatRange(block.start, block.end);

  const content = (
    <View
      style={[
        styles.panel,
        { width },
        filler && styles.filler,
        done && !filler && styles.done,
        (current || selected) && styles.current,
      ]}
    >
      <Text
        numberOfLines={1}
        style={[
          styles.panelName,
          filler && { color: FILLER },
          done && !filler && { color: colors.accentText },
          (current || selected) && { color: colors.accentText },
        ]}
      >
        {name}
      </Text>
      <Text
        style={[
          styles.panelRange,
          done && !filler && { color: colors.background },
          (current || selected) && { color: colors.accentText },
        ]}
      >
        {range}
      </Text>
    </View>
  );

  const label = `${name}, episódios ${range}${current ? ", você está aqui" : ""}${done ? ", visto" : ""}`;
  if (!onPress) {
    return (
      <View accessible accessibilityLabel={label}>
        {content}
      </View>
    );
  }
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => pressed && { opacity: 0.75 }}>
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  mediaTitle: { color: colors.textMuted, fontFamily: fonts.bodyBold, fontSize: 12, letterSpacing: 0.5 },
  strip: { gap: 4, paddingRight: 8, paddingBottom: 6 },
  panel: {
    height: 64,
    paddingHorizontal: 8,
    paddingVertical: 6,
    justifyContent: "space-between",
    borderWidth: 2,
    borderColor: colors.text,
    backgroundColor: colors.surface,
  },
  done: { backgroundColor: colors.text },
  filler: {
    borderStyle: "dashed",
    borderColor: FILLER,
    backgroundColor: "rgba(240,163,94,0.12)",
  },
  current: {
    backgroundColor: colors.accent,
    borderColor: colors.background,
    boxShadow: `3px 3px 0 ${colors.text}`,
    transform: [{ skewX: "-4deg" }],
  },
  panelName: { color: colors.text, fontFamily: fonts.bodyBold, fontSize: 12 },
  panelRange: { color: colors.textMuted, fontFamily: fonts.body, fontSize: 11 },
});
