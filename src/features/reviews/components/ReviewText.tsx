// Mostra o texto da resenha (sintaxe em ../markdown.ts).
import { useState, type ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";

import { colors, fonts } from "@/theme/tokens";

import { parseBlocks, parseInline, type Inline } from "../markdown";

function Spoiler({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <Text
      accessibilityRole="button"
      accessibilityLabel={open ? undefined : "Spoiler oculto. Toque para mostrar."}
      onPress={() => setOpen((v) => !v)}
      style={open ? styles.spoilerOpen : styles.spoilerHidden}
    >
      {children}
    </Text>
  );
}

function renderInline(nodes: Inline[], keyBase = ""): ReactNode[] {
  return nodes.map((n, i) => {
    const key = `${keyBase}${i}`;
    if (n.kind === "text") return n.text;
    const children = renderInline(n.children, `${key}.`);
    if (n.kind === "bold") return <Text key={key} style={styles.bold}>{children}</Text>;
    if (n.kind === "italic") return <Text key={key} style={styles.italic}>{children}</Text>;
    return <Spoiler key={key}>{children}</Spoiler>;
  });
}

export function ReviewText({ source }: { source: string }) {
  const blocks = parseBlocks(source);
  if (!blocks.length) return <Text style={styles.empty}>Sem texto ainda.</Text>;
  return (
    <View style={{ gap: 14 }}>
      {blocks.map((b, i) => {
        switch (b.kind) {
          case "h1":
            return <Text key={i} style={styles.h1} accessibilityRole="header">{renderInline(parseInline(b.text))}</Text>;
          case "h2":
            return <Text key={i} style={styles.h2} accessibilityRole="header">{renderInline(parseInline(b.text))}</Text>;
          case "quote":
            return (
              <View key={i} style={styles.quote}>
                <Text style={[styles.p, styles.italic]}>{renderInline(parseInline(b.text))}</Text>
              </View>
            );
          case "ul":
          case "ol":
            return (
              <View key={i} style={{ gap: 6 }}>
                {b.items.map((item, j) => (
                  <View key={j} style={styles.item}>
                    <Text style={styles.bullet}>{b.kind === "ol" ? `${j + 1}.` : "■"}</Text>
                    <Text style={[styles.p, { flex: 1 }]}>{renderInline(parseInline(item))}</Text>
                  </View>
                ))}
              </View>
            );
          default:
            return <Text key={i} style={styles.p}>{renderInline(parseInline(b.text))}</Text>;
        }
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  p: { color: colors.textSoft, fontFamily: fonts.body, fontSize: 16, lineHeight: 26 },
  bold: { fontFamily: fonts.bodyBold, color: colors.text },
  italic: { fontStyle: "italic" },
  h1: { color: colors.text, fontFamily: fonts.display, fontSize: 26, textTransform: "uppercase", marginTop: 6 },
  h2: { color: colors.accent, fontFamily: fonts.display, fontSize: 20, textTransform: "uppercase", marginTop: 4 },
  quote: { borderLeftWidth: 4, borderLeftColor: colors.crimson, paddingLeft: 12, paddingVertical: 2 },
  item: { flexDirection: "row", gap: 10 },
  bullet: { color: colors.crimson, fontFamily: fonts.bodyBold, fontSize: 14, lineHeight: 26, minWidth: 16 },
  spoilerHidden: { backgroundColor: colors.haki, color: colors.haki },
  spoilerOpen: { backgroundColor: "rgba(92,10,18,0.45)" },
  empty: { color: colors.textMuted, fontFamily: fonts.body, fontSize: 14, fontStyle: "italic" },
});
