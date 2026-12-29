// Leitura de uma resenha, com cara de página impressa de mangá.
import { Image } from "expo-image";
import { router } from "expo-router";

import { MY_REVIEWS } from "../routes";
import { useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useSession } from "@/features/auth/session";
import { colors, fonts } from "@/theme/tokens";

import { removeReview } from "../api";
import { useReview } from "../hooks";
import { CRITERIA, formatDate, formatScore, targetLabel, wordCount, type Review } from "../model";
import { ReviewText } from "./ReviewText";
import { Button, ScoreStamp, Tag, TopBar, confirmAction } from "./ui";

export function editorHref(r: Pick<Review, "mediaId" | "targetType" | "arcId" | "sagaId" | "targetName">) {
  const targetId = r.targetType === "arc" ? r.arcId : r.targetType === "saga" ? r.sagaId : null;
  return {
    pathname: "/reviews/edit" as const,
    params: {
      mediaId: String(r.mediaId),
      target: targetId ? r.targetType : "anime",
      ...(targetId ? { targetId, targetName: r.targetName ?? "" } : {}),
    },
  };
}

export function ReviewReaderScreen({ id }: { id: string }) {
  const { review, loading, error, reload } = useReview(id);
  const insets = useSafeAreaInsets();

  if (!review) {
    return (
      <View style={styles.screen}>
        <TopBar title="Resenha" fallback={MY_REVIEWS} />
        <View style={styles.center}>
          {loading ? (
            <ActivityIndicator color={colors.accent} />
          ) : (
            <>
              <Text style={styles.body}>{error ?? "Resenha não encontrada."}</Text>
              <Button label="Tentar de novo" onPress={reload} />
            </>
          )}
        </View>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <TopBar title="Resenha" fallback={MY_REVIEWS} />
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 32 }]}>
        <ReviewPage review={review} />
      </ScrollView>
    </View>
  );
}

