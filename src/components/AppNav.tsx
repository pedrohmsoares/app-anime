// Navegação principal do app.
// Tela larga (site no computador): barra no topo com links, busca e menu do perfil.
// Tela estreita (celular): barra embaixo com Início, Listas, Buscar, Arcos e Perfil.
import { Image } from "expo-image";
import { router, usePathname, type Href } from "expo-router";
import { SymbolView, type SymbolViewProps } from "expo-symbols";
import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useSession } from "@/features/auth/session";
import { colors, fonts } from "@/theme/tokens";

/** A partir desta largura a barra vai para o topo. */
export const WIDE_NAV = 768;

type Item = { href: Href; label: string; short: string; icon: SymbolViewProps["name"]; match: (path: string) => boolean };

const ITEMS: Item[] = [
  { href: "/", label: "Início", short: "Início", icon: { ios: "house", android: "home", web: "home" }, match: (p) => p === "/" },
  { href: "/lists", label: "Minhas listas", short: "Listas", icon: { ios: "list.bullet", android: "list", web: "list" }, match: (p) => p.startsWith("/lists") },
  { href: "/search", label: "Buscar", short: "Buscar", icon: { ios: "magnifyingglass", android: "search", web: "search" }, match: (p) => p.startsWith("/search") },
  { href: "/arcs", label: "Arcos", short: "Arcos", icon: { ios: "rectangle.split.3x1", android: "view_week", web: "view_week" }, match: (p) => p === "/arcs" },
];

const PROFILE_LINKS: { href: Href; label: string }[] = [
  { href: "/custom-lists", label: "Listas personalizadas" },
  { href: "/reviews", label: "Minhas resenhas" },
  { href: "/appearance", label: "Aparência" },
];

