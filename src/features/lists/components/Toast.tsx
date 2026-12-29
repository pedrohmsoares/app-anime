import { useEffect } from "react";
import { StyleSheet, Text, View } from "react-native";

import { colors, fonts } from "@/theme/tokens";

import { clearNotice, type ListsState } from "../store";

/** Aviso curto no rodapé. Some sozinho; erros ficam um pouco mais. */
export function Toast({ notice }: { notice: ListsState["notice"] }) {
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => clearNotice(notice.id), notice.kind === "error" ? 5000 : 2200);
    return () => clearTimeout(t);
  }, [notice]);
  if (!notice) return null;
  return (
    <View style={styles.wrap} pointerEvents="none">
      <View
        accessibilityLiveRegion="polite"
        role="status"
        style={[styles.toast, notice.kind === "error" && { boxShadow: `4px 4px 0 ${colors.danger}` }]}
      >
        <Text style={styles.text}>{notice.text}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: "absolute",
    left: 18,
    right: 18,
    bottom: 28,
    alignItems: "center",
  },
  toast: {
    width: "100%",
    maxWidth: 480,
    padding: 12,
    backgroundColor: colors.text,
    borderWidth: 2,
    borderColor: colors.background,
    boxShadow: `4px 4px 0 ${colors.crimson}`,
  },
  text: { color: colors.background, fontFamily: fonts.bodySemiBold, fontSize: 13 },
});
