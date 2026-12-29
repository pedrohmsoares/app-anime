import { Image } from "expo-image";
import { router } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ArcsSection } from "@/features/arcs/components/ArcsSection";
import { AnimeCard, AnimeCover } from "@/features/search/components/AnimeCard";
import { displayTitle, formatLabel } from "@/features/search/api";
import { colors, fonts } from "@/theme/tokens";

import { plainDescription, relationLabel, statusLabel, type AnimeDetails } from "../api";
import { useAnime } from "../useAnime";

type Tab = "overview" | "arcs" | "reviews";

const TABS: { id: Tab; label: string }[] = [
  { id: "overview", label: "Visão geral" },
  { id: "arcs", label: "Arcos" },
  { id: "reviews", label: "Resenhas" },
];

export function AnimeScreen({ id }: { id: number }) {
  const { anime, error, retry } = useAnime(id);

  if (!anime) {
    return (
      <View style={[styles.screen, styles.center]}>
        {error ? (
          <View style={styles.message}>
            <Text style={styles.messageTitle}>Não deu para abrir este anime</Text>
            <Text style={styles.body}>{error}</Text>
            <View style={{ flexDirection: "row", gap: 10 }}>
              <SolidButton label="Tentar de novo" onPress={retry} />
              <OutlineButton label="Voltar" onPress={goBack} />
            </View>
          </View>
        ) : (
          <ActivityIndicator color={colors.accent} size="large" />
        )}
      </View>
    );
  }

  return <AnimeContent anime={anime} />;
}

function goBack() {
  if (router.canGoBack()) router.back();
  else router.replace("/search");
}

function AnimeContent({ anime }: { anime: AnimeDetails }) {
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<Tab>("overview");
  const title = displayTitle(anime.title);
  const accent = anime.coverImage?.color ?? colors.crimson;
  const studio = anime.studios?.nodes[0]?.name;
  const meta = [formatLabel(anime.format), anime.seasonYear, studio, statusLabel(anime.status)]
    .filter(Boolean)
    .join(" · ");

  return (
    <ScrollView style={styles.screen} contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}>
      {/* Topo: banner do AniList sobre a cor da capa */}
      <View style={[styles.hero, { backgroundColor: accent }]}>
        {anime.bannerImage ? (
          <Image source={anime.bannerImage} style={StyleSheet.absoluteFill} contentFit="cover" accessibilityIgnoresInvertColors />
        ) : null}
        <View style={[StyleSheet.absoluteFill, styles.heroShade]} />
        <View style={styles.heroFade} />

        <View style={[styles.wrap, styles.heroBar, { paddingTop: insets.top + 14 }]}>
          <IconButton label="Voltar" glyph="‹" onPress={goBack} />
          {anime.siteUrl ? (
            <IconButton
              label="Abrir no AniList"
              glyph="↗"
              onPress={() => WebBrowser.openBrowserAsync(anime.siteUrl!)}
            />
          ) : null}
        </View>

        <View style={[styles.wrap, styles.heroInfo]}>
          <View style={styles.heroCover}>
            <AnimeCover
              uri={anime.coverImage?.extraLarge ?? anime.coverImage?.large}
              title={title}
              color={anime.coverImage?.color}
              shadow={5}
            />
          </View>
          <View style={styles.heroText}>
            <Text style={styles.h1} accessibilityRole="header">
              {title}
            </Text>
            {meta ? <Text style={styles.heroMeta}>{meta}</Text> : null}
          </View>
        </View>
      </View>

      <View style={styles.wrap}>
        <View style={styles.stats}>
          <Stat label="Episódios" value={anime.episodes ? String(anime.episodes) : "?"} />
          <Stat label="Duração" value={anime.duration ? `${anime.duration} min` : "?"} />
          <Stat
            label="Média AniList"
            value={anime.averageScore ? (anime.averageScore / 10).toFixed(1) : "—"}
            highlight
          />
        </View>

        {/* Espaço da feature Listas: status, episódio e nota entram aqui. */}

        <View style={styles.tabs} accessibilityRole="tablist">
          {TABS.map((t) => {
            const active = t.id === tab;
            return (
              <Pressable
                key={t.id}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                onPress={() => setTab(t.id)}
                style={[styles.tab, active && styles.tabActive]}
              >
                <Text style={[styles.tabText, active && styles.tabTextActive]}>{t.label}</Text>
              </Pressable>
            );
          })}
        </View>

        {tab === "overview" ? <Overview anime={anime} /> : null}
        {tab === "arcs" ? <ArcsSection mediaId={anime.id} /> : null}
        {/* A feature de resenhas vai montar <ReviewSection mediaId={anime.id} /> aqui. */}
        {tab === "reviews" ? <ComingSoon text="As resenhas deste anime aparecem aqui." /> : null}
      </View>
    </ScrollView>
  );
}

