import { useLocalSearchParams } from "expo-router";

import { ReviewReaderScreen } from "@/features/reviews/components/ReviewReaderScreen";

export default function ReviewRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <ReviewReaderScreen key={id} id={id} />;
}
