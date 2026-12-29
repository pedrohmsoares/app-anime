// Cliente GraphQL mínimo do AniList. Funciona no app e nas rotas de servidor.
export const ANILIST_GRAPHQL_URL = "https://graphql.anilist.co";

export class AniListError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

export async function anilistQuery<T>(
  query: string,
  variables: Record<string, unknown> = {},
  token?: string,
): Promise<T> {
  const res = await fetch(ANILIST_GRAPHQL_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ query, variables }),
  });
  const json = (await res.json().catch(() => null)) as {
    data?: T;
    errors?: { message: string }[];
  } | null;
  if (!res.ok || !json?.data) {
    throw new AniListError(json?.errors?.[0]?.message ?? `AniList respondeu ${res.status}`, res.status);
  }
  return json.data;
}

export type Viewer = {
  id: number;
  name: string;
  avatar: { large: string | null; medium: string | null } | null;
};

const VIEWER_QUERY = /* GraphQL */ `
  query Viewer {
    Viewer {
      id
      name
      avatar {
        large
        medium
      }
    }
  }
`;

/** Usuário dono do token. Também serve para confirmar que o token é válido. */
export async function fetchViewer(token: string): Promise<Viewer> {
  const data = await anilistQuery<{ Viewer: Viewer }>(VIEWER_QUERY, {}, token);
  return data.Viewer;
}
