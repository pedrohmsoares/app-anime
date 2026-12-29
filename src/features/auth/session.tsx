// Contexto de sessão: guarda o token do AniList e o usuário logado.
import { createContext, use, useCallback, useEffect, useMemo, useState, type PropsWithChildren } from "react";
import { Platform } from "react-native";

import { AniListError, fetchViewer, type Viewer } from "@/lib/anilist/client";

import { startSignIn } from "./oauth";
import { clearSession, loadSession, saveSession, type StoredSession } from "./storage";

type SessionContextValue = {
  isLoading: boolean;
  token: string | null;
  viewer: Viewer | null;
  /** Abre o login do AniList. Resolve com false se o usuário cancelar. */
  signIn: () => Promise<boolean>;
  /** Conclui o login com um token recebido (usado pela tela /auth/callback). */
  completeSignIn: (session: StoredSession) => Promise<void>;
  signOut: () => Promise<void>;
};

const SessionContext = createContext<SessionContextValue | null>(null);

export function useSession() {
  const value = use(SessionContext);
  if (!value) throw new Error("useSession precisa estar dentro de <SessionProvider />");
  return value;
}

export function SessionProvider({ children }: PropsWithChildren) {
  const [isLoading, setIsLoading] = useState(true);
  const [token, setToken] = useState<string | null>(null);
  const [viewer, setViewer] = useState<Viewer | null>(null);

  const signOut = useCallback(async () => {
    await clearSession();
    setToken(null);
    setViewer(null);
  }, []);

  const completeSignIn = useCallback(
    async (session: StoredSession) => {
      // Confere o token no AniList antes de aceitar.
      const me = await fetchViewer(session.accessToken);
      await saveSession(session);
      setToken(session.accessToken);
      setViewer(me);
      // Registra o usuário no nosso banco. Se o servidor ainda não tiver o Neon,
      // o login continua funcionando.
      syncProfile(session.accessToken);
    },
    [],
  );

  const signIn = useCallback(async () => {
    const result = await startSignIn();
    if (result.type === "success") {
      await completeSignIn(result.session);
      return true;
    }
    return result.type === "redirecting";
  }, [completeSignIn]);

  // Ao abrir o app, recupera a sessão salva.
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const stored = await loadSession();
        if (!stored || !active) return;
        setToken(stored.accessToken);
        try {
          const me = await fetchViewer(stored.accessToken);
          if (active) setViewer(me);
        } catch (e) {
          // Token revogado ou vencido: volta para o login. Sem internet: mantém a sessão.
          if (e instanceof AniListError && (e.status === 400 || e.status === 401)) {
            await clearSession();
            if (active) setToken(null);
          }
        }
      } finally {
        if (active) setIsLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const value = useMemo(
    () => ({ isLoading, token, viewer, signIn, completeSignIn, signOut }),
    [isLoading, token, viewer, signIn, completeSignIn, signOut],
  );

  return <SessionContext value={value}>{children}</SessionContext>;
}

function syncProfile(token: string) {
  // Na web a API está no mesmo domínio. No celular, usa o site publicado.
  const base =
    Platform.OS === "web" ? "" : (process.env.EXPO_PUBLIC_API_URL ?? "https://pedro-anime-tracker.vercel.app");
  fetch(`${base}/api/me`, { method: "POST", headers: { Authorization: `Bearer ${token}` } }).catch(
    () => {},
  );
}
