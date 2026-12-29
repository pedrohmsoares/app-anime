// Editor de arcos: cria e edita as sagas, os arcos e as faixas de episódios de um anime.
// Tudo fica em rascunho na tela e vai para o banco de uma vez no botão Salvar.
import { router } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { fetchAnime, type AnimeDetails } from "@/features/anime/api";
import { useSession } from "@/features/auth/session";
import { displayTitle } from "@/features/search/api";
import { colors, fonts } from "@/theme/tokens";

import { saveArcMap } from "../api";
import {
  buildTimeline,
  formatRange,
  mediaOrder,
  newId,
  sagaRange,
  sortArcs,
  sortSagas,
  validateMap,
  type Arc,
  type ArcMap,
  type MediaInfo,
  type Saga,
} from "../model";
import { useArcMap } from "../useArcMap";
import { Chip, EpisodeField, FILLER, LinkButton, OutlineButton, SolidButton } from "./ui";

type Draft = { title: string; sagas: Saga[]; arcs: Arc[] };
type Selection = { kind: "arc" | "saga"; id: string } | null;

export function ArcEditorScreen({ mediaId }: { mediaId: number }) {
  const insets = useSafeAreaInsets();
  const { token } = useSession();
  const loaded = useArcMap(mediaId);
  const mainId = loaded.map?.mediaId ?? mediaId;
  const [anime, setAnime] = useState<AnimeDetails | null>(null);
  const [edited, setDraft] = useState<Draft | null>(null);
  const [selection, setSelection] = useState<Selection>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    let active = true;
    fetchAnime(mainId).then(
      (a) => active && setAnime(a),
      () => {},
    );
    return () => {
      active = false;
    };
  }, [mainId]);

  // O rascunho começa com o que está salvo; a primeira edição passa a valer só o rascunho
  // (recarregar a tela não apaga o que você digitou).
  const animeTitle = anime ? displayTitle(anime.title) : "";
  const base: Draft | null =
    loaded.loading && !loaded.map
      ? null
      : loaded.map
        ? { title: loaded.map.title, sagas: loaded.map.sagas, arcs: loaded.map.arcs }
        : loaded.error
          ? null
          : { title: animeTitle, sagas: [], arcs: [] };
  const draft = edited ?? base;
  /** Animes que podem receber trechos: o principal e as temporadas relacionadas no AniList. */
  const seasons = useMemo(() => {
    const list: MediaInfo[] = [];
    const add = (id: number, title: string, episodes: number | null) => {
      if (!list.some((m) => m.id === id)) list.push({ id, title, episodes });
    };
    const known = loaded.media;
    add(mainId, known[mainId]?.title ?? (anime ? displayTitle(anime.title) : "Este anime"), known[mainId]?.episodes ?? anime?.episodes ?? null);
    for (const e of anime?.relations?.edges ?? []) {
      if (e.node.type !== "ANIME") continue;
      if (!["SEQUEL", "PREQUEL", "SIDE_STORY", "PARENT", "ALTERNATIVE", "SPIN_OFF"].includes(e.relationType)) continue;
      add(e.node.id, known[e.node.id]?.title ?? displayTitle(e.node.title), known[e.node.id]?.episodes ?? e.node.episodes ?? null);
    }
    for (const m of Object.values(known)) add(m.id, m.title, m.episodes);
    return list;
  }, [anime, loaded.media, mainId]);

  const mediaInfo = useMemo(() => Object.fromEntries(seasons.map((m) => [m.id, m])), [seasons]);

  if (!draft) {
    return (
      <View style={[styles.screen, styles.center]}>
        {loaded.error ? (
          <View style={{ gap: 10, alignItems: "center" }}>
            <Text style={styles.body}>{loaded.error}</Text>
            <SolidButton label="Tentar de novo" onPress={loaded.reload} />
          </View>
        ) : (
          <ActivityIndicator color={colors.accent} size="large" />
        )}
      </View>
    );
  }

  const asMap: ArcMap = { id: loaded.map?.id ?? "", mediaId: mainId, ...draft };
  const sortedArcs = sortArcs(asMap);
  const sortedSagas = sortSagas(draft.sagas, sortedArcs);
  const errors = validateMap(asMap);
  const timeline = buildTimeline(asMap, mediaInfo);
  const fillers = timeline.filter((b) => b.kind === "filler");

  const update = (next: Partial<Draft>) => {
    setDraft({ ...draft, ...next });
    setSaved(false);
  };
  const updateArc = (id: string, patch: Partial<Arc>) =>
    update({ arcs: draft.arcs.map((a) => (a.id === id ? { ...a, ...patch } : a)) });

  const addArc = (sagaId: string | null) => {
    // Começa no primeiro episódio sem arco do anime principal.
    const gap = fillers.find((f) => f.mediaId === mainId);
    const start = gap?.start ?? nextFreeEpisode(asMap, mainId);
    const end = gap?.end != null ? Math.min(gap.end, start + 9) : start;
    const arc: Arc = {
      id: newId(),
      sagaId,
      name: `Arco ${draft.arcs.length + 1}`,
      synopsis: null,
      segments: [{ id: newId(), mediaId: mainId, start, end }],
    };
    update({ arcs: [...draft.arcs, arc] });
    setSelection({ kind: "arc", id: arc.id });
  };

  const addSaga = () => {
    const saga: Saga = { id: newId(), name: `Saga ${draft.sagas.length + 1}` };
    update({ sagas: [...draft.sagas, saga] });
    setSelection({ kind: "saga", id: saga.id });
  };

  const save = async () => {
    if (!token || errors.length) return;
    setSaving(true);
    setSaveError(null);
    try {
      const res = await saveArcMap(token, mainId, {
        title: draft.title.trim(),
        sagas: sortedSagas,
        arcs: sortedArcs,
      });
      if (res.map) setDraft({ title: res.map.title, sagas: res.map.sagas, arcs: res.map.arcs });
      setSaved(true);
    } catch (e) {
      setSaveError(e instanceof Error ? e.message : "Não foi possível salvar.");
    } finally {
      setSaving(false);
    }
  };

  const selectedArc = selection?.kind === "arc" ? draft.arcs.find((a) => a.id === selection.id) : undefined;
  const selectedSaga = selection?.kind === "saga" ? draft.sagas.find((s) => s.id === selection.id) : undefined;
  const contextSagaId = selectedSaga?.id ?? selectedArc?.sagaId ?? null;

  const looseArcs = sortedArcs.filter((a) => !a.sagaId);

  return (
    <View style={styles.screen}>
      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <View style={[styles.wrap, styles.headerRow]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Voltar"
            onPress={() => (router.canGoBack() ? router.back() : router.replace(`/anime/${mainId}`))}
            style={styles.back}
          >
            <Text style={styles.backGlyph}>‹</Text>
          </Pressable>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={styles.kicker}>EDITOR DE ARCOS</Text>
            <Text style={styles.h1} numberOfLines={1} accessibilityRole="header">
              {draft.title || "Novo mapa"}
            </Text>
          </View>
          <SolidButton label={saving ? "Salvando…" : "Salvar"} onPress={save} disabled={saving || errors.length > 0} />
        </View>
      </View>

      <ScrollView contentContainerStyle={[styles.wrap, styles.content, { paddingBottom: insets.bottom + 32 }]}>
        <View style={{ gap: 6 }}>
          <Text style={styles.fieldLabel}>TÍTULO DO MAPA</Text>
          <TextInput
            accessibilityLabel="Título do mapa"
            value={draft.title}
            onChangeText={(title) => update({ title })}
            maxLength={120}
            style={styles.input}
          />
        </View>

        <EditorStrip map={asMap} media={mediaInfo} selectedArcId={selectedArc?.id ?? null} onSelect={(id) => setSelection({ kind: "arc", id })} />

        {fillers.length ? (
          <View style={styles.fillerNote}>
            <View style={styles.fillerSwatch} />
            <Text style={styles.fillerText}>
              Filler: {fillers.map((f) => `${multiLabel(asMap, f.mediaId, mediaInfo)}${formatRange(f.start, f.end)}`).join(", ")}
            </Text>
          </View>
        ) : null}

        {errors.length ? (
          <View style={styles.errors} accessibilityLiveRegion="polite">
            {errors.map((e) => (
              <Text key={e} style={styles.errorText}>
                • {e}
              </Text>
            ))}
          </View>
        ) : null}
        {saveError ? <Text style={styles.errorText}>{saveError}</Text> : null}
        {saved ? <Text style={styles.saved}>Arcos salvos.</Text> : null}

        {looseArcs.length ? (
          <ArcList arcs={looseArcs} map={asMap} media={mediaInfo} selection={selection} onSelect={(id) => setSelection({ kind: "arc", id })} />
        ) : null}

        {sortedSagas.map((saga) => {
          const range = sagaRange(asMap, saga.id);
          const active = selection?.kind === "saga" && selection.id === saga.id;
          return (
            <View key={saga.id} style={{ gap: 6 }}>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                onPress={() => setSelection({ kind: "saga", id: saga.id })}
                style={[styles.sagaHeader, active && { borderBottomColor: colors.accent }]}
              >
                <Text style={[styles.sagaName, active && { color: colors.accent }]} numberOfLines={1}>
                  {saga.name || "Saga sem nome"}
                </Text>
                <Text style={styles.muted}>{range ? formatRange(range.start, range.end) : "sem arcos"}</Text>
              </Pressable>
              <ArcList
                arcs={sortedArcs.filter((a) => a.sagaId === saga.id)}
                map={asMap}
                media={mediaInfo}
                selection={selection}
                onSelect={(id) => setSelection({ kind: "arc", id })}
              />
            </View>
          );
        })}

        <View style={styles.addRow}>
          <LinkButton label="+ Novo arco" onPress={() => addArc(contextSagaId)} />
          <LinkButton label="+ Nova saga" onPress={addSaga} />
        </View>

        {selectedArc ? (
          <ArcSheet
            arc={selectedArc}
            sagas={sortedSagas}
            seasons={seasons}
            mainId={mainId}
            onChange={(patch) => updateArc(selectedArc.id, patch)}
            onDelete={() => {
              update({ arcs: draft.arcs.filter((a) => a.id !== selectedArc.id) });
              setSelection(null);
            }}
            onClose={() => setSelection(null)}
          />
        ) : null}

        {selectedSaga ? (
          <View style={styles.sheet}>
            <View style={styles.sheetHead}>
              <Text style={styles.sheetTitle}>Saga</Text>
              <LinkButton label="Fechar" onPress={() => setSelection(null)} />
            </View>
            <Field label="Nome">
              <TextInput
                accessibilityLabel="Nome da saga"
                value={selectedSaga.name}
                maxLength={120}
                onChangeText={(name) =>
                  update({ sagas: draft.sagas.map((s) => (s.id === selectedSaga.id ? { ...s, name } : s)) })
                }
                style={styles.input}
              />
            </Field>
            <Text style={styles.muted}>A faixa de episódios da saga vem dos arcos dela.</Text>
            <View style={styles.sheetActions}>
              <OutlineButton label="+ Arco nesta saga" dashed onPress={() => addArc(selectedSaga.id)} style={{ flex: 1 }} />
              <OutlineButton
                label="Apagar saga"
                danger
                onPress={() => {
                  update({
                    sagas: draft.sagas.filter((s) => s.id !== selectedSaga.id),
                    arcs: draft.arcs.map((a) => (a.sagaId === selectedSaga.id ? { ...a, sagaId: null } : a)),
                  });
                  setSelection(null);
                }}
              />
            </View>
            <Text style={styles.muted}>Apagar a saga mantém os arcos dela, sem saga.</Text>
          </View>
        ) : null}

        {!draft.arcs.length ? (
          <Text style={styles.body}>
            Comece com “+ Novo arco”. Cada arco é uma faixa de episódios; o que ficar fora das faixas conta como filler.
          </Text>
        ) : null}
      </ScrollView>
    </View>
  );
}

