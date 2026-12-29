// Detalhe de uma lista personalizada: animes em ordem, comentário, reordenar, editar e apagar.
import { Link, router } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { colors, fonts } from "@/theme/tokens";

import { useCustomList } from "../hooks";
import { LIMITS, type CustomListItem } from "../model";
import { Button, Cover, ErrorBox, goBack, ListForm, ScreenHeader, ui } from "./ui";

export function CustomListScreen({ id }: { id: string }) {
  const list = useCustomList(id);
  const { data, isLoading, error, actionError } = list;
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  if (!data) {
    return (
      <SafeAreaView style={ui.safe} edges={["top"]}>
        <View style={ui.content}>
          <ScreenHeader title="Lista" onBack={() => goBack("/custom-lists")} />
          <View style={{ marginTop: 24 }}>
            {isLoading ? (
              <ActivityIndicator color={colors.accent} size="large" />
            ) : (
              <ErrorBox message={error ?? "Lista não encontrada"} onRetry={list.reload} />
            )}
          </View>
        </View>
      </SafeAreaView>
    );
  }

  const count = data.items.length === 1 ? "1 anime" : `${data.items.length} animes`;

  return (
    <SafeAreaView style={ui.safe} edges={["top"]}>
      <FlatList
        data={data.items}
        keyExtractor={(i) => i.id}
        contentContainerStyle={ui.content}
        keyboardShouldPersistTaps="handled"
        ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
        renderItem={({ item, index }) => (
          <ItemRow
            item={item}
            rank={data.isRanked ? index + 1 : null}
            isFirst={index === 0}
            isLast={index === data.items.length - 1}
            onMove={(delta) => list.move(item.id, delta)}
            onRemove={() => list.removeItem(item.id)}
            onNote={(note) => list.setNote(item.id, note)}
          />
        )}
        ListHeaderComponent={
          <View style={styles.header}>
            <ScreenHeader title={data.name} onBack={() => goBack("/custom-lists")} />
            {editing ? (
              <ListForm
                initial={{ name: data.name, description: data.description, isRanked: data.isRanked }}
                submitLabel="Salvar"
                onCancel={() => setEditing(false)}
                onSubmit={async (input) => {
                  setEditing(false);
                  await list.save(input);
                }}
              />
            ) : (
              <>
                {data.description ? <Text style={styles.desc}>{data.description}</Text> : null}
                <View style={styles.metaRow}>
                  <Text style={styles.meta}>{count}</Text>
                  {data.isRanked ? <Text style={styles.badge}>RANQUEADA</Text> : null}
                </View>
                <View style={styles.actions}>
                  <Button
                    label="+ Adicionar anime"
                    onPress={() => router.push({ pathname: "/custom-lists/[id]/add", params: { id } })}
                  />
                  <Button label="Editar" variant="outline" onPress={() => setEditing(true)} />
                  {confirmDelete ? (
                    <>
                      <Button
                        label="Apagar de vez"
                        variant="danger"
                        busy={deleting}
                        onPress={async () => {
                          setDeleting(true);
                          const ok = await list.removeList();
                          setDeleting(false);
                          if (ok) router.replace("/custom-lists");
                        }}
                      />
                      <Button label="Cancelar" variant="ghost" onPress={() => setConfirmDelete(false)} />
                    </>
                  ) : (
                    <Button label="Apagar lista" variant="danger" onPress={() => setConfirmDelete(true)} />
                  )}
                </View>
              </>
            )}
            {actionError ? <ErrorBox message={actionError} /> : null}
          </View>
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>Lista vazia</Text>
            <Text style={styles.emptyText}>Toque em “Adicionar anime” para buscar e incluir o primeiro.</Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

function ItemRow({
  item,
  rank,
  isFirst,
  isLast,
  onMove,
  onRemove,
  onNote,
}: {
  item: CustomListItem;
  rank: number | null;
  isFirst: boolean;
  isLast: boolean;
  onMove: (delta: -1 | 1) => void;
  onRemove: () => void;
  onNote: (note: string | null) => void;
}) {
  const [editingNote, setEditingNote] = useState(false);
  const [draft, setDraft] = useState(item.note ?? "");
  const [confirmRemove, setConfirmRemove] = useState(false);
  const meta = [item.format, item.seasonYear].filter(Boolean).join(" · ");

  return (
    <View style={styles.row}>
      <View style={styles.rowMain}>
        {rank != null ? (
          <Text style={[styles.rank, rank <= 3 && styles.rankTop]} accessibilityLabel={`Posição ${rank}`}>
            #{rank}
          </Text>
        ) : null}
        <Link href={{ pathname: "/anime/[id]", params: { id: String(item.anilistMediaId) } }} asChild>
          <Pressable accessibilityRole="link" accessibilityLabel={`Abrir ${item.title}`} style={styles.rowLink}>
            <Cover uri={item.coverUrl} title={item.title} color={item.coverColor} width={56} />
            <View style={{ flex: 1, gap: 3 }}>
              <Text style={styles.itemTitle} numberOfLines={2}>
                {item.title}
              </Text>
              {meta ? <Text style={styles.itemMeta}>{meta}</Text> : null}
              {item.note && !editingNote ? <Text style={styles.note}>“{item.note}”</Text> : null}
            </View>
          </Pressable>
        </Link>
        {rank != null ? (
          <View style={styles.moveCol}>
            <MoveButton glyph="▲" label={`Subir ${item.title}`} disabled={isFirst} onPress={() => onMove(-1)} />
            <MoveButton glyph="▼" label={`Descer ${item.title}`} disabled={isLast} onPress={() => onMove(1)} />
          </View>
        ) : null}
      </View>

      {editingNote ? (
        <View style={{ gap: 8 }}>
          <TextInput
            value={draft}
            onChangeText={setDraft}
            maxLength={LIMITS.note}
            placeholder="Por que esse anime está aqui?"
            placeholderTextColor={colors.textMuted}
            accessibilityLabel={`Comentário sobre ${item.title}`}
            multiline
            autoFocus
            style={[ui.input, { minHeight: 64, textAlignVertical: "top" }]}
          />
          <View style={styles.rowActions}>
            <Button
              label="Cancelar"
              variant="ghost"
              onPress={() => {
                setDraft(item.note ?? "");
                setEditingNote(false);
              }}
            />
            <Button
              label="Salvar comentário"
              variant="outline"
              onPress={() => {
                onNote(draft.trim() || null);
                setEditingNote(false);
              }}
            />
          </View>
        </View>
      ) : (
        <View style={styles.rowActions}>
          <Button
            label={item.note ? "Editar comentário" : "Comentar"}
            variant="ghost"
            onPress={() => {
              setDraft(item.note ?? "");
              setEditingNote(true);
            }}
          />
          {confirmRemove ? (
            <>
              <Button label="Tirar da lista" variant="danger" onPress={onRemove} />
              <Button label="Manter" variant="ghost" onPress={() => setConfirmRemove(false)} />
            </>
          ) : (
            <Button label="Tirar" variant="ghost" onPress={() => setConfirmRemove(true)} accessibilityLabel={`Tirar ${item.title} da lista`} />
          )}
        </View>
      )}
    </View>
  );
}

function MoveButton({
  glyph,
  label,
  disabled,
  onPress,
}: {
  glyph: string;
  label: string;
  disabled: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.move, disabled && { opacity: 0.25 }, pressed && { opacity: 0.6 }]}
    >
      <Text style={styles.moveGlyph}>{glyph}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  header: { gap: 14, paddingBottom: 20 },
  desc: { color: colors.textSoft, fontFamily: fonts.body, fontSize: 15, lineHeight: 21 },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  meta: { color: colors.textMuted, fontFamily: fonts.bodySemiBold, fontSize: 13 },
  badge: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    backgroundColor: colors.accent,
    color: colors.accentText,
    fontFamily: fonts.bodyBold,
    fontSize: 10,
    letterSpacing: 1,
  },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: 10, alignItems: "center" },
  row: {
    gap: 6,
    padding: 12,
    paddingBottom: 4,
    borderWidth: 2,
    borderColor: "rgba(243,239,230,0.3)",
    backgroundColor: colors.surface,
  },
  rowMain: { flexDirection: "row", alignItems: "center", gap: 12 },
  rowLink: { flex: 1, flexDirection: "row", alignItems: "center", gap: 12 },
  rank: {
    minWidth: 52,
    color: colors.textSoft,
    fontFamily: fonts.display,
    fontSize: 34,
    lineHeight: 38,
    textAlign: "center",
  },
  rankTop: { color: colors.accent, textShadowColor: colors.crimson, textShadowOffset: { width: 2, height: 2 }, textShadowRadius: 0 },
  itemTitle: { color: colors.text, fontFamily: fonts.bodySemiBold, fontSize: 15, lineHeight: 19 },
  itemMeta: { color: colors.textMuted, fontFamily: fonts.body, fontSize: 12 },
  note: { color: colors.textSoft, fontFamily: fonts.body, fontSize: 13, fontStyle: "italic" },
  moveCol: { gap: 6 },
  move: {
    width: 44,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "rgba(243,239,230,0.45)",
  },
  moveGlyph: { color: colors.text, fontSize: 14 },
  rowActions: { flexDirection: "row", justifyContent: "flex-end", flexWrap: "wrap", gap: 4 },
  empty: { alignItems: "center", gap: 6, marginTop: 12 },
  emptyTitle: { color: colors.text, fontFamily: fonts.display, fontSize: 24, textTransform: "uppercase" },
  emptyText: { color: colors.textMuted, fontFamily: fonts.body, fontSize: 14, textAlign: "center" },
});
