// Chamadas do app para a API de resenhas.
import { Platform } from "react-native";

import type { Review, ReviewDraft, ReviewStatus, ReviewTarget } from "./model";

// Na web a API está no mesmo domínio. No celular, usa o site publicado.
const API_BASE =
  Platform.OS === "web" ? "" : (process.env.EXPO_PUBLIC_API_URL ?? "https://pedro-anime-tracker.vercel.app");

export class ReviewsApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

async function call<T>(token: string, path: string, init: RequestInit = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      ...init,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(init.body ? { "Content-Type": "application/json" } : {}),
        ...init.headers,
      },
    });
  } catch {
    throw new ReviewsApiError("Sem conexão com o servidor", 0);
  }
  const json = (await res.json().catch(() => null)) as (T & { error?: string }) | null;
  if (!res.ok || !json) throw new ReviewsApiError(json?.error ?? `A API respondeu ${res.status}`, res.status);
  return json;
}

export async function fetchReviews(token: string, filter: { mediaId?: number; status?: ReviewStatus } = {}) {
  const q = new URLSearchParams();
  if (filter.mediaId) q.set("mediaId", String(filter.mediaId));
  if (filter.status) q.set("status", filter.status);
  const qs = q.toString();
  const data = await call<{ reviews: Review[] }>(token, `/api/reviews${qs ? `?${qs}` : ""}`);
  return data.reviews;
}

export async function fetchReviewFor(token: string, mediaId: number, target: ReviewTarget) {
  const q = new URLSearchParams({ mediaId: String(mediaId), target: target.type });
  if (target.type !== "anime") q.set("targetId", target.id);
  const data = await call<{ review: Review | null }>(token, `/api/reviews?${q}`);
  return data.review;
}

export async function fetchReview(token: string, id: string) {
  const data = await call<{ review: Review }>(token, `/api/reviews/${id}`);
  return data.review;
}

/** Cria (ou atualiza, se já existir para o alvo) e devolve a resenha salva. */
export async function createReview(token: string, draft: ReviewDraft) {
  const data = await call<{ review: Review }>(token, "/api/reviews", { method: "POST", body: JSON.stringify(draft) });
  return data.review;
}

export async function saveReview(token: string, id: string, draft: ReviewDraft) {
  const data = await call<{ review: Review }>(token, `/api/reviews/${id}`, {
    method: "PATCH",
    body: JSON.stringify(draft),
  });
  return data.review;
}

export async function removeReview(token: string, id: string) {
  await call<{ ok: true }>(token, `/api/reviews/${id}`, { method: "DELETE" });
}
