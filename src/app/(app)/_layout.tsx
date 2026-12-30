import { Stack, usePathname } from "expo-router";
import { Platform, useWindowDimensions, View } from "react-native";

import { BottomNav, TopNav, WIDE_NAV } from "@/components/AppNav";
import { colors } from "@/theme/tokens";

// Telas que exigem login. A proteção fica no layout raiz (Stack.Protected).
// A navegação principal fica em volta de todas as telas: no topo no site em tela larga, embaixo no resto.

/** Editores com botões de salvar embaixo: no celular, escondem a barra de baixo. */
const FULLSCREEN = [/^\/arcs\/[^/]+$/, /^\/reviews\/edit/, /^\/custom-lists\/[^/]+\/add/];

export default function AppLayout() {
  const { width } = useWindowDimensions();
  const path = usePathname();
  const wide = Platform.OS === "web" && width >= WIDE_NAV;
  const hideBottom = FULLSCREEN.some((re) => re.test(path));

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {wide ? <TopNav /> : null}
      <View style={{ flex: 1 }}>
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }} />
      </View>
      {!wide && !hideBottom ? <BottomNav /> : null}
    </View>
  );
}
