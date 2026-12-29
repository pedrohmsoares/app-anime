import { useEffect, useState } from "react";

import { fetchAnime, peekAnime, type AnimeDetails } from "./api";

type Loaded = { key: string; anime?: AnimeDetails; error: string | null };

export function useAnime(id: number) {
  const valid = Number.isInteger(id) && id > 0;
  const [attempt, setAttempt] = useState(0);
  const requestKey = `${id}:${attempt}`;
  const [loaded, setLoaded] = useState<Loaded>({ key: "", error: null });

  useEffect(() => {
    if (!valid) return;
    let active = true;
    fetchAnime(id).then(
      (anime) => active && setLoaded({ key: requestKey, anime, error: null }),
      (err: unknown) =>
        active &&
        setLoaded({
          key: requestKey,
          error: err instanceof Error ? err.message : "Não foi possível carregar.",
        }),
    );
    return () => {
      active = false;
    };
  }, [id, valid, requestKey]);

  const current = loaded.key === requestKey ? loaded : null;
  return {
    // Mostra na hora o que já está no cache enquanto a resposta chega.
    anime: valid ? (current?.anime ?? peekAnime(id)) : undefined,
    error: valid ? (current?.error ?? null) : "Anime não encontrado.",
    retry: () => setAttempt((n) => n + 1),
  };
}
