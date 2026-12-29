import { useLocalSearchParams } from "expo-router";

import { ReviewEditorScreen } from "@/features/reviews/components/ReviewEditorScreen";
import type { ReviewTarget } from "@/features/reviews/model";

// /reviews/edit?mediaId=123 (resenha do anime) ou &target=arc|saga&targetId=<uuid>&targetName=<nome>
export default function ReviewEditorRoute() {
  const { mediaId, target, targetId, targetName } = useLocalSearchParams<{
    mediaId: string;
    target?: string;
    targetId?: string;
    targetName?: string;
  }>();
  const id = Number(mediaId);
  const t: ReviewTarget =
    (target === "arc" || target === "saga") && targetId
      ? { type: target, id: targetId, name: targetName || undefined }
      : { type: "anime" };
  const key = `${id}:${t.type}:${t.type === "anime" ? "" : t.id}`;
  return <ReviewEditorScreen key={key} mediaId={id} target={t} />;
}
