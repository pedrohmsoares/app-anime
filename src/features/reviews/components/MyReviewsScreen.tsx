// Minhas resenhas: todas as suas resenhas e rascunhos, com filtro e busca pelo nome do anime.
import { useState } from "react";
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { colors, fonts } from "@/theme/tokens";

import { useReviews } from "../hooks";
import type { ReviewStatus } from "../model";
import { ReviewCard } from "./ReviewSection";
import { Button, TopBar } from "./ui";

const FILTERS: { key: ReviewStatus | "all"; label: string }[] = [
  { key: "all", label: "Todas" },
  { key: "published", label: "Publicadas" },
  { key: "draft", label: "Rascunhos" },
];

export function MyReviewsScreen() {
  const insets = useSafeAreaInsets();
  const { reviews, loading, error, reload } = useReviews();
  const [filter, setFilter] = useState<ReviewStatus | "all">("all");
  const [query, setQuery] = useState("");

  const q = query.trim().toLowerCase();
  const shown = reviews.filter(
    (r) =>
      (filter === "all" || r.status === filter) &&
      (!q || r.mediaTitle.toLowerCase().includes(q) || (r.title ?? "").toLowerCase().includes(q) || (r.targetName ?? "").toLowerCase().includes(q)),
  );
  const count = (k: ReviewStatus | "all") => (k === "all" ? reviews.length : reviews.filter((r) => r.status === k).length);

  return (
    <View style={styles.screen}>
      <TopBar title="Minhas resenhas" fallback="/" />
      <FlatList
        data={shown}
        keyExtractor={(r) => r.id}
        contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 32 }]}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <View style={styles.header}>
            <TextInput
              accessibilityLabel="Buscar nas resenhas"
              value={query}
              onChangeText={setQuery}
              placeholder="Buscar por anime, arco ou título"
              placeholderTextColor={colors.textMuted}
              style={styles.search}
            />
            <View style={styles.filters}>
              {FILTERS.map((f) => (
                <Pressable
                  key={f.key}
                  accessibilityRole="button"
                  accessibilityState={{ selected: filter === f.key }}
                  onPress={() => setFilter(f.key)}
                  style={[styles.chip, filter === f.key && styles.chipActive]}
                >
                  <Text style={[styles.chipText, filter === f.key && { color: colors.accentText }]}>
                    {f.label} {count(f.key)}
                  </Text>
                </Pressable>
              ))}
            </View>
            {error ? (
              <View style={{ gap: 8 }}>
                <Text style={styles.error}>{error}</Text>
                <View style={{ flexDirection: "row" }}>
                  <Button label="Tentar de novo" variant="outline" onPress={reload} />
                </View>
              </View>
            ) : null}
          </View>
        }
        ItemSeparatorComponent={() => <View style={{ height: 14 }} />}
        renderItem={({ item }) => <ReviewCard review={item} showMedia />}
        ListEmptyComponent={
          loading ? (
            <ActivityIndicator color={colors.accent} style={{ marginTop: 24 }} />
          ) : error ? undefined : (
            <View style={styles.empty}>
              <Text style={styles.emptyTitle}>{reviews.length ? "Nada encontrado" : "Nenhuma resenha ainda"}</Text>
              <Text style={styles.body}>
                {reviews.length
                  ? "Tente outra busca ou outro filtro."
                  : "Abra um anime e vá na aba Resenhas para escrever a primeira."}
              </Text>
            </View>
          )
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  list: { padding: 16, width: "100%", maxWidth: 760, alignSelf: "center" },
  header: { gap: 12, marginBottom: 16 },
  search: {
    minHeight: 48,
    paddingHorizontal: 12,
    color: colors.text,
    fontFamily: fonts.body,
    fontSize: 15,
    borderWidth: 2,
    borderColor: colors.text,
    backgroundColor: colors.surface,
  },
  filters: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
  chip: { minHeight: 40, paddingHorizontal: 12, justifyContent: "center", borderWidth: 2, borderColor: "rgba(243,239,230,0.35)" },
  chipActive: { backgroundColor: colors.accent, borderColor: colors.background },
  chipText: { color: colors.text, fontFamily: fonts.bodySemiBold, fontSize: 13 },
  empty: { padding: 16, gap: 8, borderWidth: 2, borderStyle: "dashed", borderColor: "rgba(243,239,230,0.45)" },
  emptyTitle: { color: colors.text, fontFamily: fonts.display, fontSize: 20, textTransform: "uppercase" },
  body: { color: colors.textSoft, fontFamily: fonts.body, fontSize: 14, lineHeight: 21 },
  error: { color: colors.danger, fontFamily: fonts.bodySemiBold, fontSize: 13 },
});
