// Tipos e limites das listas personalizadas, usados pelo app e pelas rotas de API.

export const LIMITS = {
  name: 80,
  description: 500,
  note: 280,
  listsPerUser: 100,
  itemsPerList: 500,
} as const;

export type CustomListSummary = {
  id: string;
  name: string;
  description: string | null;
  isRanked: boolean;
  itemCount: number;
  /** Até 4 capas dos primeiros itens, para o mosaico do card. */
  covers: { url: string | null; color: string | null; title: string }[];
  updatedAt: string;
};

export type CustomListItem = {
  id: string;
  anilistMediaId: number;
  position: number;
  note: string | null;
  title: string;
  coverUrl: string | null;
  coverColor: string | null;
  format: string | null;
  seasonYear: number | null;
};

export type CustomList = {
  id: string;
  name: string;
  description: string | null;
  isRanked: boolean;
  items: CustomListItem[];
};

export type ListInput = { name: string; description: string | null; isRanked: boolean };

export type NewItemInput = {
  anilistMediaId: number;
  title: string;
  coverUrl: string | null;
  coverColor: string | null;
  format: string | null;
  seasonYear: number | null;
};
