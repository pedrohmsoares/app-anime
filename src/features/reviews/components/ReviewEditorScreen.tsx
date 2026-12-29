// Editor de resenha: texto com barra de formatação, nota, critérios opcionais,
// aviso de spoiler e rascunho salvo sozinho alguns segundos depois de cada mudança.
import { router } from "expo-router";
import { useCallback, useEffect, useRef, useState, type ComponentRef } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAnime } from "@/features/anime/useAnime";
import { useSession } from "@/features/auth/session";
import { displayTitle } from "@/features/search/api";
import { colors, fonts } from "@/theme/tokens";

import { createReview, fetchReviewFor, saveReview } from "../api";
import {
  BODY_MAX,
  CRITERIA,
  TITLE_MAX,
  criteriaAverage,
  formatScore,
  wordCount,
  type Criteria,
  type Review,
  type ReviewDraft,
  type ReviewStatus,
  type ReviewTarget,
} from "../model";
import { ReviewText } from "./ReviewText";
import { Button, ScorePicker, Toggle, TopBar } from "./ui";

const AUTOSAVE_MS = 2500;

type Fields = {
  title: string;
  body: string;
  score: number | null;
  criteria: Criteria;
  useCriteria: boolean;
  hasSpoilers: boolean;
};

const EMPTY: Fields = { title: "", body: "", score: null, criteria: {}, useCriteria: false, hasSpoilers: false };

function fromReview(r: Review): Fields {
  return {
    title: r.title ?? "",
    body: r.body,
    score: r.score,
    criteria: r.criteria ?? {},
    useCriteria: !!r.criteria && Object.keys(r.criteria).length > 0,
    hasSpoilers: r.hasSpoilers,
  };
}