export function TopNav() {
  const path = usePathname();
  const { viewer, signOut } = useSession();
  const [query, setQuery] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const avatar = viewer?.avatar?.medium ?? viewer?.avatar?.large;

  const go = (href: Href) => {
    setMenuOpen(false);
    router.navigate(href);
  };

  const search = () => {
    const q = query.trim();
    go(q ? { pathname: "/search", params: { q } } : "/search");
  };

  return (
    <View style={styles.top}>
      <View style={styles.topInner}>
        <Pressable accessibilityRole="link" accessibilityLabel="Gear Tracker, Início" onPress={() => go("/")} style={styles.brand}>
          <Text style={styles.brandText}>
            GEAR <Text style={{ color: colors.crimson }}>TRACKER</Text>
          </Text>
          <Text style={styles.brandJp}>アニメ記録</Text>
        </Pressable>

        <View style={styles.links} accessibilityRole="menubar">
          {ITEMS.map((item) => {
            const on = item.match(path);
            return (
              <Pressable
                key={item.label}
                accessibilityRole="link"
                accessibilityState={{ selected: on }}
                onPress={() => go(item.href)}
                style={({ hovered }) => [styles.link, on && styles.linkOn, hovered && !on && { opacity: 0.8 }]}
              >
                <Text style={[styles.linkText, on && styles.linkTextOn]}>{item.label}</Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.searchBox}>
          <SymbolView name={{ ios: "magnifyingglass", android: "search", web: "search" }} size={18} tintColor={colors.textSoft} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            onSubmitEditing={search}
            placeholder="Buscar anime…"
            placeholderTextColor={colors.textMuted}
            accessibilityLabel="Buscar anime"
            returnKeyType="search"
            style={styles.searchInput}
          />
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Perfil"
          accessibilityState={{ expanded: menuOpen }}
          onPress={() => setMenuOpen((v) => !v)}
          style={styles.avatarBtn}
        >
          {avatar ? (
            <Image source={avatar} style={StyleSheet.absoluteFill} accessibilityIgnoresInvertColors />
          ) : (
            <Text style={styles.avatarLetter}>{(viewer?.name ?? "?").charAt(0).toUpperCase()}</Text>
          )}
        </Pressable>

        {menuOpen ? (
          <>
            <Pressable accessibilityLabel="Fechar menu" onPress={() => setMenuOpen(false)} style={styles.menuBackdrop} />
            <View style={styles.menu} accessibilityRole="menu">
              <View style={styles.menuHead}>
                <Text style={styles.menuName} numberOfLines={1}>
                  {viewer?.name ?? "Perfil"}
                </Text>
                <Text style={styles.menuSub}>Conta do AniList</Text>
              </View>
              {PROFILE_LINKS.map((l) => (
                <Pressable
                  key={l.label}
                  accessibilityRole="menuitem"
                  onPress={() => go(l.href)}
                  style={({ hovered }) => [styles.menuItem, hovered && { backgroundColor: colors.surface2 }]}
                >
                  <Text style={styles.menuItemText}>{l.label}</Text>
                </Pressable>
              ))}
              <Pressable
                accessibilityRole="menuitem"
                onPress={() => {
                  setMenuOpen(false);
                  signOut();
                }}
                style={({ hovered }) => [styles.menuItem, styles.menuSignOut, hovered && { backgroundColor: colors.surface2 }]}
              >
                <Text style={[styles.menuItemText, { color: colors.danger }]}>Sair</Text>
              </Pressable>
            </View>
          </>
        ) : null}
        </View>

    </View>
  );
}

const TABS: Item[] = [
  ...ITEMS,
  {
    href: "/profile",
    label: "Perfil",
    short: "Perfil",
    icon: { ios: "person", android: "person", web: "person" },
    match: (p) => ["/profile", "/custom-lists", "/reviews", "/appearance"].some((r) => p.startsWith(r)),
  },
];

export function BottomNav() {
  const path = usePathname();
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.bottom, { paddingBottom: insets.bottom }]} accessibilityRole="tablist">
      {TABS.map((item) => {
        const on = item.match(path);
        const tint = on ? colors.accent : colors.textMuted;
        return (
          <Pressable
            key={item.label}
            accessibilityRole="tab"
            accessibilityLabel={item.label}
            accessibilityState={{ selected: on }}
            onPress={() => router.navigate(item.href)}
            style={styles.tab}
          >
            <SymbolView name={item.icon} size={22} tintColor={tint} />
            <Text style={[styles.tabText, { color: tint }, on && { fontFamily: fonts.bodyBold }]}>{item.short}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  top: { zIndex: 10, borderBottomWidth: 2, borderBottomColor: colors.text, backgroundColor: colors.background },
  topInner: {
    width: "100%",
    maxWidth: 1280,
    alignSelf: "center",
    paddingHorizontal: 32,
    paddingVertical: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 24,
  },
  brand: { flexDirection: "row", alignItems: "baseline", gap: 10 },
  brandText: { color: colors.text, fontFamily: fonts.display, fontSize: 26, letterSpacing: 1 },
  brandJp: { color: colors.accent, fontFamily: fonts.bodyBold, fontSize: 13 },
  links: { flex: 1, flexDirection: "row", flexWrap: "wrap", gap: 4 },
  link: { paddingHorizontal: 14, paddingVertical: 10, borderBottomWidth: 3, borderBottomColor: "transparent" },
  linkOn: { borderBottomColor: colors.accent },
  linkText: { color: colors.textSoft, fontFamily: fonts.bodyMedium, fontSize: 15 },
  linkTextOn: { color: colors.text, fontFamily: fonts.bodyBold },
  searchBox: {
    width: 260,
    height: 44,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.3)",
    backgroundColor: colors.surface,
  },
  searchInput: { flex: 1, height: "100%", color: colors.text, fontFamily: fonts.body, fontSize: 14, outlineWidth: 0 },
  avatarBtn: {
    width: 44,
    height: 44,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: colors.text,
    backgroundColor: colors.haki,
    boxShadow: `3px 3px 0 ${colors.accent}`,
  },
  avatarLetter: { color: colors.text, fontFamily: fonts.display, fontSize: 18 },
  menuBackdrop: { position: "fixed" as "absolute", top: 0, left: 0, right: 0, bottom: 0 },
  menu: {
    position: "absolute",
    top: 70,
    right: 32,
    width: 260,
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.text,
    boxShadow: `5px 5px 0 ${colors.crimson}`,
  },
  menuHead: { paddingHorizontal: 16, paddingVertical: 14, gap: 2, borderBottomWidth: 1, borderBottomColor: "rgba(243,239,230,0.2)" },
  menuName: { color: colors.text, fontFamily: fonts.display, fontSize: 18, textTransform: "uppercase" },
  menuSub: { color: colors.textMuted, fontFamily: fonts.body, fontSize: 12 },
  menuItem: { paddingHorizontal: 16, paddingVertical: 13 },
  menuSignOut: { borderTopWidth: 1, borderTopColor: "rgba(243,239,230,0.2)" },
  menuItemText: { color: colors.text, fontFamily: fonts.bodySemiBold, fontSize: 14 },
  bottom: {
    flexDirection: "row",
    justifyContent: "space-around",
    backgroundColor: colors.background,
    borderTopWidth: 2,
    borderTopColor: colors.text,
  },
  tab: { flex: 1, minHeight: 60, alignItems: "center", justifyContent: "center", gap: 3, paddingVertical: 6 },
  tabText: { fontFamily: fonts.body, fontSize: 11 },
});
