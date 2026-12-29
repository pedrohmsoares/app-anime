import { useLocalSearchParams } from "expo-router";

import { AddToListScreen } from "@/features/custom-lists/components/AddToListScreen";

export default function AddToListRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <AddToListScreen key={id} id={id} />;
}
