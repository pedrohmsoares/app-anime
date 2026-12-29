import { router } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { colors, fonts } from "@/theme/tokens";

import { entryTitle, type EntryPatch, type ListEntry } from "../api";
import { syncedAgo, TABS, tabOf, type TabStatus } from "../format";
import { useLists } from "../store";
import { EntryCard } from "./EntryCard";
import { EntryEditor } from "./EntryEditor";
import { Toast } from "./Toast";

const H_PADDING = 18;
const GAP = 12;

const EMPTY_TEXT: Record<TabStatus, string> = {
  CURRENT: "Nada em andamento. Comece algo de Planejando.",
  PLANNING: "Nenhum anime planejado ainda.",
  COMPLETED: "Nenhum anime completo ainda.",
  PAUSED: "Nada pausado.",
  DROPPED: "Nada abandonado.",
};

export function ListsScreen() {
  const { entries, scoreFormat, syncedAt, loading, error, notice, refresh, update } = useLists();
  const [tab, setTab] = useState<TabStatus>("CURRENT");
  const [openId, setOpenId] = useState<number | null>(null);
  const [askId, setAskId] = useState<number | null>(null);
  const [pulling, setPulling] = useState(false);
  const { width } = useWindowDimensions();
  const columns = width >= 1100 ? 3 : width >= 720 ? 2 : 1;

  const counts = useMemo(() => {
    const c: Record<TabStatus, number> = { CURRENT: 0, PLANNING: 0, COMPLETED: 0, PAUSED: 0, DROPPED: 0 };
    for (const e of entries) c[tabOf(e.status)] += 1;
    return c;
  }, [entries]);

  const visible = useMemo(
    () => entries.filter((e) => tabOf(e.status) === tab).sort((a, b) => b.updatedAt - a.updatedAt),
    [entries, tab],
  );

  const byId = (id: number | null) => (id == null ? null : (entries.find((e) => e.mediaId === id) ?? null));
  const opened = byId(openId);
  const asking = byId(askId);

  const setProgress = useCallback(
    (entry: ListEntry, progress: number) => {
      update(entry.mediaId, { progress });
      const total = entry.media.episodes;
      const watching = entry.status === "CURRENT" || entry.status === "REPEATING";
      if (total && progress === total && watching) {
        setOpenId(null);
        setAskId(entry.mediaId);
      }
    },
    [update],
  );

  const onPlus = useCallback((entry: ListEntry) => setProgress(entry, entry.progress + 1), [setProgress]);
  const onStart = useCallback(
    (entry: ListEntry) => update(entry.mediaId, { status: "CURRENT" }, `${entryTitle(entry.media)} foi para Assistindo`),
    [update],
  );
  const onOpen = useCallback((entry: ListEntry) => setOpenId(entry.mediaId), []);
  const onChange = useCallback(
    (entry: ListEntry, patch: EntryPatch, message?: string) => update(entry.mediaId, patch, message),
    [update],
  );

  const onPull = async () => {
    setPulling(true);
    await refresh();
    setPulling(false);
  };

  const firstLoad = syncedAt === null && !error;

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <FlatList
        key={columns}
        data={firstLoad ? [] : visible}
        numColumns={columns}
        keyExtractor={(item) => String(item.mediaId)}
        renderItem={({ item }) => (
          <View style={{ flex: 1 / columns, flexDirection: "row" }}>
            <EntryCard entry={item} scoreFormat={scoreFormat} onOpen={onOpen} onPlus={onPlus} onStart={onStart} />
          </View>
        )}
        columnWrapperStyle={columns > 1 ? { gap: GAP + 6 } : undefined}
        ItemSeparatorComponent={() => <View style={{ height: GAP + (columns > 1 ? 6 : 0) }} />}
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={pulling} onRefresh={onPull} tintColor={colors.accent} colors={[colors.crimson]} />}
        ListHeaderComponent={
          <View style={styles.header}>
            <View style={styles.titleRow}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Voltar"
                onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))}
                style={({ pressed }) => [styles.iconBtn, pressed && { opacity: 0.7 }]}
              >
                <Text style={styles.backText}>‹</Text>
              </Pressable>
              <View style={{ flex: 1, gap: 6 }}>
                <Text style={styles.title} accessibilityRole="header">
                  Minhas listas
                </Text>
                <Text style={styles.sync}>
                  {loading ? "Sincronizando com o AniList…" : `Sincronizado com o AniList · ${syncedAgo(syncedAt)}`}
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Atualizar listas"
                disabled={loading}
                onPress={() => void refresh()}
                style={({ pressed }) => [styles.iconBtn, styles.refresh, (pressed || loading) && { opacity: 0.6 }]}
              >
                {loading ? <ActivityIndicator color={colors.text} /> : <Text style={styles.refreshText}>↻</Text>}
              </Pressable>
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chips}
              style={styles.chipsScroll}
              accessibilityRole="tablist"
            >
              {TABS.map((t) => {
                const on = t.status === tab;
                return (
                  <Pressable
                    key={t.status}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: on }}
                    onPress={() => setTab(t.status)}
                    style={({ pressed }) => [styles.chip, on && styles.chipOn, pressed && { opacity: 0.8 }]}
                  >
                    <Text style={[styles.chipText, on && { color: colors.accentText }]}>{t.label}</Text>
                    <Text style={[styles.chipCount, on && { color: colors.accentText }]}>{counts[t.status]}</Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            {error && syncedAt ? (
              <Text style={styles.warn}>Não deu para atualizar agora ({error}). Mostrando a última versão salva.</Text>
            ) : null}
          </View>
        }
        ListEmptyComponent={
          firstLoad ? (
            <ActivityIndicator color={colors.accent} size="large" style={{ marginTop: 32 }} />
          ) : error && !syncedAt ? (
            <View style={styles.message}>
              <Text style={styles.messageTitle}>Não deu para carregar suas listas</Text>
              <Text style={styles.messageText}>{error}</Text>
              <Pressable
                accessibilityRole="button"
                onPress={() => void refresh()}
                style={({ pressed }) => [styles.retry, pressed && { opacity: 0.7 }]}
              >
                <Text style={styles.retryText}>Tentar de novo</Text>
              </Pressable>
            </View>
          ) : (
            <View style={styles.message}>
              <Text style={styles.messageText}>{EMPTY_TEXT[tab]}</Text>
            </View>
          )
        }
      />

      <EntryEditor
        entry={opened}
        scoreFormat={scoreFormat}
        notice={notice}
        onChange={onChange}
        onProgress={setProgress}
        onClose={() => setOpenId(null)}
      />

      <Modal visible={!!asking} transparent animationType="fade" onRequestClose={() => setAskId(null)}>
        <View style={styles.askBackdrop}>
          {asking ? (
            <View style={styles.ask} accessibilityViewIsModal>
              <Text style={styles.askKicker}>ÚLTIMO EPISÓDIO</Text>
              <Text style={styles.askTitle} accessibilityRole="header">
                Marcar como Completo?
              </Text>
              <Text style={styles.askText}>
                Você chegou ao fim de {entryTitle(asking.media)}. Ele sai de Assistindo e vai para Completo.
              </Text>
              <View style={styles.askRow}>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => setAskId(null)}
                  style={({ pressed }) => [styles.askNo, pressed && { opacity: 0.7 }]}
                >
                  <Text style={styles.askNoText}>Agora não</Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    update(asking.mediaId, { status: "COMPLETED" }, `${entryTitle(asking.media)} foi para Completo`);
                    setAskId(null);
                  }}
                  style={({ pressed }) => [styles.askYes, pressed && { opacity: 0.8 }]}
                >
                  <Text style={styles.askYesText}>Marcar Completo</Text>
                </Pressable>
              </View>
            </View>
          ) : null}
        </View>
      </Modal>

      {/* Com um painel aberto, o aviso aparece dentro dele para não ficar escondido. */}
      {opened || asking ? null : <Toast notice={notice} />}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: {
    width: "100%",
    maxWidth: 1200,
    alignSelf: "center",
    paddingHorizontal: H_PADDING,
    paddingBottom: 96,
  },
  header: { paddingTop: 18, paddingBottom: 16, gap: 14 },
  titleRow: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  iconBtn: {
    width: 44,
    height: 44,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  backText: { color: colors.text, fontSize: 34, lineHeight: 36, marginTop: -4 },
  refresh: { borderWidth: 2, borderColor: colors.text, backgroundColor: colors.surface },
  refreshText: { color: colors.text, fontSize: 22, lineHeight: 24 },
  title: {
    color: colors.text,
    fontFamily: fonts.display,
    fontSize: 40,
    lineHeight: 44,
    textTransform: "uppercase",
  },
  sync: { color: colors.textMuted, fontFamily: fonts.body, fontSize: 12 },
  chipsScroll: { marginHorizontal: -H_PADDING, flexGrow: 0 },
  chips: { gap: 8, paddingHorizontal: H_PADDING, paddingVertical: 2 },
  chip: {
    height: 40,
    paddingHorizontal: 14,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: "rgba(243,239,230,0.45)",
    backgroundColor: colors.surface,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  chipOn: { backgroundColor: colors.accent, borderColor: colors.accent },
  chipText: { color: colors.text, fontFamily: fonts.bodySemiBold, fontSize: 14 },
  chipCount: { color: colors.textSoft, fontFamily: fonts.bodyBold, fontSize: 12 },
  warn: { color: colors.danger, fontFamily: fonts.body, fontSize: 12 },
  message: { paddingVertical: 32, alignItems: "center", gap: 10 },
  messageTitle: { color: colors.text, fontFamily: fonts.bodySemiBold, fontSize: 16, textAlign: "center" },
  messageText: { color: colors.textMuted, fontFamily: fonts.body, fontSize: 14, textAlign: "center" },
  retry: {
    minHeight: 44,
    paddingHorizontal: 18,
    justifyContent: "center",
    borderRadius: 10,
    borderWidth: 2,
    borderColor: colors.accent,
  },
  retryText: { color: colors.accent, fontFamily: fonts.bodyBold, fontSize: 14 },
  askBackdrop: {
    flex: 1,
    backgroundColor: "rgba(10,7,8,0.72)",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  ask: {
    width: "100%",
    maxWidth: 440,
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.text,
    boxShadow: `6px 6px 0 ${colors.crimson}`,
    padding: 20,
    gap: 14,
  },
  askKicker: { color: colors.accent, fontFamily: fonts.bodyBold, fontSize: 11, letterSpacing: 1 },
  askTitle: {
    color: colors.text,
    fontFamily: fonts.display,
    fontSize: 26,
    lineHeight: 30,
    textTransform: "uppercase",
  },
  askText: { color: colors.textSoft, fontFamily: fonts.body, fontSize: 14, lineHeight: 20 },
  askRow: { flexDirection: "row", gap: 10 },
  askNo: {
    flex: 1,
    minHeight: 48,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: colors.text,
    alignItems: "center",
    justifyContent: "center",
  },
  askNoText: { color: colors.text, fontFamily: fonts.bodySemiBold, fontSize: 14 },
  askYes: {
    flex: 1.4,
    minHeight: 48,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: colors.background,
    backgroundColor: colors.accent,
    alignItems: "center",
    justifyContent: "center",
  },
  askYesText: { color: colors.accentText, fontFamily: fonts.bodyBold, fontSize: 14 },
});