export function ReviewEditorScreen({ mediaId, target }: { mediaId: number; target: ReviewTarget }) {
  const { token } = useSession();
  const { anime } = useAnime(mediaId);
  const insets = useSafeAreaInsets();

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [fields, setFields] = useState<Fields>(EMPTY);
  const [saved, setSaved] = useState<Review | null>(null);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [tab, setTab] = useState<"write" | "preview">("write");
  // Cursor atual (só leitura) e um cursor forçado depois de usar a barra de formatação.
  const selection = useRef({ start: 0, end: 0 });
  const [forcedSelection, setForcedSelection] = useState<{ start: number; end: number } | undefined>();
  const fieldsRef = useRef<Fields>(EMPTY);
  const bodyInput = useRef<ComponentRef<typeof TextInput>>(null);

  /** Na web o onSelectionChange nem sempre dispara; lê direto do campo do navegador. */
  const currentSelection = () => {
    const el = bodyInput.current as unknown as { selectionStart?: number; selectionEnd?: number } | null;
    if (Platform.OS === "web" && typeof el?.selectionStart === "number") {
      return { start: el.selectionStart, end: el.selectionEnd ?? el.selectionStart };
    }
    return selection.current;
  };

  const savedRef = useRef<Review | null>(null);
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const version = useRef(0);

  const targetKey = target.type === "anime" ? "anime" : `${target.type}:${target.id}`;

  // Carrega a resenha que já existe para este alvo, se houver.
  useEffect(() => {
    if (!token) return;
    let active = true;
    fetchReviewFor(token, mediaId, target).then(
      (r) => {
        if (!active) return;
        savedRef.current = r;
        setSaved(r);
        if (r) {
          fieldsRef.current = fromReview(r);
          setFields(fieldsRef.current);
        }
        setLoading(false);
      },
      (e: unknown) => {
        if (!active) return;
        setLoadError(e instanceof Error ? e.message : "Não foi possível carregar.");
        setLoading(false);
      },
    );
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, mediaId, targetKey]);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const mediaTitle = anime ? displayTitle(anime.title) : (saved?.mediaTitle ?? "");
  const cover = anime?.coverImage?.large ?? anime?.coverImage?.medium ?? saved?.mediaCoverUrl ?? null;
  const targetName = target.type === "anime" ? null : (target.name ?? saved?.targetName ?? null);
  const isPublished = saved?.status === "published";

  const buildDraft = useCallback(
    (f: Fields, status: ReviewStatus): ReviewDraft => ({
      mediaId,
      target,
      mediaTitle: mediaTitle || `Anime ${mediaId}`,
      mediaCoverUrl: cover,
      title: f.title.trim() || null,
      body: f.body,
      score: f.score,
      criteria: f.useCriteria ? f.criteria : null,
      hasSpoilers: f.hasSpoilers,
      status,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [mediaId, targetKey, mediaTitle, cover],
  );

  /** Grava em fila, uma chamada por vez, para não criar duas resenhas. */
  const persist = useCallback(
    (f: Fields, status: ReviewStatus) => {
      if (!token) return Promise.reject(new Error("Sessão expirada"));
      const myVersion = version.current;
      const job = queue.current.then(async () => {
        setSaving(true);
        setSaveError(null);
        try {
          const draft = buildDraft(f, status);
          const current = savedRef.current;
          const r = current ? await saveReview(token, current.id, draft) : await createReview(token, draft);
          savedRef.current = r;
          setSaved(r);
          if (myVersion === version.current) setDirty(false);
          return r;
        } catch (e) {
          setSaveError(e instanceof Error ? e.message : "Não foi possível salvar.");
          throw e;
        } finally {
          setSaving(false);
        }
      });
      queue.current = job.catch(() => {});
      return job;
    },
    [token, buildDraft],
  );

  const update = (patch: Partial<Fields>) => {
    const next = { ...fieldsRef.current, ...patch };
    fieldsRef.current = next;
    setFields(next);
    version.current += 1;
    setDirty(true);
    // Rascunho salva sozinho. Resenha publicada só muda quando você toca em Salvar.
    if (savedRef.current?.status !== "published") {
      if (timer.current) clearTimeout(timer.current);
      const hasContent = next.body.trim() || next.title.trim() || next.score != null;
      if (hasContent) {
        timer.current = setTimeout(() => {
          persist(fieldsRef.current, "draft").catch(() => {});
        }, AUTOSAVE_MS);
      }
    }
  };

  const submit = async (status: ReviewStatus) => {
    if (timer.current) clearTimeout(timer.current);
    try {
      const r = await persist(fieldsRef.current, status);
      if (status === "published") router.replace({ pathname: "/reviews/[id]", params: { id: r.id } });
    } catch {
      // A mensagem já aparece em saveError.
    }
  };

  /** Barra de formatação: envolve o trecho selecionado, ou insere no cursor. */
  const wrap = (open: string, close = open, placeholder = "texto") => {
    const { start, end } = currentSelection();
    const text = fieldsRef.current.body;
    const chosen = text.slice(start, end) || placeholder;
    const body = text.slice(0, start) + open + chosen + close + text.slice(end);
    update({ body });
    const caret = start + open.length + chosen.length + close.length;
    selection.current = { start: caret, end: caret };
    setForcedSelection({ start: caret, end: caret });
  };

  const prefixLine = (prefix: string) => {
    const text = fieldsRef.current.body;
    const pos = currentSelection().start;
    const lineStart = text.lastIndexOf("\n", pos - 1) + 1;
    const body = text.slice(0, lineStart) + prefix + text.slice(lineStart);
    update({ body });
    const caret = pos + prefix.length;
    selection.current = { start: caret, end: caret };
    setForcedSelection({ start: caret, end: caret });
  };

  const words = wordCount(fields.body);
  const suggested = fields.useCriteria ? criteriaAverage(fields.criteria) : null;
  const canPublish = !!fields.body.trim() && !saving;

  const status = saving
    ? "Salvando…"
    : saveError
      ? saveError
      : dirty
        ? isPublished
          ? "Alterações não salvas"
          : "Rascunho será salvo em instantes"
        : saved
          ? `Salvo às ${new Date(saved.updatedAt).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}`
          : "Nada salvo ainda";

  if (loading || loadError) {
    return (
      <View style={styles.screen}>
        <TopBar title="Resenha" fallback={{ pathname: "/anime/[id]", params: { id: String(mediaId) } }} />
        <View style={styles.center}>
          {loading ? <ActivityIndicator color={colors.accent} /> : <Text style={styles.error}>{loadError}</Text>}
        </View>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <TopBar
        title={saved ? "Editar resenha" : "Nova resenha"}
        fallback={{ pathname: "/anime/[id]", params: { id: String(mediaId) } }}
      />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 32 }]}
        >
          <View style={styles.inner}>
            <View style={{ gap: 2 }}>
              <Text style={styles.media} numberOfLines={2}>
                {mediaTitle || "Carregando anime…"}
              </Text>
              {targetName ? (
                <Text style={styles.target}>
                  {target.type === "arc" ? "Arco" : "Saga"}: {targetName}
                </Text>
              ) : null}
            </View>

            <TextInput
              accessibilityLabel="Título da resenha"
              value={fields.title}
              onChangeText={(title) => update({ title })}
              placeholder="Título (opcional)"
              placeholderTextColor={colors.textMuted}
              maxLength={TITLE_MAX}
              style={styles.titleInput}
            />

            <View style={styles.tabs}>
              {(["write", "preview"] as const).map((t) => (
                <Pressable
                  key={t}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: tab === t }}
                  onPress={() => setTab(t)}
                  style={[styles.tab, tab === t && styles.tabActive]}
                >
                  <Text style={[styles.tabText, tab === t && { color: colors.accentText }]}>
                    {t === "write" ? "Escrever" : "Visualizar"}
                  </Text>
                </Pressable>
              ))}
            </View>

            {tab === "write" ? (
              <View style={styles.editorBox}>
                <ScrollView horizontal keyboardShouldPersistTaps="always" contentContainerStyle={styles.toolbar}>
                  <ToolButton label="B" a11y="Negrito" bold onPress={() => wrap("**")} />
                  <ToolButton label="I" a11y="Itálico" italic onPress={() => wrap("*")} />
                  <ToolButton label="Spoiler" a11y="Marcar spoiler" onPress={() => wrap("||", "||", "spoiler")} />
                  <ToolButton label="Título" a11y="Título de seção" onPress={() => prefixLine("## ")} />
                  <ToolButton label="❝" a11y="Citação" onPress={() => prefixLine("> ")} />
                  <ToolButton label="• Lista" a11y="Lista" onPress={() => prefixLine("- ")} />
                </ScrollView>
                <TextInput
                  ref={bodyInput}
                  accessibilityLabel="Texto da resenha"
                  value={fields.body}
                  onChangeText={(body) => update({ body })}
                  selection={forcedSelection}
                  onSelectionChange={(e) => {
                    selection.current = e.nativeEvent.selection;
                    if (forcedSelection) setForcedSelection(undefined);
                  }}
                  placeholder="O que você achou? Use a barra acima para negrito, itálico e spoilers."
                  placeholderTextColor={colors.textMuted}
                  maxLength={BODY_MAX}
                  multiline
                  textAlignVertical="top"
                  style={styles.bodyInput}
                />
              </View>
            ) : (
              <View style={[styles.editorBox, { padding: 14 }]}>
                <ReviewText source={fields.body} />
              </View>
            )}
            <Text style={styles.muted}>
              {words} {words === 1 ? "palavra" : "palavras"} · ||texto|| vira spoiler oculto
            </Text>

            <View style={styles.section}>
              <Text style={styles.label}>NOTA DA RESENHA</Text>
              <View style={styles.scoreRow}>
                <ScorePicker label="Nota" value={fields.score} onChange={(score) => update({ score })} />
                {suggested != null && suggested !== fields.score ? (
                  <Button
                    label={`Usar média dos critérios (${formatScore(suggested)})`}
                    variant="link"
                    onPress={() => update({ score: suggested })}
                  />
                ) : null}
              </View>
              <Text style={styles.muted}>De 0 a 10. Não muda a sua nota no AniList.</Text>
            </View>

            <View style={styles.section}>
              <Toggle
                label="Notas por critério"
                hint="Para uma crítica mais completa: história, personagens, animação, trilha e ritmo."
                value={fields.useCriteria}
                onChange={(useCriteria) => update({ useCriteria })}
              />
              {fields.useCriteria ? (
                <View style={{ gap: 8 }}>
                  {CRITERIA.map((c) => (
                    <View key={c.key} style={styles.criterionRow}>
                      <Text style={styles.criterionLabel}>{c.label}</Text>
                      <ScorePicker
                        compact
                        label={c.label}
                        value={fields.criteria[c.key] ?? null}
                        onChange={(v) => {
                          const criteria = { ...fields.criteria };
                          if (v == null) delete criteria[c.key];
                          else criteria[c.key] = v;
                          update({ criteria });
                        }}
                      />
                    </View>
                  ))}
                </View>
              ) : null}
            </View>

            <View style={styles.section}>
              <Toggle
                label="Tem spoilers"
                hint="A resenha inteira fica escondida até você tocar para ler."
                value={fields.hasSpoilers}
                onChange={(hasSpoilers) => update({ hasSpoilers })}
              />
            </View>

            <Text style={[styles.status, saveError ? { color: colors.danger } : null]} accessibilityLiveRegion="polite">
              {status}
            </Text>

            <View style={styles.actions}>
              {isPublished ? (
                <>
                  <Button label="Salvar alterações" disabled={!canPublish} onPress={() => submit("published")} />
                  <Button label="Voltar para rascunho" variant="outline" disabled={saving} onPress={() => submit("draft")} />
                </>
              ) : (
                <>
                  <Button label="Publicar" disabled={!canPublish} onPress={() => submit("published")} />
                  <Button label="Salvar rascunho" variant="outline" disabled={saving || !dirty} onPress={() => submit("draft")} />
                </>
              )}
            </View>
            {!fields.body.trim() ? <Text style={styles.muted}>Escreva o texto para poder publicar.</Text> : null}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

