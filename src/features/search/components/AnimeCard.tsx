import { Image } from "expo-image";
import { Link } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { colors, fonts } from "@/theme/tokens";

import { displayTitle, formatLabel, type AnimeSummary } from "../api";

/** Capa no estilo Haki: borda clara e sombra vermelha. Sem imagem, mostra a inicial. */
export function AnimeCover({
  uri,
  title,
  color,
  shadow = 3,
}: {
  uri: string | null | undefined;
  title: string;
  color?: string | null;
  shadow?: number;
}) {
  return (
    <View
      style={[
        styles.cover,
        { backgroundColor: color ?? colors.haki, boxShadow: `${shadow}px ${shadow}px 0 ${colors.crimson}` },
      ]}
    >
      {uri ? (
        <Image
          source={uri}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          transition={150}
          accessibilityIgnoresInvertColors
        />
      ) : (
        <Text style={styles.initial}>{title.charAt(0)}</Text>
      )}
    </View>
  );
}

export function AnimeCard({ anime }: { anime: AnimeSummary }) {
  const title = displayTitle(anime.title);
  const format = formatLabel(anime.format);
  const meta = [format, anime.seasonYear, anime.episodes ? `${anime.episodes} ep` : null]
    .filter(Boolean)
    .join(" · ");

  return (
    <Link href={{ pathname: "/anime/[id]", params: { id: String(anime.id) } }} asChild>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={meta ? `${title}, ${meta}` : title}
        // Com Link asChild na web, estilo em função é perdido: usa estilo fixo.
        style={styles.card}
      >
        <View>
          <AnimeCover uri={anime.coverImage?.large ?? anime.coverImage?.medium} title={title} color={anime.coverImage?.color} />
          {format ? <Text style={styles.badge}>{format}</Text> : null}
        </View>
        <Text style={styles.title} numberOfLines={2}>
          {title}
        </Text>
        {meta ? (
          <Text style={styles.meta} numberOfLines={1}>
            {meta}
          </Text>
        ) : null}
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    gap: 6,
  },
  cover: {
    width: "100%",
    aspectRatio: 2 / 3,
    borderWidth: 2,
    borderColor: colors.text,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  initial: {
    color: colors.text,
    fontFamily: fonts.display,
    fontSize: 38,
  },
  badge: {
    position: "absolute",
    left: 4,
    top: 4,
    paddingHorizontal: 5,
    paddingVertical: 1,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.text,
    color: colors.text,
    fontFamily: fonts.bodyBold,
    fontSize: 10,
  },
  title: {
    color: colors.text,
    fontFamily: fonts.bodySemiBold,
    fontSize: 13,
    lineHeight: 16,
  },
  meta: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 11,
  },
});
