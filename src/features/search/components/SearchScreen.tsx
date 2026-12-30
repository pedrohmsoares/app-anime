import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { colors, fonts } from "@/theme/tokens";

import { useAnimeSearch } from "../useAnimeSearch";
import { AnimeCard } from "./AnimeCard";

const H_PADDING = 18;
const GAP = 12;

export function SearchScreen() {
  // ?q= vem da busca da barra do topo.
  const { q } = useLocalSearchParams<{ q?: string }>();
  const [query, setQuery] = useState(q ?? "");
  const [lastQ, setLastQ] = useState(q);
  if (q !== lastQ) {
    setLastQ(q);
    if (q != null) setQuery(q);
  }
  const [focused, setFocused] = useState(false);
  const { mode, results, isLoading, error, retry } = useAnimeSearch(query);
  const { width } = useWindowDimensions();
  // 3 colunas no celular; mais colunas em telas largas (web).
  const contentWidth = Math.min(width, 1200);
  const columns = Math.max(3, Math.floor((contentWidth - H_PADDING * 2) / 150));
  const itemWidth = (contentWidth - H_PADDING * 2 - GAP * (columns - 1)) / columns;

  const heading = mode === "search" ? "Resultados" : "Em alta agora";
  const count = !isLoading && !error && mode === "search" ? `${results.length} animes` : null;

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <FlatList
        key={columns}
        data={isLoading || error ? [] : results}
        numColumns={columns}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => (
          <View style={{ width: itemWidth }}>
            <AnimeCard anime={item} />
          </View>
        )}
        columnWrapperStyle={{ gap: GAP }}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        ListHeaderComponent={
          <View style={styles.header}>
            <View style={styles.titleRow}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Voltar"
                onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))}
                style={({ pressed }) => [styles.back, pressed && { opacity: 0.7 }]}
              >
                <Text style={styles.backText}>‹</Text>
              </Pressable>
              <Text style={styles.title} accessibilityRole="header">
                Buscar
              </Text>
            </View>

            <View style={[styles.inputBox, focused && { borderColor: colors.accent }]}>
              <TextInput
                value={query}
                onChangeText={setQuery}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                placeholder="Nome do anime"
                placeholderTextColor={colors.textMuted}
                accessibilityLabel="Buscar anime"
                autoFocus
                autoCorrect={false}
                autoCapitalize="none"
                returnKeyType="search"
                style={styles.input}
              />
              {query ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Limpar busca"
                  onPress={() => setQuery("")}
                  hitSlop={8}
                  style={styles.clear}
                >
                  <Text style={styles.clearText}>×</Text>
                </Pressable>
              ) : null}
            </View>

            <View style={styles.sectionRow}>
              <Text style={styles.section}>{heading}</Text>
              {count ? <Text style={styles.count}>{count}</Text> : null}
            </View>
          </View>
        }
        ListEmptyComponent={
          isLoading ? (
            <ActivityIndicator color={colors.accent} size="large" style={{ marginTop: 32 }} />
          ) : error ? (
            <View style={styles.message}>
              <Text style={styles.messageTitle}>Não deu para buscar agora</Text>
              <Text style={styles.messageText}>{error}</Text>
              <Pressable
                accessibilityRole="button"
                onPress={retry}
                style={({ pressed }) => [styles.retry, pressed && { opacity: 0.7 }]}
              >
                <Text style={styles.retryText}>Tentar de novo</Text>
              </Pressable>
            </View>
          ) : (
            <View style={styles.message}>
              <Text style={styles.messageTitle}>Nada encontrado</Text>
              <Text style={styles.messageText}>Tente outro nome, em japonês ou em inglês.</Text>
            </View>
          )
        }
        ItemSeparatorComponent={() => <View style={{ height: 16 }} />}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    width: "100%",
    maxWidth: 1200,
    alignSelf: "center",
    paddingHorizontal: H_PADDING,
    paddingBottom: 32,
  },
  header: {
    paddingTop: 18,
    paddingBottom: 16,
    gap: 16,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  back: {
    width: 44,
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.3)",
    alignItems: "center",
    justifyContent: "center",
  },
  backText: {
    color: colors.text,
    fontSize: 28,
    lineHeight: 30,
  },
  title: {
    color: colors.text,
    fontFamily: fonts.display,
    fontSize: 40,
    lineHeight: 44,
    textTransform: "uppercase",
  },
  inputBox: {
    flexDirection: "row",
    alignItems: "center",
    height: 52,
    paddingHorizontal: 14,
    gap: 10,
    borderWidth: 2,
    borderColor: colors.text,
    borderRadius: 10,
    backgroundColor: colors.surface,
    boxShadow: `4px 4px 0 ${colors.crimson}`,
  },
  input: {
    flex: 1,
    height: "100%",
    color: colors.text,
    fontFamily: fonts.bodyMedium,
    fontSize: 16,
    // Na web o foco aparece na borda dourada da caixa, não no contorno do navegador.
    outlineWidth: 0,
  },
  clear: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: colors.surface2,
    alignItems: "center",
    justifyContent: "center",
  },
  clearText: {
    color: colors.text,
    fontSize: 20,
    lineHeight: 22,
  },
  sectionRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "baseline",
  },
  section: {
    color: colors.text,
    fontFamily: fonts.display,
    fontSize: 20,
    textTransform: "uppercase",
  },
  count: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 12,
  },
  message: {
    marginTop: 24,
    padding: 16,
    gap: 8,
    borderWidth: 2,
    borderStyle: "dashed",
    borderColor: "rgba(243,239,230,0.45)",
  },
  messageTitle: {
    color: colors.text,
    fontFamily: fonts.display,
    fontSize: 20,
    textTransform: "uppercase",
  },
  messageText: {
    color: colors.textSoft,
    fontFamily: fonts.body,
    fontSize: 14,
  },
  retry: {
    alignSelf: "flex-start",
    minHeight: 44,
    paddingHorizontal: 16,
    justifyContent: "center",
    backgroundColor: colors.accent,
    borderWidth: 2,
    borderColor: colors.background,
  },
  retryText: {
    color: colors.accentText,
    fontFamily: fonts.bodyBold,
    fontSize: 14,
  },
});
