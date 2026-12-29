import { useLocalSearchParams } from "expo-router";

import { CustomListScreen } from "@/features/custom-lists/components/CustomListScreen";

export default function CustomListRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <CustomListScreen key={id} id={id} />;
}
