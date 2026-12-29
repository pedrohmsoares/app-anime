// Busca no AniList para adicionar animes a uma lista personalizada.
// Reaproveita a busca da feature de busca (mesmo cache e mesma espera entre teclas).
import { useState } from "react";
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { displayTitle, formatLabel, type AnimeSummary } from "@/features/search/api";
import { useAnimeSearch } from "@/features/search/useAnimeSearch";
import { colors, fonts } from "@/theme/tokens";

import { useCustomList } from "../hooks";
import { Button, Cover, ErrorBox, goBack, ScreenHeader, ui } from "./ui";

export function AddToListScreen({ id }: { id: string }) {
  const list = useCustomList(id);
  const [query, setQuery] = useState("");
  const [adding, setAdding] = useState<number | null>(null);
  const search = useAnimeSearch(query);
  const inList = new Set(list.data?.items.map((i) => i.anilistMediaId) ?? []);

  const add = async (anime: AnimeSummary) => {
    setAdding(anime.id);
    try {
      await list.addItem({
        anilistMediaId: anime.id,
        title: displayTitle(anime.title),
        coverUrl: anime.coverImage?.large ?? anime.coverImage?.medium ?? null,
        coverColor: anime.coverImage?.color ?? null,
        format: formatLabel(anime.format),
        seasonYear: anime.seasonYear,
      });
    } catch {
      // A mensagem aparece no topo (actionError).
    } finally {
      setAdding(null);
    }
  };

  const heading = search.mode === "search" ? "Resultados" : "Em alta agora";

  return (
    <SafeAreaView style={ui.safe} edges={["top"]}>
      <FlatList
        data={search.isLoading || search.error ? [] : search.results}
        keyExtractor={(a) => String(a.id)}
        contentContainerStyle={ui.content}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
        renderItem={({ item }) => {
          const title = displayTitle(item.title);
          const meta = [formatLabel(item.format), item.seasonYear, item.episodes ? `${item.episodes} ep` : null]
            .filter(Boolean)
            .join(" · ");
          const already = inList.has(item.id);
          return (
            <View style={styles.row}>
              <Cover uri={item.coverImage?.medium ?? item.coverImage?.large ?? null} title={title} color={item.coverImage?.color ?? null} width={48} />
              <View style={{ flex: 1, gap: 3 }}>
                <Text style={styles.title} numberOfLines={2}>
                  {title}
                </Text>
                {meta ? <Text style={styles.meta}>{meta}</Text> : null}
              </View>
              {already ? (
                <Text style={styles.added} accessibilityLabel={`${title} já está na lista`}>
                  ✓ Na lista
                </Text>
              ) : (
                <Button
                  label="Adicionar"
                  variant="outline"
                  busy={adding === item.id}
                  disabled={adding != null || !list.data}
                  onPress={() => add(item)}
                  accessibilityLabel={`Adicionar ${title}`}
                />
              )}
            </View>
          );
        }}
        ListHeaderComponent={
          <View style={styles.header}>
            <ScreenHeader title="Adicionar anime" onBack={() => goBack("/custom-lists")} />
            {list.data ? (
              <Text style={styles.lead}>
                Em <Text style={{ color: colors.accent }}>{list.data.name}</Text>
                {list.data.isRanked ? ". Novos animes entram no fim; depois é só reordenar." : "."}
              </Text>
            ) : null}
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Nome do anime"
              placeholderTextColor={colors.textMuted}
              accessibilityLabel="Buscar anime para adicionar"
              autoFocus
              autoCorrect={false}
              autoCapitalize="none"
              returnKeyType="search"
              style={[ui.input, styles.search]}
            />
            {list.actionError ? <ErrorBox message={list.actionError} /> : null}
            {list.error ? <ErrorBox message={list.error} onRetry={list.reload} /> : null}
            <Text style={styles.section}>{heading}</Text>
          </View>
        }
        ListEmptyComponent={
          search.isLoading ? (
            <ActivityIndicator color={colors.accent} size="large" style={{ marginTop: 24 }} />
          ) : search.error ? (
            <ErrorBox message={search.error} onRetry={search.retry} />
          ) : (
            <Text style={styles.lead}>Nada encontrado. Tente outro nome, em japonês ou em inglês.</Text>
          )
        }
        ListFooterComponent={
          list.data ? (
            <View style={{ alignItems: "center", marginTop: 20 }}>
              <Pressable accessibilityRole="button" onPress={() => goBack("/custom-lists")} style={styles.done}>
                <Text style={styles.doneText}>Concluir ({list.data.items.length} na lista)</Text>
              </Pressable>
            </View>
          ) : undefined
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  header: { gap: 14, paddingBottom: 16 },
  lead: { color: colors.textMuted, fontFamily: fonts.body, fontSize: 14 },
  search: { borderColor: colors.text, boxShadow: `4px 4px 0 ${colors.crimson}`, outlineWidth: 0 },
  section: { color: colors.textSoft, fontFamily: fonts.bodyBold, fontSize: 12, letterSpacing: 1, textTransform: "uppercase" },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 10,
    borderWidth: 2,
    borderColor: "rgba(243,239,230,0.25)",
    backgroundColor: colors.surface,
  },
  title: { color: colors.text, fontFamily: fonts.bodySemiBold, fontSize: 14, lineHeight: 18 },
  meta: { color: colors.textMuted, fontFamily: fonts.body, fontSize: 12 },
  added: { color: colors.accent, fontFamily: fonts.bodyBold, fontSize: 13, paddingHorizontal: 8 },
  done: { minHeight: 44, justifyContent: "center", paddingHorizontal: 12 },
  doneText: { color: colors.accent, fontFamily: fonts.bodyBold, fontSize: 14 },
});