function ReviewPage({ review }: { review: Review }) {
  const { token } = useSession();
  const [revealed, setRevealed] = useState(!review.hasSpoilers);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const target = targetLabel(review);
  const criteria = CRITERIA.filter((c) => review.criteria?.[c.key] != null);
  const words = wordCount(review.body);

  const onDelete = async () => {
    if (!token) return;
    const ok = await confirmAction("Apagar resenha?", "O texto e a nota desta resenha serão apagados. Não dá para desfazer.", "Apagar");
    if (!ok) return;
    setDeleting(true);
    try {
      await removeReview(token, review.id);
      if (router.canGoBack()) router.back();
      else router.replace(MY_REVIEWS);
    } catch (e) {
      setDeleting(false);
      setError(e instanceof Error ? e.message : "Não foi possível apagar.");
    }
  };

  return (
    <View style={styles.page}>
      <Pressable
        accessibilityRole="link"
        onPress={() => router.push({ pathname: "/anime/[id]", params: { id: String(review.mediaId) } })}
        style={styles.header}
      >
        <View style={styles.cover}>
          {review.mediaCoverUrl ? (
            <Image source={review.mediaCoverUrl} style={StyleSheet.absoluteFill} contentFit="cover" accessibilityIgnoresInvertColors />
          ) : (
            <Text style={styles.initial}>{review.mediaTitle.charAt(0)}</Text>
          )}
        </View>
        <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
          <Text style={styles.media} numberOfLines={2}>
            {review.mediaTitle}
          </Text>
          {target ? <Text style={styles.target}>{target}</Text> : null}
          <View style={styles.tags}>
            {review.status === "draft" ? <Tag label="Rascunho" tone="accent" /> : null}
            {review.hasSpoilers ? <Tag label="Spoilers" tone="crimson" /> : null}
          </View>
        </View>
        <ScoreStamp score={review.score} />
      </Pressable>

      <View style={styles.rule} />

      {review.title ? <Text style={styles.title}>{review.title}</Text> : null}
      <Text style={styles.meta}>
        {review.status === "published" ? `Publicada em ${formatDate(review.publishedAt)}` : `Editada em ${formatDate(review.updatedAt)}`}
        {` · ${words} ${words === 1 ? "palavra" : "palavras"}`}
      </Text>

      {criteria.length ? (
        <View style={styles.criteria}>
          {criteria.map((c) => {
            const v = review.criteria![c.key]!;
            return (
              <View key={c.key} style={styles.criterion}>
                <Text style={styles.criterionLabel}>{c.label.toUpperCase()}</Text>
                <View style={styles.bar}>
                  <View style={[styles.barFill, { width: `${(v / 10) * 100}%` }]} />
                </View>
                <Text style={styles.criterionValue}>{formatScore(v)}</Text>
              </View>
            );
          })}
        </View>
      ) : null}

      {revealed ? (
        <ReviewText source={review.body} />
      ) : (
        <Pressable accessibilityRole="button" onPress={() => setRevealed(true)} style={styles.spoilerGate}>
          <Text style={styles.gateTitle}>Esta resenha tem spoilers</Text>
          <Text style={styles.body}>Toque para ler.</Text>
        </Pressable>
      )}

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <View style={styles.actions}>
        <Button label="Editar" onPress={() => router.push(editorHref(review))} />
        <Button label={deleting ? "Apagando…" : "Apagar"} variant="danger" disabled={deleting} onPress={onDelete} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12, padding: 24 },
  content: { padding: 16, alignItems: "center" },
  page: {
    width: "100%",
    maxWidth: 720,
    padding: 18,
    gap: 14,
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.text,
    boxShadow: `6px 6px 0 ${colors.crimson}`,
  },
  header: { flexDirection: "row", alignItems: "center", gap: 14 },
  cover: {
    width: 64,
    height: 92,
    backgroundColor: colors.haki,
    borderWidth: 2,
    borderColor: colors.text,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  initial: { color: colors.text, fontFamily: fonts.display, fontSize: 28 },
  media: { color: colors.text, fontFamily: fonts.display, fontSize: 20, textTransform: "uppercase" },
  target: { color: colors.accent, fontFamily: fonts.bodySemiBold, fontSize: 13 },
  tags: { flexDirection: "row", gap: 6, flexWrap: "wrap" },
  rule: { height: 3, backgroundColor: colors.crimson },
  title: { color: colors.text, fontFamily: fonts.display, fontSize: 30, lineHeight: 36, textTransform: "uppercase" },
  meta: { color: colors.textMuted, fontFamily: fonts.body, fontSize: 12 },
  criteria: { gap: 8, padding: 12, borderWidth: 1, borderColor: "rgba(243,239,230,0.3)", backgroundColor: colors.surface2 },
  criterion: { flexDirection: "row", alignItems: "center", gap: 10 },
  criterionLabel: { width: 96, color: colors.textSoft, fontFamily: fonts.bodyBold, fontSize: 11, letterSpacing: 1 },
  bar: { flex: 1, height: 8, borderWidth: 1, borderColor: colors.text },
  barFill: { height: "100%", backgroundColor: colors.accent },
  criterionValue: { width: 32, textAlign: "right", color: colors.accent, fontFamily: fonts.display, fontSize: 16 },
  spoilerGate: {
    padding: 20,
    gap: 6,
    alignItems: "center",
    borderWidth: 2,
    borderStyle: "dashed",
    borderColor: colors.crimson,
    backgroundColor: colors.haki,
  },
  gateTitle: { color: colors.text, fontFamily: fonts.display, fontSize: 20, textTransform: "uppercase" },
  body: { color: colors.textSoft, fontFamily: fonts.body, fontSize: 14 },
  error: { color: colors.danger, fontFamily: fonts.bodySemiBold, fontSize: 13 },
  actions: { flexDirection: "row", gap: 10, marginTop: 6 },
});
