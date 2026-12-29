// Bloco de resenha para a página do anime (aba Resenhas) e para o detalhe de um arco ou saga.
// Uso: <ReviewSection mediaId={anime.id} />
//      <ReviewSection mediaId={map.mediaId} target={{ type: "arc", id: arc.id, name: arc.name }} />
import { router } from "expo-router";

import { MY_REVIEWS } from "../routes";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";

import { colors, fonts } from "@/theme/tokens";

import { useReviews } from "../hooks";
import { formatDate, targetLabel, type Review, type ReviewTarget } from "../model";
import { editorHref } from "./ReviewReaderScreen";
import { Button, ScoreStamp, Tag } from "./ui";

function matches(r: Review, target: ReviewTarget) {
  if (target.type === "anime") return r.targetType === "anime";
  return target.type === "arc" ? r.arcId === target.id : r.sagaId === target.id;
}

export function ReviewSection({ mediaId, target = { type: "anime" } }: { mediaId: number; target?: ReviewTarget }) {
  const { reviews, loading, error, reload } = useReviews({ mediaId });
  const mine = reviews.find((r) => matches(r, target)) ?? null;
  // Na página do anime, mostra também as resenhas dos arcos e sagas dele.
  const others = target.type === "anime" ? reviews.filter((r) => r.targetType !== "anime") : [];

  const newHref = {
    pathname: "/reviews/edit" as const,
    params: {
      mediaId: String(mediaId),
      target: target.type,
      ...(target.type !== "anime" ? { targetId: target.id, targetName: target.name ?? "" } : {}),
    },
  };

  if (loading && !reviews.length) return <ActivityIndicator color={colors.accent} style={{ marginVertical: 20 }} />;

  return (
    <View style={{ gap: 14 }}>
      {error ? (
        <View style={{ gap: 8 }}>
          <Text style={styles.error}>{error}</Text>
          <View style={{ flexDirection: "row" }}>
            <Button label="Tentar de novo" variant="outline" onPress={reload} />
          </View>
        </View>
      ) : mine ? (
        <ReviewCard review={mine} />
      ) : (
        <View style={styles.empty}>
          <Text style={styles.emptyTitle}>
            {target.type === "anime" ? "Sem resenha ainda" : `Sem resenha ${target.type === "arc" ? "deste arco" : "desta saga"}`}
          </Text>
          <Text style={styles.body}>Escreva o que achou, com nota e aviso de spoiler. O rascunho é salvo sozinho.</Text>
          <View style={{ flexDirection: "row" }}>
            <Button label="Escrever resenha" onPress={() => router.push(newHref)} />
          </View>
        </View>
      )}

      {others.length ? (
        <View style={{ gap: 8 }}>
          <Text style={styles.label}>RESENHAS DE ARCOS E SAGAS</Text>
          {others.map((r) => (
            <ReviewCard key={r.id} review={r} compact />
          ))}
        </View>
      ) : null}

      {target.type === "anime" ? (
        <View style={{ flexDirection: "row" }}>
          <Button label="Ver todas as minhas resenhas" variant="link" onPress={() => router.push(MY_REVIEWS)} />
        </View>
      ) : null}
    </View>
  );
}

/** Cartão de resenha: título, trecho do texto, nota e status. Toque para ler. */
export function ReviewCard({ review, compact, showMedia }: { review: Review; compact?: boolean; showMedia?: boolean }) {
  const target = targetLabel(review);
  const excerpt = review.hasSpoilers
    ? "Contém spoilers."
    : review.body.replace(/\|\|[^|]*\|\|/g, "▇▇▇").replace(/[*_#>]/g, "").replace(/\s+/g, " ").trim();
  const heading = review.title ?? (showMedia ? review.mediaTitle : (target ?? "Minha resenha"));

  return (
    <Pressable
      accessibilityRole="link"
      onPress={() => router.push({ pathname: "/reviews/[id]", params: { id: review.id } })}
      style={({ pressed }) => [styles.card, compact && styles.cardCompact, pressed && { opacity: 0.8 }]}
    >
      <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
        {showMedia && review.title ? <Text style={styles.media} numberOfLines={1}>{review.mediaTitle}</Text> : null}
        <Text style={[styles.cardTitle, compact && { fontSize: 16 }]} numberOfLines={2}>
          {heading}
        </Text>
        {target && (showMedia || review.title) ? <Text style={styles.target}>{target}</Text> : null}
        {!compact && excerpt ? (
          <Text style={styles.body} numberOfLines={3}>
            {excerpt}
          </Text>
        ) : null}
        <View style={styles.metaRow}>
          {review.status === "draft" ? <Tag label="Rascunho" tone="accent" /> : null}
          {review.hasSpoilers ? <Tag label="Spoilers" tone="crimson" /> : null}
          <Text style={styles.muted}>{formatDate(review.updatedAt)}</Text>
        </View>
      </View>
      <ScoreStamp score={review.score} size={compact ? 44 : 56} />
      {!compact ? (
        <View style={styles.editLink}>
          <Button label="Editar" variant="link" onPress={() => router.push(editorHref(review))} />
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  empty: { padding: 16, gap: 10, borderWidth: 2, borderStyle: "dashed", borderColor: "rgba(243,239,230,0.45)" },
  emptyTitle: { color: colors.text, fontFamily: fonts.display, fontSize: 20, textTransform: "uppercase" },
  body: { color: colors.textSoft, fontFamily: fonts.body, fontSize: 14, lineHeight: 21 },
  muted: { color: colors.textMuted, fontFamily: fonts.body, fontSize: 12 },
  label: { color: colors.textSoft, fontFamily: fonts.bodyBold, fontSize: 11, letterSpacing: 1 },
  error: { color: colors.danger, fontFamily: fonts.bodySemiBold, fontSize: 13 },
  card: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    padding: 14,
    paddingBottom: 40,
    borderWidth: 2,
    borderColor: colors.text,
    backgroundColor: colors.surface,
    boxShadow: `4px 4px 0 ${colors.crimson}`,
  },
  cardCompact: { paddingBottom: 12, alignItems: "center", boxShadow: "none", borderWidth: 1, borderColor: "rgba(243,239,230,0.35)" },
  cardTitle: { color: colors.text, fontFamily: fonts.display, fontSize: 20, textTransform: "uppercase" },
  media: { color: colors.textMuted, fontFamily: fonts.bodySemiBold, fontSize: 12 },
  target: { color: colors.accent, fontFamily: fonts.bodySemiBold, fontSize: 12 },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap", marginTop: 2 },
  editLink: { position: "absolute", left: 10, bottom: 0 },
});