function multiLabel(map: ArcMap, mediaId: number, media: Record<number, MediaInfo | undefined>) {
  return mediaOrder(map).length > 1 ? `${media[mediaId]?.title ?? "?"} ` : "";
}

function nextFreeEpisode(map: ArcMap, mediaId: number) {
  let max = 0;
  for (const a of map.arcs) for (const s of a.segments) if (s.mediaId === mediaId) max = Math.max(max, s.end ?? s.start);
  return max + 1;
}

/** Faixa do topo do editor: cada anime numa barra, com arcos, filler e o arco selecionado em dourado. */
function EditorStrip({
  map,
  media,
  selectedArcId,
  onSelect,
}: {
  map: ArcMap;
  media: Record<number, MediaInfo | undefined>;
  selectedArcId: string | null;
  onSelect: (arcId: string) => void;
}) {
  const timeline = buildTimeline(map, media);
  const order = mediaOrder(map);
  if (!timeline.length) return null;
  return (
    <View style={{ gap: 8 }}>
      {order.map((mediaId) => {
        const blocks = timeline.filter((b) => b.mediaId === mediaId);
        if (!blocks.length) return null;
        return (
          <View key={mediaId} style={{ gap: 4 }}>
            {order.length > 1 ? <Text style={styles.muted}>{media[mediaId]?.title}</Text> : null}
            <View style={styles.strip}>
              {blocks.map((b) => {
                const len = b.end == null ? 20 : Math.max(1, b.end - b.start + 1);
                const selected = b.arcId != null && b.arcId === selectedArcId;
                const style = [
                  styles.stripBlock,
                  { flexGrow: len },
                  b.kind === "filler" ? styles.stripFiller : null,
                  selected ? { backgroundColor: colors.accent } : null,
                  b.end == null ? { backgroundColor: "rgba(243,239,230,0.35)" } : null,
                ];
                return b.arcId ? (
                  <Pressable
                    key={b.key}
                    accessibilityRole="button"
                    accessibilityLabel={`Arco ${map.arcs.find((a) => a.id === b.arcId)?.name}, ${formatRange(b.start, b.end)}`}
                    onPress={() => onSelect(b.arcId!)}
                    style={style}
                  />
                ) : (
                  <View key={b.key} style={style} accessibilityLabel={`Filler ${formatRange(b.start, b.end)}`} />
                );
              })}
            </View>
          </View>
        );
      })}
    </View>
  );
}

