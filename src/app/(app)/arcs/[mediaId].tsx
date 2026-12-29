import { useLocalSearchParams } from "expo-router";

import { ArcEditorScreen } from "@/features/arcs/components/ArcEditorScreen";

export default function ArcEditorRoute() {
  const { mediaId } = useLocalSearchParams<{ mediaId: string }>();
  const id = Number(mediaId);
  return <ArcEditorScreen key={id} mediaId={id} />;
}
