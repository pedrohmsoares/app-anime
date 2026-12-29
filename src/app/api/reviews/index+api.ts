// /api/reviews — suas resenhas.
// GET: lista (filtros mediaId e status), ou a resenha de um alvo com ?mediaId=&target=anime|arc|saga&targetId=.
// POST: cria ou atualiza a resenha do alvo (uma por anime, arco ou saga).
import { findReview, handle, listReviews, parseDraft, parseMediaId, parseTarget, upsertReview } from "@/features/reviews/server";
import { requireUser } from "@/lib/server/auth";

export function GET(request: Request) {
  return handle(async () => {
    const user = await requireUser(request);
    const params = new URL(request.url).searchParams;
    const rawMedia = params.get("mediaId");
    const mediaId = rawMedia ? parseMediaId(rawMedia) : undefined;

    if (params.has("target")) {
      if (!mediaId) return Response.json({ error: "Anime ausente" }, { status: 400 });
      const target = parseTarget(params.get("target"), params.get("targetId"));
      return Response.json({ review: await findReview(user.id, mediaId, target) });
    }

    const rawStatus = params.get("status");
    const status = rawStatus === "draft" || rawStatus === "published" ? rawStatus : undefined;
    return Response.json({ reviews: await listReviews(user.id, { mediaId, status }) });
  });
}

export function POST(request: Request) {
  return handle(async () => {
    const user = await requireUser(request);
    const draft = parseDraft(await request.json().catch(() => null));
    return Response.json({ review: await upsertReview(user, draft) });
  });
}
