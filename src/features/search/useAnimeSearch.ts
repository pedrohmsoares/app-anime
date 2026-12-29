import { useEffect, useState } from "react";

import { searchAnime, trendingAnime, type AnimeSummary } from "./api";

const MIN_CHARS = 2;
const DEBOUNCE_MS = 400;

export type SearchState = {
  /** "trending" quando não há texto suficiente na busca. */
  mode: "trending" | "search";
  results: AnimeSummary[];
  isLoading: boolean;
  error: string | null;
  retry: () => void;
};

type Loaded = { key: string; results: AnimeSummary[]; error: string | null };

/** Busca com espera de 400 ms depois da última tecla. Sem texto, mostra os animes em alta. */
export function useAnimeSearch(query: string): SearchState {
  const term = query.trim();
  const mode = term.length >= MIN_CHARS ? "search" : "trending";
  // Com menos de 2 letras a busca não muda, então o termo fica vazio.
  const searchTerm = mode === "search" ? term : "";
  const [attempt, setAttempt] = useState(0);
  const requestKey = `${mode}:${searchTerm.toLowerCase()}:${attempt}`;
  const [loaded, setLoaded] = useState<Loaded>({ key: "", results: [], error: null });

  useEffect(() => {
    let active = true;
    const delay = mode === "search" ? DEBOUNCE_MS : 0;
    const timer = setTimeout(() => {
      const request = mode === "search" ? searchAnime(searchTerm) : trendingAnime();
      request.then(
        (results) => active && setLoaded({ key: requestKey, results, error: null }),
        (err: unknown) =>
          active &&
          setLoaded({
            key: requestKey,
            results: [],
            error: err instanceof Error ? err.message : "Não foi possível buscar agora.",
          }),
      );
    }, delay);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [mode, searchTerm, requestKey]);

  const isLoading = loaded.key !== requestKey;
  return {
    mode,
    results: isLoading ? [] : loaded.results,
    isLoading,
    error: isLoading ? null : loaded.error,
    retry: () => setAttempt((n) => n + 1),
  };
}
