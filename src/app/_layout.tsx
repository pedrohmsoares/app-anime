import { Anton_400Regular } from "@expo-google-fonts/anton";
import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
} from "@expo-google-fonts/inter";
import { useFonts } from "expo-font";
import { SplashScreen, Stack } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useEffect } from "react";

import { SessionProvider, useSession } from "@/features/auth/session";
import { colors } from "@/theme/tokens";

SplashScreen.preventAutoHideAsync();
// Na web, fecha a janela de login caso ela tenha sido aberta como popup.
WebBrowser.maybeCompleteAuthSession();

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Anton_400Regular,
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  return (
    <SessionProvider>
      <RootNavigator ready={fontsLoaded || !!fontError} />
    </SessionProvider>
  );
}

function RootNavigator({ ready }: { ready: boolean }) {
  const { isLoading, token } = useSession();
  const done = ready && !isLoading;

  useEffect(() => {
    if (done) SplashScreen.hide();
  }, [done]);

  if (!done) return null;

  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
      <Stack.Protected guard={!!token}>
        <Stack.Screen name="(app)" />
      </Stack.Protected>
      <Stack.Protected guard={!token}>
        <Stack.Screen name="sign-in" />
      </Stack.Protected>
      {/* Sempre acessível: é onde o AniList devolve o usuário. */}
      <Stack.Screen name="auth/callback" />
    </Stack>
  );
}
