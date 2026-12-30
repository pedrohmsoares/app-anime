import { useLocalSearchParams } from "expo-router";

import { AnimeScreen } from "@/features/anime/components/AnimeScreen";

export default function AnimeRoute() {
  const { id, tab } = useLocalSearchParams<{ id: string; tab?: string }>();
  const animeId = Number(id);
  // key: ao abrir um relacionado, a tela recomeça do topo com o novo anime.
  return <AnimeScreen key={animeId} id={animeId} initialTab={tab} />;
}