function ToolButton({
  label,
  a11y,
  onPress,
  bold,
  italic,
}: {
  label: string;
  a11y: string;
  onPress: () => void;
  bold?: boolean;
  italic?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={a11y}
      onPress={onPress}
      style={({ pressed }) => [styles.tool, pressed && { backgroundColor: colors.surface2 }]}
    >
      <Text style={[styles.toolText, bold && { fontFamily: fonts.bodyBold }, italic && { fontStyle: "italic" }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  center: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24 },
  content: { padding: 16, alignItems: "center" },
  inner: { width: "100%", maxWidth: 720, gap: 14 },
  media: { color: colors.text, fontFamily: fonts.display, fontSize: 24, textTransform: "uppercase" },
  target: { color: colors.accent, fontFamily: fonts.bodySemiBold, fontSize: 14 },
  titleInput: {
    minHeight: 50,
    paddingHorizontal: 12,
    color: colors.text,
    fontFamily: fonts.bodySemiBold,
    fontSize: 18,
    borderWidth: 2,
    borderColor: colors.text,
    backgroundColor: colors.surface,
  },
  tabs: { flexDirection: "row", gap: 8 },
  tab: { minHeight: 40, paddingHorizontal: 14, justifyContent: "center", borderWidth: 2, borderColor: "rgba(243,239,230,0.35)" },
  tabActive: { backgroundColor: colors.accent, borderColor: colors.background },
  tabText: { color: colors.text, fontFamily: fonts.bodySemiBold, fontSize: 13 },
  editorBox: { borderWidth: 2, borderColor: colors.text, backgroundColor: colors.surface, boxShadow: `4px 4px 0 ${colors.crimson}` },
  toolbar: { flexDirection: "row", borderBottomWidth: 1, borderBottomColor: "rgba(243,239,230,0.3)" },
  tool: {
    minWidth: 44,
    minHeight: 44,
    paddingHorizontal: 12,
    alignItems: "center",
    justifyContent: "center",
    borderRightWidth: 1,
    borderRightColor: "rgba(243,239,230,0.2)",
  },
  toolText: { color: colors.text, fontFamily: fonts.bodySemiBold, fontSize: 14 },
  bodyInput: {
    minHeight: 280,
    padding: 14,
    color: colors.textSoft,
    fontFamily: fonts.body,
    fontSize: 16,
    lineHeight: 24,
  },
  section: { gap: 10, paddingTop: 12, borderTopWidth: 1, borderTopColor: "rgba(243,239,230,0.2)" },
  label: { color: colors.textSoft, fontFamily: fonts.bodyBold, fontSize: 12, letterSpacing: 1 },
  scoreRow: { flexDirection: "row", alignItems: "center", gap: 12, flexWrap: "wrap" },
  criterionRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
  criterionLabel: { color: colors.text, fontFamily: fonts.bodySemiBold, fontSize: 14 },
  muted: { color: colors.textMuted, fontFamily: fonts.body, fontSize: 12 },
  status: { color: colors.textMuted, fontFamily: fonts.bodySemiBold, fontSize: 13 },
  error: { color: colors.danger, fontFamily: fonts.bodySemiBold, fontSize: 14, textAlign: "center" },
  actions: { flexDirection: "row", gap: 10, flexWrap: "wrap" },
});
