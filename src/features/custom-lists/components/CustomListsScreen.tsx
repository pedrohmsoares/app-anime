// Tela "Listas personalizadas": todas as suas listas e o botão de criar uma nova.
import { Link, router } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { colors, fonts } from "@/theme/tokens";

import { useCustomLists } from "../hooks";
import type { CustomListSummary } from "../model";
import { Button, ErrorBox, goBack, ListForm, Mosaic, ScreenHeader, ui } from "./ui";

export function CustomListsScreen() {
  const { data, isLoading, error, reload, create } = useCustomLists();
  const [creating, setCreating] = useState(false);

  return (
    <SafeAreaView style={ui.safe} edges={["top"]}>
      <FlatList
        data={data ?? []}
        keyExtractor={(l) => l.id}
        contentContainerStyle={ui.content}
        keyboardShouldPersistTaps="handled"
        ItemSeparatorComponent={() => <View style={{ height: 14 }} />}
        renderItem={({ item }) => <ListCard list={item} />}
        ListHeaderComponent={
          <View style={styles.header}>
            <ScreenHeader title="Listas personalizadas" onBack={() => goBack("/")} />
            <Text style={styles.lead}>Top 10, animes que quero ver, o que você quiser. Só você vê.</Text>
            {creating ? (
              <ListForm
                submitLabel="Criar lista"
                onCancel={() => setCreating(false)}
                onSubmit={async (input) => {
                  const { id } = await create(input);
                  setCreating(false);
                  router.push({ pathname: "/custom-lists/[id]", params: { id } });
                }}
              />
            ) : (
              <View style={{ alignSelf: "flex-start" }}>
                <Button label="+ Nova lista" onPress={() => setCreating(true)} />
              </View>
            )}
            {error ? <ErrorBox message={error} onRetry={reload} /> : null}
          </View>
        }
        ListEmptyComponent={
          isLoading && !data ? (
            <ActivityIndicator color={colors.accent} size="large" style={{ marginTop: 24 }} />
          ) : !error && !creating ? (
            <View style={styles.empty}>
              <Text style={styles.emptyTitle}>Nenhuma lista ainda</Text>
              <Text style={styles.emptyText}>Crie a primeira, por exemplo o seu Top 10.</Text>
            </View>
          ) : undefined
        }
      />
    </SafeAreaView>
  );
}

function ListCard({ list }: { list: CustomListSummary }) {
  const count = list.itemCount === 1 ? "1 anime" : `${list.itemCount} animes`;
  return (
    <Link href={{ pathname: "/custom-lists/[id]", params: { id: list.id } }} asChild>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={`${list.name}, ${count}${list.isRanked ? ", ranqueada" : ""}`}
        // Com Link asChild na web, estilo em função é perdido: usa estilo fixo.
        style={styles.card}
      >
        <Mosaic covers={list.covers} />
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={styles.cardTitle} numberOfLines={2}>
            {list.name}
          </Text>
          {list.description ? (
            <Text style={styles.cardDesc} numberOfLines={2}>
              {list.description}
            </Text>
          ) : null}
          <View style={styles.metaRow}>
            <Text style={styles.cardMeta}>{count}</Text>
            {list.isRanked ? <Text style={styles.badge}>RANQUEADA</Text> : null}
          </View>
        </View>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  header: { gap: 16, paddingBottom: 20 },
  lead: { color: colors.textMuted, fontFamily: fonts.body, fontSize: 15 },
  card: {
    flexDirection: "row",
    gap: 14,
    padding: 12,
    alignItems: "center",
    borderWidth: 2,
    borderColor: "rgba(243,239,230,0.35)",
    backgroundColor: colors.surface,
  },
  cardTitle: { color: colors.text, fontFamily: fonts.display, fontSize: 22, lineHeight: 26, textTransform: "uppercase" },
  cardDesc: { color: colors.textMuted, fontFamily: fonts.body, fontSize: 13 },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 2 },
  cardMeta: { color: colors.textSoft, fontFamily: fonts.bodySemiBold, fontSize: 13 },
  badge: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    backgroundColor: colors.accent,
    color: colors.accentText,
    fontFamily: fonts.bodyBold,
    fontSize: 10,
    letterSpacing: 1,
  },
  empty: { alignItems: "center", gap: 6, marginTop: 24 },
  emptyTitle: { color: colors.text, fontFamily: fonts.display, fontSize: 24, textTransform: "uppercase" },
  emptyText: { color: colors.textMuted, fontFamily: fonts.body, fontSize: 14, textAlign: "center" },
});