function Overview({ anime }: { anime: AnimeDetails }) {
  const [expanded, setExpanded] = useState(false);
  const description = plainDescription(anime.description);
  const relations = (anime.relations?.edges ?? []).filter((e) => e.node.type === "ANIME");

  return (
    <View style={{ gap: 24 }}>
      <View style={{ gap: 10 }}>
        <Text style={styles.h2}>Sinopse</Text>
        {description ? (
          <>
            <Text style={styles.body} numberOfLines={expanded ? undefined : 5}>
              {description}
            </Text>
            {description.length > 280 ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => setExpanded((v) => !v)}
                style={styles.readMore}
              >
                <Text style={styles.readMoreText}>{expanded ? "Ler menos" : "Ler mais"}</Text>
              </Pressable>
            ) : null}
          </>
        ) : (
          <Text style={styles.muted}>Sem sinopse no AniList.</Text>
        )}
        {anime.genres.length ? (
          <View style={styles.genres}>
            {anime.genres.map((g) => (
              <Text key={g} style={styles.genre}>
                {g}
              </Text>
            ))}
          </View>
        ) : null}
      </View>

      {relations.length ? (
        <View style={{ gap: 10 }}>
          <Text style={styles.h2}>Relacionados</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingBottom: 6 }}>
            {relations.map((r) => (
              <View key={`${r.relationType}-${r.node.id}`} style={{ width: 110, gap: 6 }}>
                <Text style={styles.relation}>{relationLabel(r.relationType).toUpperCase()}</Text>
                <AnimeCard anime={r.node} />
              </View>
            ))}
          </ScrollView>
        </View>
      ) : null}
    </View>
  );
}

function Stat({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <View style={[styles.stat, highlight && styles.statHighlight]}>
      <Text style={[styles.statLabel, highlight && { color: colors.accentText }]}>{label.toUpperCase()}</Text>
      <Text style={[styles.statValue, highlight && { color: colors.accentText }]}>{value}</Text>
    </View>
  );
}

function ComingSoon({ text }: { text: string }) {
  return (
    <View style={styles.message}>
      <Text style={styles.messageTitle}>Em breve</Text>
      <Text style={styles.body}>{text}</Text>
    </View>
  );
}

function IconButton({ label, glyph, onPress }: { label: string; glyph: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.iconButton, pressed && { opacity: 0.7 }]}
    >
      <Text style={styles.iconGlyph}>{glyph}</Text>
    </Pressable>
  );
}

function SolidButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.solid, pressed && { opacity: 0.7 }]}>
      <Text style={styles.solidText}>{label}</Text>
    </Pressable>
  );
}

function OutlineButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.outline, pressed && { opacity: 0.7 }]}>
      <Text style={styles.outlineText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  center: {
    alignItems: "center",
    justifyContent: "center",
    padding: 18,
  },
  wrap: {
    width: "100%",
    maxWidth: 960,
    alignSelf: "center",
    paddingHorizontal: 18,
  },
  hero: {
    overflow: "hidden",
    borderBottomWidth: 2,
    borderBottomColor: colors.text,
    marginBottom: 16,
  },
  heroShade: {
    backgroundColor: "rgba(10,7,8,0.55)",
  },
  heroFade: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    height: 90,
    backgroundColor: "rgba(10,7,8,0.45)",
  },
  heroBar: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  heroInfo: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 14,
    paddingTop: 18,
    paddingBottom: 18,
  },
  heroCover: {
    width: 104,
  },
  heroText: {
    flex: 1,
    minWidth: 0,
    gap: 6,
  },
  h1: {
    color: colors.text,
    fontFamily: fonts.display,
    fontSize: 36,
    lineHeight: 36,
    textTransform: "uppercase",
    textShadowColor: "rgba(10,7,8,0.55)",
    textShadowOffset: { width: 3, height: 3 },
    textShadowRadius: 0,
  },
  heroMeta: {
    color: colors.textSoft,
    fontFamily: fonts.body,
    fontSize: 12,
  },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.3)",
    backgroundColor: "rgba(10,7,8,0.5)",
    alignItems: "center",
    justifyContent: "center",
  },
  iconGlyph: {
    color: colors.text,
    fontSize: 24,
    lineHeight: 26,
  },
  stats: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 16,
  },
  stat: {
    flex: 1,
    padding: 10,
    gap: 2,
    borderWidth: 2,
    borderColor: colors.text,
  },
  statHighlight: {
    backgroundColor: colors.accent,
    borderColor: colors.background,
    boxShadow: `3px 3px 0 ${colors.crimson}`,
  },
  statLabel: {
    color: colors.textMuted,
    fontFamily: fonts.bodyBold,
    fontSize: 10,
    letterSpacing: 1,
  },
  statValue: {
    color: colors.text,
    fontFamily: fonts.display,
    fontSize: 22,
  },
  tabs: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 18,
  },
  tab: {
    minHeight: 44,
    paddingHorizontal: 14,
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "rgba(243,239,230,0.35)",
  },
  tabActive: {
    backgroundColor: colors.accent,
    borderColor: colors.background,
    boxShadow: `3px 3px 0 ${colors.text}`,
    transform: [{ skewX: "-6deg" }],
  },
  tabText: {
    color: colors.text,
    fontFamily: fonts.display,
    fontSize: 16,
    textTransform: "uppercase",
  },
  tabTextActive: {
    color: colors.accentText,
  },
  h2: {
    color: colors.text,
    fontFamily: fonts.display,
    fontSize: 20,
    textTransform: "uppercase",
  },
  body: {
    color: colors.textSoft,
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 22,
  },
  muted: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 14,
  },
  readMore: {
    alignSelf: "flex-start",
    minHeight: 44,
    justifyContent: "center",
  },
  readMoreText: {
    color: colors.accent,
    fontFamily: fonts.bodyBold,
    fontSize: 13,
  },
  genres: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  genre: {
    color: colors.text,
    fontFamily: fonts.bodySemiBold,
    fontSize: 12,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderWidth: 2,
    borderColor: colors.text,
    backgroundColor: colors.surface,
  },
  relation: {
    color: colors.accent,
    fontFamily: fonts.bodyBold,
    fontSize: 10,
    letterSpacing: 1,
  },
  message: {
    padding: 16,
    gap: 10,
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
  solid: {
    minHeight: 44,
    paddingHorizontal: 16,
    justifyContent: "center",
    backgroundColor: colors.accent,
    borderWidth: 2,
    borderColor: colors.background,
  },
  solidText: {
    color: colors.accentText,
    fontFamily: fonts.bodyBold,
    fontSize: 14,
  },
  outline: {
    minHeight: 44,
    paddingHorizontal: 16,
    justifyContent: "center",
    borderWidth: 2,
    borderColor: colors.text,
  },
  outlineText: {
    color: colors.text,
    fontFamily: fonts.bodyBold,
    fontSize: 14,
  },
});