function ArcList({
  arcs,
  map,
  media,
  selection,
  onSelect,
}: {
  arcs: Arc[];
  map: ArcMap;
  media: Record<number, MediaInfo | undefined>;
  selection: Selection;
  onSelect: (id: string) => void;
}) {
  return (
    <View style={{ gap: 6 }}>
      {arcs.map((arc) => {
        const active = selection?.kind === "arc" && selection.id === arc.id;
        const open = arc.segments.some((s) => s.end == null);
        return (
          <Pressable
            key={arc.id}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            onPress={() => onSelect(arc.id)}
            style={[styles.arcItem, open && styles.arcOpen, active && styles.arcActive]}
          >
            <Text style={[styles.arcName, active && { color: colors.accentText }]} numberOfLines={1}>
              {arc.name || "Arco sem nome"}
            </Text>
            <Text style={[styles.arcRange, active && { color: colors.accentText }]}>
              {arc.segments
                .map((s) => `${multiLabel(map, s.mediaId, media)}${formatRange(s.start, s.end)}`)
                .join(" + ")}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function ArcSheet({
  arc,
  sagas,
  seasons,
  mainId,
  onChange,
  onDelete,
  onClose,
}: {
  arc: Arc;
  sagas: Saga[];
  seasons: MediaInfo[];
  mainId: number;
  onChange: (patch: Partial<Arc>) => void;
  onDelete: () => void;
  onClose: () => void;
}) {
  const [picking, setPicking] = useState(false);
  const total = arc.segments.reduce<number | null>(
    (sum, s) => (sum == null || s.end == null ? null : sum + s.end - s.start + 1),
    0,
  );
  const setSegment = (id: string, patch: Partial<Arc["segments"][number]>) =>
    onChange({ segments: arc.segments.map((s) => (s.id === id ? { ...s, ...patch } : s)) });
  const title = (id: number) => seasons.find((m) => m.id === id)?.title ?? `Anime ${id}`;

  return (
    <View style={styles.sheet}>
      <View style={styles.sheetHead}>
        <Text style={styles.sheetTitle} numberOfLines={1}>
          {arc.name || "Arco"}
        </Text>
        <Text style={styles.muted}>{total == null ? "em andamento" : `${total} episódios`}</Text>
      </View>

      <Field label="Nome">
        <TextInput accessibilityLabel="Nome do arco" value={arc.name} maxLength={120} onChangeText={(name) => onChange({ name })} style={styles.input} />
      </Field>

      <Field label="Saga">
        <View style={styles.chips}>
          <Chip label="Sem saga" active={!arc.sagaId} onPress={() => onChange({ sagaId: null })} />
          {sagas.map((s) => (
            <Chip key={s.id} label={s.name || "Saga sem nome"} active={arc.sagaId === s.id} onPress={() => onChange({ sagaId: s.id })} />
          ))}
        </View>
      </Field>

      {arc.segments.map((seg) => {
        const max = seasons.find((m) => m.id === seg.mediaId)?.episodes ?? null;
        return (
          <View key={seg.id} style={styles.segment}>
            {seg.mediaId !== mainId || arc.segments.length > 1 ? (
              <View style={styles.segmentHead}>
                <Text style={styles.segmentTitle} numberOfLines={1}>
                  {title(seg.mediaId)}
                </Text>
                {arc.segments.length > 1 ? (
                  <LinkButton label="Tirar trecho" onPress={() => onChange({ segments: arc.segments.filter((s) => s.id !== seg.id) })} />
                ) : null}
              </View>
            ) : null}
            <View style={styles.epRow}>
              <EpisodeField label="Ep início" value={seg.start} onChange={(v) => setSegment(seg.id, { start: v ?? 1 })} />
              <EpisodeField
                label="Ep fim"
                value={seg.end}
                allowEmpty
                emptyLabel="em andamento"
                min={seg.start}
                onChange={(v) => setSegment(seg.id, { end: v })}
              />
            </View>
            <View style={styles.chips}>
              <Chip
                label="Em andamento"
                active={seg.end == null}
                onPress={() => setSegment(seg.id, { end: seg.end == null ? (max ?? seg.start) : null })}
              />
              {max ? <Text style={styles.muted}>{max} episódios lançados</Text> : null}
            </View>
          </View>
        );
      })}

      {picking ? (
        <Field label="Trecho em qual temporada?">
          <View style={styles.chips}>
            {seasons.map((m) => (
              <Chip
                key={m.id}
                label={m.title}
                onPress={() => {
                  onChange({
                    segments: [...arc.segments, { id: newId(), mediaId: m.id, start: 1, end: m.episodes ?? 1 }],
                  });
                  setPicking(false);
                }}
              />
            ))}
          </View>
        </Field>
      ) : null}

      <Field label="Sinopse curta (opcional)">
        <TextInput
          accessibilityLabel="Sinopse do arco"
          value={arc.synopsis ?? ""}
          onChangeText={(synopsis) => onChange({ synopsis: synopsis || null })}
          maxLength={2000}
          multiline
          style={[styles.input, { minHeight: 80, paddingTop: 10, textAlignVertical: "top" }]}
        />
      </Field>

      <View style={styles.sheetActions}>
        <OutlineButton label="+ Trecho de outra temporada" dashed onPress={() => setPicking((v) => !v)} style={{ flex: 1 }} />
        <OutlineButton label="Apagar arco" danger onPress={onDelete} />
      </View>
      <LinkButton label="Fechar" onPress={onClose} />
    </View>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={styles.fieldLabel}>{label.toUpperCase()}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  center: { alignItems: "center", justifyContent: "center", padding: 18 },
  wrap: { width: "100%", maxWidth: 720, alignSelf: "center", paddingHorizontal: 16 },
  header: {
    borderBottomWidth: 2,
    borderBottomColor: colors.text,
    paddingBottom: 12,
    backgroundColor: "rgba(200,16,46,0.14)",
  },
  headerRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  back: {
    width: 44,
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.3)",
    alignItems: "center",
    justifyContent: "center",
  },
  backGlyph: { color: colors.text, fontSize: 26, lineHeight: 28 },
  kicker: { color: colors.accent, fontFamily: fonts.bodyBold, fontSize: 11, letterSpacing: 1.5 },
  h1: { color: colors.text, fontFamily: fonts.display, fontSize: 24, textTransform: "uppercase" },
  content: { gap: 14, paddingTop: 14 },
  body: { color: colors.textSoft, fontFamily: fonts.body, fontSize: 14, lineHeight: 21 },
  muted: { color: colors.textMuted, fontFamily: fonts.body, fontSize: 12 },
  fieldLabel: { color: colors.textSoft, fontFamily: fonts.bodyBold, fontSize: 12, letterSpacing: 1 },
  input: {
    minHeight: 46,
    paddingHorizontal: 12,
    backgroundColor: colors.surface2,
    borderWidth: 2,
    borderColor: colors.text,
    color: colors.text,
    fontFamily: fonts.bodySemiBold,
    fontSize: 16,
  },
  strip: { flexDirection: "row", height: 26, gap: 2, borderWidth: 2, borderColor: colors.text, padding: 0 },
  stripBlock: { flexBasis: 0, minWidth: 3, backgroundColor: colors.text },
  stripFiller: { backgroundColor: FILLER, opacity: 0.75 },
  fillerNote: { flexDirection: "row", alignItems: "center", gap: 8 },
  fillerSwatch: { width: 14, height: 14, backgroundColor: FILLER, borderWidth: 1.5, borderColor: FILLER },
  fillerText: { flex: 1, color: FILLER, fontFamily: fonts.bodyBold, fontSize: 12 },
  errors: { gap: 4, padding: 10, borderWidth: 2, borderColor: colors.danger },
  errorText: { color: colors.danger, fontFamily: fonts.bodySemiBold, fontSize: 13 },
  saved: { color: colors.accent, fontFamily: fonts.bodyBold, fontSize: 13 },
  sagaHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "baseline",
    gap: 10,
    minHeight: 44,
    paddingTop: 8,
    borderBottomWidth: 2,
    borderBottomColor: colors.crimson,
  },
  sagaName: { flex: 1, color: colors.text, fontFamily: fonts.display, fontSize: 18, textTransform: "uppercase" },
  arcItem: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: "rgba(243,239,230,0.3)",
  },
  arcOpen: { borderStyle: "dashed", borderColor: "rgba(243,239,230,0.5)" },
  arcActive: {
    backgroundColor: colors.accent,
    borderColor: colors.background,
    borderWidth: 2,
    borderStyle: "solid",
    boxShadow: `3px 3px 0 ${colors.text}`,
    transform: [{ skewX: "-4deg" }],
  },
  arcName: { flex: 1, color: colors.text, fontFamily: fonts.bodyBold, fontSize: 15 },
  arcRange: { color: colors.text, fontFamily: fonts.body, fontSize: 12 },
  addRow: { flexDirection: "row", gap: 18 },
  sheet: {
    gap: 12,
    padding: 16,
    backgroundColor: colors.surface,
    borderTopWidth: 2,
    borderColor: colors.text,
    boxShadow: `0 -6px 0 ${colors.crimson}`,
    marginTop: 8,
  },
  sheetHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 10 },
  sheetTitle: { flex: 1, color: colors.text, fontFamily: fonts.display, fontSize: 28, textTransform: "uppercase" },
  sheetActions: { flexDirection: "row", gap: 10 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8, alignItems: "center" },
  segment: { gap: 10, paddingTop: 4 },
  segmentHead: { flexDirection: "row", alignItems: "center", gap: 10 },
  segmentTitle: { flex: 1, color: colors.accent, fontFamily: fonts.bodyBold, fontSize: 13 },
  epRow: { flexDirection: "row", gap: 10 },
});
